"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { CreatedTimer, apiRequest } from "@/lib/api";
import ModeToggle from "./ModeToggle";
import WaktunyaLogo from "./WaktunyaLogo";
import { LeafBranch } from "./Decorations";

const themes = [
  { id: "dark", label: "Malam", swatch: "#3a2c22" },
  { id: "light", label: "Siang", swatch: "#f4ecd8" },
  { id: "blue", label: "Teal", swatch: "#3f5a63" },
  { id: "red", label: "Terakota", swatch: "#9e4e3d" },
] as const;

function defaultDate() {
  const date = new Date(Date.now() + 7 * 86400000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

function localDateInputNow() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

function MiniCountdown({ target }: { target: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, []);
  const remaining = now === null ? 0 : Math.max(0, new Date(target).getTime() - now);
  const units = [
    Math.floor(remaining / 86400000),
    Math.floor((remaining / 3600000) % 24),
    Math.floor((remaining / 60000) % 60),
    Math.floor((remaining / 1000) % 60),
  ];
  return (
    <div className="preview-clock">
      {units.map((unit, index) => (
        <div className="preview-unit" key={index}>
          <strong>{String(unit).padStart(2, "0")}</strong>
          <span>{["HARI", "JAM", "MENIT", "DETIK"][index]}</span>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [target, setTarget] = useState(defaultDate);
  const [theme, setTheme] = useState<(typeof themes)[number]["id"]>("dark");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<CreatedTimer | null>(null);
  const [embedMode, setEmbedMode] = useState<"popup" | "inline">("popup");
  const [embedCopied, setEmbedCopied] = useState(false);
  const [siteOrigin, setSiteOrigin] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const selectedTheme = useMemo(
    () => themes.find((item) => item.id === theme) ?? themes[0],
    [theme],
  );
  useEffect(() => setSiteOrigin(window.location.origin), []);

  const safeEmbedTitle =
    created?.title.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return entities[character] ?? character;
    }) ?? "";
  const embedCode = created
    ? embedMode === "popup"
      ? `<script src="${siteOrigin}/waktunya-widget.js" data-slug="${created.slug}" data-label="Lihat hitung mundur"></script>`
      : `<iframe src="${siteOrigin}/embed/${created.slug}" title="${safeEmbedTitle}" width="100%" height="240" frameborder="0" loading="lazy" style="border:0;border-radius:12px;max-width:560px"></iframe>`
    : "";

  async function copyEmbedCode() {
    await navigator.clipboard.writeText(embedCode);
    setEmbedCopied(true);
    window.setTimeout(() => setEmbedCopied(false), 1800);
  }

  async function createTimer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const timer = await apiRequest<CreatedTimer>("/timers", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          target_time: new Date(target).toISOString(),
          theme,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });
      localStorage.setItem(`timer-token:${timer.slug}`, timer.edit_token);
      setCreated(timer);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gagal membuat acara.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <div className="hero-shell">
        <LeafBranch className="hero-leaf hero-leaf-left" />
        <LeafBranch className="hero-leaf hero-leaf-bottom" />
        <LeafBranch className="hero-leaf hero-leaf-top" />
        <nav className="topbar wrap">
          <Link aria-label="waktunya, beranda" className="brand" href="/">
            <WaktunyaLogo idPrefix="home-nav" />
          </Link>
        <button
          className="menu-toggle"
          type="button"
          aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="home-navigation"
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          <span /><span /><span />
        </button>
          <div id="home-navigation" className={`home-nav-links${mobileMenuOpen ? " is-open" : ""}`}>
            <a className="nav-link" href="#cara-kerja" onClick={() => setMobileMenuOpen(false)}>Cara kerja</a>
            <a className="nav-link" href="#pasang-di-website" onClick={() => setMobileMenuOpen(false)}>Pasang di website</a>
            <Link className="nav-link" href="/coming-soon" onClick={() => setMobileMenuOpen(false)}>Coming soon</Link>
            <ModeToggle />
          </div>
        </nav>

        <section className="hero wrap">
          <div className="hero-copy">
            <div className="eyebrow">UJI COBA GRATIS · SEGERA HADIR</div>
            <h1>Bikin semua orang<br /><em>ikut menunggu.</em></h1>
            <p className="hero-lead">
              Countdown cantik untuk peluncuran, webinar, flash sale, atau apa pun yang layak ditunggu.
            </p>
            <div className="social-proof">
              <span className="hero-note-mark">•</span>
              <span>Part of bikinevents.com · Masih tahap uji coba, segera hadir.</span>
            </div>
          </div>
          <div className={`floating-card theme-${theme}`}>
            <span className="card-kicker">HITUNG MUNDUR DIMULAI</span>
            <h2>{title || "Kejutan besar sedang disiapkan"}</h2>
            <MiniCountdown target={target} />
            <div className="card-footer">Dibuat dengan <b>♥</b> di waktunya.bikinevents.com</div>
          </div>
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
        </section>
      </div>

      <section className="builder-section" id="buat">
        <div className="wrap builder-grid">
          <div className="builder-intro">
            <div className="section-index">01 / MULAI DARI SINI</div>
            <h2>Momen apa<br />yang kamu tunggu?</h2>
            <p>Isi detailnya, pilih suasananya, lalu bagikan tautan countdown-mu ke semua orang.</p>
            <div className="trust-note"><span>✦</span> Uji coba gratis sementara. Layanan penuh segera hadir.</div>
          </div>
          <div className="form-card">
            {created ? (
              <div className="success-panel">
                <div className="success-icon">✓</div>
                <div className="section-index">COUNTDOWN SIAP</div>
                <h3>{created.title}</h3>
                <p>Bagikan tautan ini atau kelola countdown-mu kapan saja.</p>
                <div className="share-url">{typeof window !== "undefined" ? `${window.location.origin}/t/${created.slug}` : `/t/${created.slug}`}</div>
                <div className="success-actions">
                  <Link className="button button-dark" href={`/t/${created.slug}`}>Lihat halaman</Link>
                  <Link className="button button-outline" href={`/manage/${created.slug}?token=${created.edit_token}`}>Kelola acara</Link>
                </div>
                <section className="embed-panel">
                  <div className="embed-panel-heading">
                    <span className="section-index">PASANG DI WEBSITE LAIN</span>
                    <p>Tampilkan countdown sebagai popup atau sematkan langsung.</p>
                  </div>
                  <div className="embed-tabs" role="tablist" aria-label="Cara memasang countdown">
                    <button className={embedMode === "popup" ? "active" : ""} type="button" role="tab" aria-selected={embedMode === "popup"} onClick={() => setEmbedMode("popup")}>Popup</button>
                    <button className={embedMode === "inline" ? "active" : ""} type="button" role="tab" aria-selected={embedMode === "inline"} onClick={() => setEmbedMode("inline")}>Sematkan</button>
                  </div>
                  <label className="sr-only" htmlFor="embed-code">Kode embed countdown</label>
                  <textarea id="embed-code" className="embed-code" readOnly rows={3} value={embedCode} onFocus={(event) => event.currentTarget.select()} />
                  <button className="button button-outline embed-copy" type="button" onClick={copyEmbedCode}>{embedCopied ? "Kode tersalin ✓" : "Salin kode embed"}</button>
                  <p className="embed-help">{embedMode === "popup" ? "Tombol akan membuka countdown dalam popup di website pengunjung." : "Iframe menampilkan countdown langsung di dalam halaman."}</p>
                </section>
                <button className="text-button" onClick={() => setCreated(null)}>Buat countdown lain</button>
              </div>
            ) : (
              <form onSubmit={createTimer}>
                <label className="field-label" htmlFor="title">Nama acara <span>*</span></label>
                <input id="title" maxLength={120} placeholder="Contoh: Peluncuran koleksi terbaru" required value={title} onChange={(e) => setTitle(e.target.value)} />
                <label className="field-label" htmlFor="description">Sedikit cerita <small>OPSIONAL</small></label>
                <textarea id="description" maxLength={500} placeholder="Beri tahu orang-orang apa yang akan datang..." rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
                <label className="field-label" htmlFor="target">Waktu dimulai <span>*</span></label>
                <input id="target" type="datetime-local" required value={target} min={localDateInputNow()} onChange={(e) => setTarget(e.target.value)} />
                <div className="field-label theme-heading">Tema <small>MALAM · UJI COBA</small></div>
                <div className="theme-picker">
                  {themes.map((item) => (
                    <button className={`theme-option ${theme === item.id ? "selected" : ""}`} key={item.id} onClick={() => setTheme(item.id)} type="button" aria-label={item.label} disabled={item.id !== "dark"} title={item.id !== "dark" ? "Tema ini segera tersedia" : undefined}>
                      <span style={{ backgroundColor: item.swatch }} />{item.label}{item.id === "dark" && <em>UJI COBA</em>}
                    </button>
                  ))}
                </div>
                {error && <div className="error-message" role="alert">{error}</div>}
                <button className="button button-dark create-button" disabled={busy}>
                  {busy ? "Sedang menyiapkan..." : "Mulai uji coba gratis"}
                </button>
                <p className="form-footnote">Dengan melanjutkan, kamu menyetujui ketentuan penggunaan kami. Saat ini masih tahap uji coba gratis dan segera hadir.</p>
              </form>
            )}
          </div>
        </div>
      </section>

      <section className="features wrap" id="cara-kerja">
        <div className="section-index">02 / KECIL TAPI BERKESAN</div>
        <div className="features-heading"><h2>Semua yang dibutuhkan.<br /><em>Tanpa yang tak perlu.</em></h2><p>Dari hitung mundur pertama sampai momen itu tiba.</p></div>
        <div className="feature-grid">
          <article><span className="feature-number">01</span><div className="feature-icon">◷</div><h3>Selalu tepat waktu</h3><p>Hitung mundur akurat lintas zona waktu. Semua orang melihat waktu yang sama.</p></article>
          <article><span className="feature-number">02</span><div className="feature-icon">◉</div><h3>Mudah dibagikan</h3><p>Satu tautan untuk WhatsApp, Instagram, atau bio profilmu. Langsung siap.</p></article>
          <article><span className="feature-number">03</span><div className="feature-icon">✳</div><h3>Jadi lebih personal</h3><p>Upgrade per acara untuk hapus watermark, kumpulkan email, dan arahkan pengunjung.</p></article>
        </div>
      </section>

      <section className="embed-guide wrap" id="pasang-di-website">
        <div className="embed-guide-intro">
          <div className="section-index">03 / BISA DIPASANG DI WEBSITE LAIN</div>
          <h2>Countdown-mu,<br /><em>di mana saja.</em></h2>
          <p>
            Setelah event berhasil dibuat, kamu langsung mendapat kode siap pakai.
            Salin kodenya lalu tempel di HTML website, blog, atau landing page milikmu.
            Tidak perlu membuat akun atau mengatur server.
          </p>
        </div>
        <div className="embed-guide-details">
          <article className="embed-guide-step">
            <span>01</span>
            <div><h3>Buat event seperti biasa</h3><p>Isi judul, deskripsi, dan waktu countdown. Setelah tersimpan, panel kode pemasangan muncul di halaman yang sama.</p></div>
          </article>
          <article className="embed-guide-step">
            <span>02</span>
            <div><h3>Pilih Popup atau Sematkan</h3><p>Popup menambahkan tombol yang membuka countdown di jendela overlay. Sematkan menampilkan countdown langsung di dalam halaman website.</p></div>
          </article>
          <article className="embed-guide-step">
            <span>03</span>
            <div><h3>Salin lalu tempel kodenya</h3><p>Tekan “Salin kode embed” dan tempel kode di lokasi website tempat tombol atau countdown ingin ditampilkan.</p></div>
          </article>
          <div className="embed-guide-code">
            <span>CONTOH KODE POPUP</span>
            <code>{'<script src="https://waktunya.bikinevents.com/waktunya-widget.js" data-slug="slug-event"></script>'}</code>
            <small>Kode yang disalin otomatis memakai alamat website dan slug event milikmu.</small>
          </div>
        </div>
      </section>

      <footer className="footer wrap"><Link aria-label="waktunya, beranda" className="brand" href="/"><WaktunyaLogo idPrefix="home-foot" /></Link><span>Part of bikinevents.com</span><a className="home-creator" href="https://dhiyaa-fazila.my.id/portofolio" target="_blank" rel="noopener noreferrer">Created by pajil.dev</a></footer>
    </main>
  );
}
