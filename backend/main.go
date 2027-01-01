package main

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/csv"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/mail"
	"net/url"
	"os"
	"regexp"
	"strings"
	"time"
	"unicode"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/cors"
	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
)

const proPrice = 15000

type app struct {
	db                  *sql.DB
	xenditSecret        string
	xenditCallbackToken string
	appBaseURL          string
}

type timer struct {
	ID          string    `json:"id"`
	Slug        string    `json:"slug"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	TargetTime  time.Time `json:"target_time"`
	Theme       string    `json:"theme"`
	ActionURL   string    `json:"action_url"`
	ActionLabel string    `json:"action_label"`
	IsPro       bool      `json:"is_pro"`
	CreatedAt   time.Time `json:"created_at"`
}

type createTimerRequest struct {
	Title       string    `json:"title"`
	Description string    `json:"description"`
	TargetTime  time.Time `json:"target_time"`
	Timezone    string    `json:"timezone"`
	Theme       string    `json:"theme"`
	ActionURL   string    `json:"action_url"`
	ActionLabel string    `json:"action_label"`
}

type patchTimerRequest struct {
	Title       *string    `json:"title"`
	Description *string    `json:"description"`
	TargetTime  *time.Time `json:"target_time"`
	Theme       *string    `json:"theme"`
	ActionURL   *string    `json:"action_url"`
	ActionLabel *string    `json:"action_label"`
}

func main() {
	if err := godotenv.Load(); err != nil && !errors.Is(err, os.ErrNotExist) {
		log.Fatalf("load backend .env: %v", err)
	}
	databaseURL := os.Getenv("DATABASE_URL")
	if databaseURL == "" {
		log.Fatal("DATABASE_URL is required")
	}
	db, err := sql.Open("pgx", databaseURL)
	if err != nil {
		log.Fatalf("open database: %v", err)
	}
	defer db.Close()
	db.SetMaxOpenConns(20)
	db.SetMaxIdleConns(5)
	db.SetConnMaxLifetime(30 * time.Minute)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := db.PingContext(ctx); err != nil {
		log.Fatalf("connect to database: %v", err)
	}

	frontendOrigin := envOr("FRONTEND_ORIGIN", "http://localhost:3000")
	service := &app{
		db:                  db,
		xenditSecret:        os.Getenv("XENDIT_SECRET_KEY"),
		xenditCallbackToken: os.Getenv("XENDIT_CALLBACK_TOKEN"),
		appBaseURL:          strings.TrimRight(envOr("APP_BASE_URL", frontendOrigin), "/"),
	}
	router := chi.NewRouter()
	router.Use(cors.Handler(cors.Options{
		AllowedOrigins:   []string{frontendOrigin},
		AllowedMethods:   []string{"GET", "POST", "PATCH", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type", "X-Edit-Token"},
		AllowCredentials: false,
		MaxAge:           300,
	}))
	router.Get("/health", func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	router.Route("/api/v1", func(r chi.Router) {
		r.Post("/timers", service.createTimer)
		r.Get("/timers/{slug}", service.getTimer)
		r.Patch("/timers/{slug}", service.updateTimer)
		r.Post("/timers/{slug}/subscribe", service.subscribe)
		r.Get("/timers/{slug}/subscribers/export", service.exportSubscribers)
		r.Post("/payments/create", service.createPayment)
		r.Post("/webhooks/xendit", service.xenditWebhook)
	})

	port := envOr("PORT", "8080")
	log.Printf("API listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, router))
}

func (a *app) createTimer(w http.ResponseWriter, r *http.Request) {
	var input createTimerRequest
	if err := decodeJSON(w, r, &input); err != nil {
		writeError(w, http.StatusBadRequest, "Request JSON tidak valid.")
		return
	}
	input.Title = strings.TrimSpace(input.Title)
	input.Description = strings.TrimSpace(input.Description)
	input.ActionURL = strings.TrimSpace(input.ActionURL)
	input.ActionLabel = strings.TrimSpace(input.ActionLabel)
	if input.Title == "" || len(input.Title) > 120 {
		writeError(w, http.StatusBadRequest, "Nama acara wajib diisi (maksimal 120 karakter).")
		return
	}
	if len(input.Description) > 500 {
		writeError(w, http.StatusBadRequest, "Deskripsi maksimal 500 karakter.")
		return
	}
	if !input.TargetTime.After(time.Now()) {
		writeError(w, http.StatusBadRequest, "Waktu acara harus berada di masa depan.")
		return
	}
	if input.Timezone != "" {
		if _, err := time.LoadLocation(input.Timezone); err != nil {
			writeError(w, http.StatusBadRequest, "Zona waktu tidak dikenal.")
			return
		}
	}
	if input.Theme == "" {
		input.Theme = "dark"
	}
	if !validTheme(input.Theme) {
		writeError(w, http.StatusBadRequest, "Tema tidak dikenal.")
		return
	}
	if input.Theme != "dark" || input.ActionURL != "" {
		writeError(w, http.StatusForbidden, "Tema tambahan dan tautan aksi belum tersedia untuk acara ini.")
		return
	}
	if err := validateActionURL(input.ActionURL); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if input.ActionLabel == "" {
		input.ActionLabel = "Buka Tautan"
	}
	if len(input.ActionLabel) > 50 {
		writeError(w, http.StatusBadRequest, "Label tombol maksimal 50 karakter.")
		return
	}
	editToken, err := randomHex(32)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal membuat token pengelolaan.")
		return
	}
	var created timer
	for attempt := 0; attempt < 4; attempt++ {
		slug, slugErr := makeSlug(input.Title)
		if slugErr != nil {
			writeError(w, http.StatusInternalServerError, "Gagal membuat tautan acara.")
			return
		}
		err = a.db.QueryRowContext(r.Context(), `
			INSERT INTO timers (slug, edit_token, title, description, target_time, theme, action_url, action_label)
			VALUES ($1, $2, $3, $4, $5, $6, NULLIF($7, ''), $8)
			RETURNING id, slug, title, description, target_time, theme, COALESCE(action_url, ''), action_label, is_pro, created_at`,
			slug, editToken, input.Title, input.Description, input.TargetTime.UTC(), input.Theme, input.ActionURL, input.ActionLabel,
		).Scan(&created.ID, &created.Slug, &created.Title, &created.Description, &created.TargetTime, &created.Theme, &created.ActionURL, &created.ActionLabel, &created.IsPro, &created.CreatedAt)
		if err == nil {
			writeJSON(w, http.StatusCreated, map[string]any{
				"id": created.ID, "slug": created.Slug, "edit_token": editToken,
				"title": created.Title, "description": created.Description,
				"target_time": created.TargetTime, "theme": created.Theme,
				"action_url": created.ActionURL, "action_label": created.ActionLabel,
				"is_pro": created.IsPro, "created_at": created.CreatedAt,
			})
			return
		}
		var postgresError interface{ SQLState() string }
		if !errors.As(err, &postgresError) || postgresError.SQLState() != "23505" {
			log.Printf("create timer: %v", err)
			writeError(w, http.StatusInternalServerError, "Countdown gagal disimpan.")
			return
		}
	}
	writeError(w, http.StatusInternalServerError, "Gagal membuat tautan unik. Coba lagi.")
}

func (a *app) getTimer(w http.ResponseWriter, r *http.Request) {
	result, err := scanTimer(a.db.QueryRowContext(r.Context(), `
		SELECT id, slug, title, description, target_time, theme, COALESCE(action_url, ''), action_label, is_pro, created_at
		FROM timers WHERE slug = $1`, chi.URLParam(r, "slug")))
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "Countdown tidak ditemukan.")
		return
	}
	if err != nil {
		log.Printf("get timer: %v", err)
		writeError(w, http.StatusInternalServerError, "Countdown gagal dimuat.")
		return
	}
	writeJSON(w, http.StatusOK, result)
}

func (a *app) updateTimer(w http.ResponseWriter, r *http.Request) {
	current, ok := a.authorizedTimer(w, r)
	if !ok {
		return
	}
	var input patchTimerRequest
	if err := decodeJSON(w, r, &input); err != nil {
		writeError(w, http.StatusBadRequest, "Request JSON tidak valid.")
		return
	}
	title := current.Title
	description := current.Description
	target := current.TargetTime
	theme := current.Theme
	actionURL := current.ActionURL
	actionLabel := current.ActionLabel
	if input.Title != nil {
		title = strings.TrimSpace(*input.Title)
	}
	if input.Description != nil {
		description = strings.TrimSpace(*input.Description)
	}
	if input.TargetTime != nil {
		target = *input.TargetTime
	}
	if input.Theme != nil {
		theme = *input.Theme
	}
	if input.ActionURL != nil {
		actionURL = strings.TrimSpace(*input.ActionURL)
	}
	if input.ActionLabel != nil {
		actionLabel = strings.TrimSpace(*input.ActionLabel)
	}
	if title == "" || len(title) > 120 || len(description) > 500 {
		writeError(w, http.StatusBadRequest, "Nama acara wajib diisi (maksimal 120 karakter) dan deskripsi maksimal 500 karakter.")
		return
	}
	if !target.After(time.Now()) {
		writeError(w, http.StatusBadRequest, "Waktu acara harus berada di masa depan.")
		return
	}
	if !validTheme(theme) {
		writeError(w, http.StatusBadRequest, "Tema tidak dikenal.")
		return
	}
	if !current.IsPro && (theme != current.Theme || actionURL != "") {
		writeError(w, http.StatusForbidden, "Tema tambahan dan tautan aksi belum tersedia untuk acara ini.")
		return
	}
	if err := validateActionURL(actionURL); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if actionLabel == "" {
		actionLabel = "Buka Tautan"
	}
	if len(actionLabel) > 50 {
		writeError(w, http.StatusBadRequest, "Label tombol maksimal 50 karakter.")
		return
	}
	result, err := scanTimer(a.db.QueryRowContext(r.Context(), `
		UPDATE timers SET title=$1, description=$2, target_time=$3, theme=$4, action_url=NULLIF($5, ''), action_label=$6
		WHERE id=$7
		RETURNING id, slug, title, description, target_time, theme, COALESCE(action_url, ''), action_label, is_pro, created_at`,
		title, description, target.UTC(), theme, actionURL, actionLabel, current.ID))
	if err != nil {
		log.Printf("update timer: %v", err)
		writeError(w, http.StatusInternalServerError, "Perubahan gagal disimpan.")
		return
	}
	writeJSON(w, http.StatusOK, result)
}

func (a *app) subscribe(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Email string `json:"email"`
	}
	if err := decodeJSON(w, r, &input); err != nil {
		writeError(w, http.StatusBadRequest, "Request JSON tidak valid.")
		return
	}
	input.Email = strings.TrimSpace(strings.ToLower(input.Email))
	if len(input.Email) > 255 {
		writeError(w, http.StatusBadRequest, "Alamat email tidak valid.")
		return
	}
	address, err := mail.ParseAddress(input.Email)
	if err != nil || address.Address != input.Email {
		writeError(w, http.StatusBadRequest, "Masukkan alamat email yang valid.")
		return
	}
	result, err := a.db.ExecContext(r.Context(), `
		INSERT INTO subscribers (timer_id, email)
		SELECT id, $2 FROM timers WHERE slug=$1 AND is_pro=true
		ON CONFLICT (timer_id, email) DO NOTHING`, chi.URLParam(r, "slug"), input.Email)
	if err != nil {
		log.Printf("subscribe: %v", err)
		writeError(w, http.StatusInternalServerError, "Email gagal disimpan.")
		return
	}
	rows, err := result.RowsAffected()
	if err != nil {
		log.Printf("subscribe rows affected: %v", err)
		writeError(w, http.StatusInternalServerError, "Email gagal disimpan.")
		return
	}
	if rows == 0 {
		var exists bool
		err = a.db.QueryRowContext(r.Context(), `SELECT EXISTS (SELECT 1 FROM timers WHERE slug=$1)`, chi.URLParam(r, "slug")).Scan(&exists)
		if err != nil {
			log.Printf("check timer for subscribe: %v", err)
			writeError(w, http.StatusInternalServerError, "Email gagal disimpan.")
			return
		}
		if !exists {
			writeError(w, http.StatusNotFound, "Countdown tidak ditemukan.")
			return
		}
		var pro bool
		if err = a.db.QueryRowContext(r.Context(), `SELECT is_pro FROM timers WHERE slug=$1`, chi.URLParam(r, "slug")).Scan(&pro); err != nil {
			writeError(w, http.StatusInternalServerError, "Email gagal disimpan.")
			return
		}
		if !pro {
			writeError(w, http.StatusForbidden, "Pengingat email belum tersedia untuk acara ini.")
			return
		}
	}
	writeJSON(w, http.StatusCreated, map[string]string{"message": "Email berhasil didaftarkan."})
}

func (a *app) exportSubscribers(w http.ResponseWriter, r *http.Request) {
	current, ok := a.authorizedTimer(w, r)
	if !ok {
		return
	}
	if !current.IsPro {
		writeError(w, http.StatusForbidden, "Ekspor email belum tersedia untuk acara ini.")
		return
	}
	rows, err := a.db.QueryContext(r.Context(), `SELECT email, created_at FROM subscribers WHERE timer_id=$1 ORDER BY created_at`, current.ID)
	if err != nil {
		log.Printf("query subscribers: %v", err)
		writeError(w, http.StatusInternalServerError, "Daftar email gagal dimuat.")
		return
	}
	defer rows.Close()
	w.Header().Set("Content-Type", "text/csv; charset=utf-8")
	w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="%s-subscribers.csv"`, current.Slug))
	writer := csv.NewWriter(w)
	if err := writer.Write([]string{"email", "created_at"}); err != nil {
		log.Printf("write csv header: %v", err)
		return
	}
	for rows.Next() {
		var email string
		var createdAt time.Time
		if err := rows.Scan(&email, &createdAt); err != nil {
			log.Printf("scan subscriber: %v", err)
			return
		}
		if err := writer.Write([]string{email, createdAt.UTC().Format(time.RFC3339)}); err != nil {
			log.Printf("write subscriber csv: %v", err)
			return
		}
	}
	if err := rows.Err(); err != nil {
		log.Printf("iterate subscribers: %v", err)
		return
	}
	writer.Flush()
	if err := writer.Error(); err != nil {
		log.Printf("flush subscribers csv: %v", err)
	}
}

func (a *app) createPayment(w http.ResponseWriter, r *http.Request) {
	if a.xenditSecret == "" {
		writeError(w, http.StatusServiceUnavailable, "Pembayaran belum dikonfigurasi. Hubungi pengelola aplikasi.")
		return
	}
	var input struct {
		TimerID string `json:"timer_id"`
	}
	if err := decodeJSON(w, r, &input); err != nil || input.TimerID == "" {
		writeError(w, http.StatusBadRequest, "ID countdown wajib diisi.")
		return
	}
	token := r.Header.Get("X-Edit-Token")
	current, err := scanTimer(a.db.QueryRowContext(r.Context(), `SELECT id, slug, title, description, target_time, theme, COALESCE(action_url, ''), action_label, is_pro, created_at FROM timers WHERE id=$1 AND edit_token=$2`, input.TimerID, token))
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusUnauthorized, "Token pengelolaan tidak valid.")
		return
	}
	if err != nil {
		log.Printf("load timer for payment: %v", err)
		writeError(w, http.StatusInternalServerError, "Countdown gagal dimuat.")
		return
	}
	if current.IsPro {
		writeError(w, http.StatusConflict, "Fitur tambahan sudah aktif untuk countdown ini.")
		return
	}
	externalID, err := randomHex(16)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal membuat pembayaran.")
		return
	}
	body, _ := json.Marshal(map[string]any{
		"external_id":          "waktunya-" + externalID,
		"amount":               proPrice,
		"description":          "Fitur tambahan: " + current.Title,
		"currency":             "IDR",
		"invoice_duration":     86400,
		"success_redirect_url": a.appBaseURL + "/manage/" + url.PathEscape(current.Slug) + "?token=" + url.QueryEscape(token) + "&payment=success",
		"failure_redirect_url": a.appBaseURL + "/manage/" + url.PathEscape(current.Slug) + "?token=" + url.QueryEscape(token) + "&payment=failed",
		"metadata":             map[string]string{"timer_id": current.ID},
	})
	request, err := http.NewRequestWithContext(r.Context(), http.MethodPost, "https://api.xendit.co/v2/invoices", strings.NewReader(string(body)))
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal menyiapkan pembayaran.")
		return
	}
	request.SetBasicAuth(a.xenditSecret, "")
	request.Header.Set("Content-Type", "application/json")
	request.Header.Set("Idempotency-Key", externalID)
	client := &http.Client{Timeout: 15 * time.Second}
	response, err := client.Do(request)
	if err != nil {
		log.Printf("create Xendit invoice: %v", err)
		writeError(w, http.StatusBadGateway, "Layanan pembayaran tidak dapat dihubungi.")
		return
	}
	defer response.Body.Close()
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		detail, _ := io.ReadAll(io.LimitReader(response.Body, 2048))
		log.Printf("Xendit invoice returned %d: %s", response.StatusCode, strings.TrimSpace(string(detail)))
		writeError(w, http.StatusBadGateway, "Invoice pembayaran gagal dibuat. Coba lagi.")
		return
	}
	var invoice struct {
		ID         string `json:"id"`
		InvoiceURL string `json:"invoice_url"`
	}
	if err := json.NewDecoder(response.Body).Decode(&invoice); err != nil || invoice.ID == "" || invoice.InvoiceURL == "" {
		log.Printf("decode Xendit invoice: %v", err)
		writeError(w, http.StatusBadGateway, "Respons pembayaran tidak valid.")
		return
	}
	_, err = a.db.ExecContext(r.Context(), `INSERT INTO transactions (timer_id, xendit_invoice_id, amount, status, payment_url) VALUES ($1, $2, $3, 'PENDING', $4)`, current.ID, invoice.ID, proPrice, invoice.InvoiceURL)
	if err != nil {
		log.Printf("store transaction: %v", err)
		writeError(w, http.StatusInternalServerError, "Pembayaran dibuat tetapi gagal disimpan. Hubungi dukungan.")
		return
	}
	writeJSON(w, http.StatusCreated, map[string]string{"payment_url": invoice.InvoiceURL, "status": "PENDING"})
}

func (a *app) xenditWebhook(w http.ResponseWriter, r *http.Request) {
	if a.xenditCallbackToken == "" || r.Header.Get("x-callback-token") != a.xenditCallbackToken {
		writeError(w, http.StatusUnauthorized, "Token callback tidak valid.")
		return
	}
	var callback struct {
		ID     string `json:"id"`
		Status string `json:"status"`
	}
	if err := decodeJSON(w, r, &callback); err != nil || callback.ID == "" {
		writeError(w, http.StatusBadRequest, "Callback invoice tidak valid.")
		return
	}
	status := strings.ToUpper(callback.Status)
	if status != "PAID" && status != "SETTLED" && status != "EXPIRED" {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ignored"})
		return
	}
	tx, err := a.db.BeginTx(r.Context(), nil)
	if err != nil {
		log.Printf("begin webhook transaction: %v", err)
		writeError(w, http.StatusInternalServerError, "Callback gagal diproses.")
		return
	}
	defer tx.Rollback()
	var timerID string
	var currentStatus string
	err = tx.QueryRowContext(r.Context(), `SELECT timer_id, status FROM transactions WHERE xendit_invoice_id=$1 FOR UPDATE`, callback.ID).Scan(&timerID, &currentStatus)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "Invoice tidak dikenal.")
		return
	}
	if err != nil {
		log.Printf("load webhook invoice: %v", err)
		writeError(w, http.StatusInternalServerError, "Callback gagal diproses.")
		return
	}
	if currentStatus != "PAID" && (status == "PAID" || status == "SETTLED") {
		if _, err := tx.ExecContext(r.Context(), `UPDATE transactions SET status='PAID' WHERE xendit_invoice_id=$1`, callback.ID); err != nil {
			log.Printf("mark payment paid: %v", err)
			writeError(w, http.StatusInternalServerError, "Callback gagal diproses.")
			return
		}
		if _, err := tx.ExecContext(r.Context(), `UPDATE timers SET is_pro=true WHERE id=$1`, timerID); err != nil {
			log.Printf("enable pro: %v", err)
			writeError(w, http.StatusInternalServerError, "Callback gagal diproses.")
			return
		}
	} else if currentStatus == "PENDING" && status == "EXPIRED" {
		if _, err := tx.ExecContext(r.Context(), `UPDATE transactions SET status='EXPIRED' WHERE xendit_invoice_id=$1`, callback.ID); err != nil {
			log.Printf("mark payment expired: %v", err)
			writeError(w, http.StatusInternalServerError, "Callback gagal diproses.")
			return
		}
	}
	if err := tx.Commit(); err != nil {
		log.Printf("commit webhook transaction: %v", err)
		writeError(w, http.StatusInternalServerError, "Callback gagal diproses.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (a *app) authorizedTimer(w http.ResponseWriter, r *http.Request) (timer, bool) {
	token := r.Header.Get("X-Edit-Token")
	if token == "" {
		writeError(w, http.StatusUnauthorized, "Token pengelolaan diperlukan.")
		return timer{}, false
	}
	result, err := scanTimer(a.db.QueryRowContext(r.Context(), `
		SELECT id, slug, title, description, target_time, theme, COALESCE(action_url, ''), action_label, is_pro, created_at
		FROM timers WHERE slug=$1 AND edit_token=$2`, chi.URLParam(r, "slug"), token))
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusUnauthorized, "Token pengelolaan tidak valid.")
		return timer{}, false
	}
	if err != nil {
		log.Printf("authorize timer: %v", err)
		writeError(w, http.StatusInternalServerError, "Countdown gagal dimuat.")
		return timer{}, false
	}
	return result, true
}

func scanTimer(row interface{ Scan(...any) error }) (timer, error) {
	var result timer
	err := row.Scan(&result.ID, &result.Slug, &result.Title, &result.Description, &result.TargetTime, &result.Theme, &result.ActionURL, &result.ActionLabel, &result.IsPro, &result.CreatedAt)
	return result, err
}

func decodeJSON(w http.ResponseWriter, r *http.Request, destination any) error {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(destination); err != nil {
		return err
	}
	var extra any
	if err := decoder.Decode(&extra); !errors.Is(err, io.EOF) {
		return fmt.Errorf("request must contain one JSON value")
	}
	return nil
}

func validateActionURL(value string) error {
	if value == "" {
		return nil
	}
	parsed, err := url.ParseRequestURI(value)
	if err != nil || (parsed.Scheme != "https" && parsed.Scheme != "http") || parsed.Host == "" {
		return errors.New("Tautan aksi harus diawali http:// atau https://.")
	}
	return nil
}

func validTheme(value string) bool {
	switch value {
	case "dark", "light", "blue", "red":
		return true
	default:
		return false
	}
}

var slugChars = regexp.MustCompile(`[^a-z0-9]+`)

func makeSlug(title string) (string, error) {
	var builder strings.Builder
	for _, character := range strings.ToLower(title) {
		if unicode.IsLetter(character) && character <= unicode.MaxASCII || unicode.IsDigit(character) {
			builder.WriteRune(character)
		} else if unicode.IsSpace(character) || character == '-' || character == '_' {
			builder.WriteByte('-')
		}
	}
	base := strings.Trim(slugChars.ReplaceAllString(builder.String(), "-"), "-")
	if base == "" {
		base = "acara"
	}
	if len(base) > 42 {
		base = strings.TrimRight(base[:42], "-")
	}
	suffix, err := randomHex(2)
	if err != nil {
		return "", err
	}
	return base + "-" + suffix, nil
}

func randomHex(bytes int) (string, error) {
	buffer := make([]byte, bytes)
	if _, err := rand.Read(buffer); err != nil {
		return "", err
	}
	return hex.EncodeToString(buffer), nil
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(value); err != nil {
		log.Printf("write JSON response: %v", err)
	}
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func envOr(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}
