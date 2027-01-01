"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { API_URL, Timer, apiRequest, formattedDate } from "@/lib/api";
import ModeToggle from "../../ModeToggle";
import WaktunyaLogo, { WaktunyaMark } from "../../WaktunyaLogo";

type Transaction = { status: string; payment_url: string };
export default function ManagePage({ params }: { params: Promise<{ slug: string }> }) {
  const [slug, setSlug] = useState("");
  const [token, setToken] = useState("");
  const [timer, setTimer] = useState<Timer | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [target, setTarget] = useState("");
  const [theme, setTheme] = useState("dark");
  const [actionUrl, setActionUrl] = useState("");
  const [actionLabel, setActionLabel] = useState("Buka Tautan");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([params, Promise.resolve(new URLSearchParams(window.location.search).get("token") || localStorage.getItem(`timer-token:${window.location.pathname.split("/").pop()}`) || "")]).then(([route, editToken]) => {
      if (!active) return;
      setSlug(route.slug);
      setToken(editToken);
      void apiRequest<Timer>(`/timers/${encodeURIComponent(route.slug)}`)
        .then((data) => {
          if (!active) return;
          setTimer(data); setTitle(data.title); setDescription(data.description || "");
          const date = new Date(data.target_time);
          date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
          setTarget(date.toISOString().slice(0, 16)); setTheme(data.theme);
          setActionUrl(data.action_url || ""); setActionLabel(data.action_label || "Buka Tautan");
        })
        .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Acara tidak ditemukan."));
    });
    return () => { active = false; };
  }, [params]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice(""); setError("");
    try {
      const updated = await apiRequest<Timer>(`/timers/${encodeURIComponent(slug)}`, {
        method: "PATCH",
        headers: { "X-Edit-Token": token },
        body: JSON.stringify({ title: title.trim(), description: description.trim(), target_time: new Date(target).toISOString(), theme, action_url: actionUrl.trim(), action_label: actionLabel.trim() }),
      });
      setTimer(updated); setNotice("Perubahan berhasil disimpan.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gagal menyimpan perubahan.");
    } finally { setBusy(false); }
  }

  async function upgrade() {
    setBusy(true); setError(""); setNotice("");
    try {
      const payment = await apiRequest<Transaction>("/payments/create", {
        method: "POST",
        headers: { "X-Edit-Token": token },
        body: JSON.stringify({ timer_id: timer?.id }),
      });
      window.location.assign(payment.payment_url);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gagal membuat pembayaran.");
    } finally { setBusy(false); }
  }

  async function exportSubscribers() {
    setBusy(true); setError("");
    try {
      const response = await fetch(`${API_URL}/timers/${encodeURIComponent(slug)}/subscribers/export`, { headers: { "X-Edit-Token": token } });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Gagal mengunduh daftar email.");
      }
      const file = await response.blob();
      const url = URL.createObjectURL(file);
      const link = document.createElement("a"); link.href = url; link.download = `${slug}-subscribers.csv`; link.click();
      URL.revokeObjectURL(url);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Gagal mengunduh daftar email."); }
    finally { setBusy(false); }
  }

  if (error && !timer) return <main className="center-state"><WaktunyaMark className="state-mark" idPrefix="manage-error" /><h1>Acara tidak ditemukan</h1><p>{error}</p><Link href="/">Kembali ke beranda</Link></main>;
  if (!timer) return <main className="center-state"><span className="loader" />Memuat pengaturan...</main>;
  if (!token) return <main className="center-state"><WaktunyaMark className="state-mark" idPrefix="manage-token" /><h1>Link pengelola diperlukan</h1><p>Buka halaman pengelolaan dari link yang kamu terima saat membuat countdown.</p><Link className="button button-dark" href={`/t/${slug}`}>Lihat countdown</Link></main>;

  return (
    <main className="manage-page">
      <nav className="manage-nav">
        <Link aria-label="waktunya, beranda" className="brand" href="/">
          <WaktunyaLogo idPrefix="manage-nav" />
        </Link>
        <div className="manage-nav-actions">
          <Link className="button button-outline" href={`/t/${slug}`} target="_blank">Lihat halaman</Link>
          <ModeToggle />
        </div>
      </nav>
      <div className="manage-layout">
        <aside className="manage-sidebar">
          <div className="section-index">PENGELOLAAN ACARA</div>
          <h1>{timer.title}</h1>
          <p>Dibuat {formattedDate(timer.created_at)}</p>
          <div className="status-pill">{timer.is_pro ? "FITUR TAMBAHAN AKTIF" : "UJI COBA GRATIS"}</div>
          <div className="sidebar-tip">Link ini bersifat pribadi. Simpan baik-baik agar hanya kamu yang bisa mengelola countdown.</div>
        </aside>
        <div className="manage-main">
          <div className="manage-heading">
            <div><div className="section-index">DETAIL COUNTDOWN</div><h2>Pengaturan acara</h2></div>
          </div>
          <form className="manage-form" onSubmit={save}>
            <label className="field-label" htmlFor="manage-title">Nama acara</label>
            <input id="manage-title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
            <label className="field-label" htmlFor="manage-description">Deskripsi</label>
            <textarea id="manage-description" maxLength={500} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            <label className="field-label" htmlFor="manage-target">Waktu dimulai</label>
            <input id="manage-target" type="datetime-local" required value={target} onChange={(e) => setTarget(e.target.value)} />
            <label className="field-label" htmlFor="manage-theme">Tema</label>
            <select id="manage-theme" disabled={!timer.is_pro} value={theme} onChange={(e) => setTheme(e.target.value)}>
              <option value="dark">Malam</option><option value="light">Siang</option><option value="blue">Biru</option><option value="red">Merah</option>
            </select>
            {!timer.is_pro && <small className="field-help">Tema Malam tersedia untuk uji coba. Tema lainnya segera hadir.</small>}
            {timer.is_pro && (
              <>
                <div className="form-divider" />
                <div className="section-index">AKSI SAAT HITUNG MUNDUR SELESAI</div>
                <label className="field-label" htmlFor="action-url">Tautan tujuan</label>
                <input id="action-url" type="url" placeholder="https://..." value={actionUrl} onChange={(e) => setActionUrl(e.target.value)} />
                <label className="field-label" htmlFor="action-label">Teks tombol</label>
                <input id="action-label" maxLength={50} value={actionLabel} onChange={(e) => setActionLabel(e.target.value)} />
              </>
            )}
            {notice && <div className="success-message">{notice}</div>}
            {error && <div className="error-message" role="alert">{error}</div>}
            <button className="button button-dark" disabled={busy}>{busy ? "Menyimpan..." : "Simpan perubahan"}</button>
          </form>
          <section className="upgrade-card">
            <div className="upgrade-head">
              <div>
                <div className="section-index">{timer.is_pro ? "FITUR TAMBAHAN AKTIF" : "BUAT MOMEN LEBIH BERKESAN"}</div>
                <h3>{timer.is_pro ? "Fitur tambahan aktif" : "Tambahkan fitur ke acaramu."}</h3>
              </div>
              <span className="upgrade-price">Rp15.000 <small>/ acara</small></span>
            </div>
            {timer.is_pro ? (
              <>
                <p>Watermark dihapus, tombol aksi aktif, dan kamu bisa mengumpulkan email pengunjung.</p>
                <button className="button button-outline" onClick={exportSubscribers} disabled={busy}>Unduh daftar email (.csv)</button>
              </>
            ) : (
              <>
                <p>Hilangkan watermark, kumpulkan email pengunjung, dan tampilkan tautan aksi saat waktunya tiba.</p>
                <button className="button button-gold" onClick={upgrade} disabled={busy}>{busy ? "Menyiapkan pembayaran..." : "Aktifkan fitur tambahan"}</button>
              </>
            )}
          </section>
          <div className="manage-footnote">Pembayaran aman diproses oleh Xendit. Fitur tambahan aktif otomatis setelah pembayaran terverifikasi.</div>
        </div>
      </div>
    </main>
  );
}
