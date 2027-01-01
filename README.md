# waktunya.bikinevents.com

**Jadikan momen yang ditunggu terasa lebih dekat.** Buat countdown acara yang rapi, bagikan lewat satu tautan, atau pasang langsung di website. Tidak perlu membuat akun untuk mulai.

**Part of bikinevents.com**

## Kenapa waktunya?

- **Siap dibagikan:** setiap acara mendapat halaman publik dengan tautan sendiri.
- **Tetap tepat waktu:** hitung mundur berjalan langsung hingga hari acara.
- **Cocok dengan website kamu:** pasang sebagai tombol popup atau sematkan countdown dengan iframe.
- **Mudah dikelola:** ubah judul, deskripsi, waktu, dan pengaturan acara lewat tautan pengelolaan privat.
- **Mulai tanpa hambatan:** buat countdown tanpa registrasi akun.
- **Mode malam:** gunakan tampilan malam atau siang dan preferensi tersimpan di browser.

### Fitur untuk acara yang lebih berkesan

Fitur tambahan per acara tersedia seharga **Rp15.000** melalui pembayaran Xendit. Setelah pembayaran terverifikasi, fitur dapat mencakup penghapusan watermark, pengumpulan email pengingat, tombol tujuan saat countdown selesai, dan ekspor daftar subscriber CSV.

## Cara kerjanya

1. Masukkan nama acara, deskripsi opsional, serta tanggal dan waktu.
2. Buat countdown dan salin tautan publik untuk dibagikan.
3. Jika ingin menampilkan countdown di website, salin kode popup atau iframe yang tersedia setelah acara dibuat.
4. Kelola detail acara melalui tautan pengelolaan privat yang diberikan saat pembuatan.

Kode embed menggunakan alamat origin yang sedang dibuka. Contoh script popup:

```html
<script
  src="https://waktunya.bikinevents.com/waktunya-widget.js"
  data-slug="slug-acara"
  data-label="Lihat hitung mundur">
</script>
```

Untuk tampilan inline, gunakan iframe:

```html
<iframe
  src="https://waktunya.bikinevents.com/embed/slug-acara"
  title="Countdown acara"
  width="100%"
  height="240"
  loading="lazy"
  style="border:0;border-radius:12px;max-width:560px">
</iframe>
```

Ganti `slug-acara` dengan slug countdown kamu. Untuk lingkungan selain produksi, sesuaikan host pada snippet dengan alamat yang digunakan.

## Struktur aplikasi

Frontend, API, dan environment dikonfigurasi secara terpisah:

```text
frontend/  Next.js, React, TypeScript, widget publik
backend/   Go API, migrasi SQL, integrasi pembayaran
```

## Menjalankan lokal

### Persyaratan

- Node.js 20.9 atau lebih baru dan npm
- Go 1.24 atau lebih baru
- PostgreSQL 16 atau Docker Compose

### 1. Siapkan konfigurasi lokal

```sh
cp frontend/.env.example frontend/.env.local
cp backend/.env.example backend/.env
```

Frontend membaca `NEXT_PUBLIC_API_URL` dan `NEXT_PUBLIC_SITE_URL`. Backend membaca `DATABASE_URL`, `FRONTEND_ORIGIN`, `PORT`, `APP_BASE_URL`, serta kredensial Xendit bila fitur pembayaran diaktifkan. File environment lokal diabaikan Git.

### 2. Jalankan PostgreSQL

Dari root project:

```sh
docker compose up -d db
```

Migrasi awal dijalankan otomatis saat volume database dibuat pertama kali. Untuk database yang sudah ada atau Supabase, jalankan `backend/migrations/001_init.sql` sesuai prosedur database kamu, lalu atur `DATABASE_URL`.

### 3. Jalankan backend

```sh
cd backend
go mod download
go run .
```

API tersedia di `http://localhost:8080`.

### 4. Jalankan frontend

Di terminal lain:

```sh
cd frontend
npm install
npm run dev
```

Buka `http://localhost:3000`.

### Konfigurasi pembayaran

Untuk mengaktifkan pembayaran, isi `XENDIT_SECRET_KEY` dan `XENDIT_CALLBACK_TOKEN` di `backend/.env`. Arahkan callback Xendit ke:

```text
https://<api-domain>/api/v1/webhooks/xendit
```

`FRONTEND_ORIGIN` membatasi origin yang diizinkan oleh CORS. `APP_BASE_URL` menentukan alamat frontend untuk alur kembali dari invoice. Jangan masukkan secret key ke environment frontend atau repository.

## API

Semua endpoint aplikasi berada di `/api/v1`.

| Method | Endpoint | Akses |
|---|---|---|
| `POST` | `/timers` | Publik |
| `GET` | `/timers/{slug}` | Publik |
| `PATCH` | `/timers/{slug}` | Header `X-Edit-Token` |
| `POST` | `/timers/{slug}/subscribe` | Publik, fitur tambahan aktif |
| `GET` | `/timers/{slug}/subscribers/export` | Header `X-Edit-Token`, fitur tambahan aktif |
| `POST` | `/payments/create` | Header `X-Edit-Token` |
| `POST` | `/webhooks/xendit` | Header callback token Xendit |

`edit_token` diberikan saat countdown dibuat. Tautan pengelolaan memberi akses untuk mengubah acara; simpan dan bagikan dengan hati-hati. Aplikasi saat ini menggunakan tautan privat, bukan akun dan login pengguna.

## Pemeriksaan proyek

```sh
cd frontend
npm run typecheck
npm run build

cd ../backend
go test ./...
go vet ./...
```
