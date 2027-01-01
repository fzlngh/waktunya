import type { Metadata } from "next";
import Link from "next/link";
import ModeToggle from "../ModeToggle";
import WaktunyaLogo, { WaktunyaMark } from "../WaktunyaLogo";
import { ogImage } from "@/lib/site";

export const metadata: Metadata = {
  title: "Segera hadir",
  description:
    "Kenalan dengan waktunya, countdown untuk setiap momen penting yang segera hadir. Saat ini tersedia uji coba gratis untuk membuat halaman hitung mundur acara yang siap dibagikan atau dipasang di website. Part of bikinevents.com.",
  keywords: [
    "waktunya",
    "coming soon waktunya",
    "countdown acara online",
    "uji coba hitung mundur",
    "bikinevents",
  ],
  alternates: {
    canonical: "/coming-soon",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "/coming-soon",
    siteName: "waktunya",
    title: "Segera hadir — waktunya",
    description:
      "waktunya segera hadir. Kenalan dengan countdown untuk setiap momen penting dan coba uji coba gratisnya.",
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title: "Segera hadir — waktunya",
    description:
      "waktunya segera hadir. Kenalan dengan countdown untuk setiap momen penting dan coba uji coba gratisnya.",
    images: [
      {
        url: ogImage.url,
        alt: ogImage.alt,
        width: ogImage.width,
        height: ogImage.height,
      },
    ],
  },
};

const screens = [
  { title: "BUAT ACARA", kind: "form" },
  { title: "HITUNG MUNDUR", kind: "countdown" },
  { title: "ATUR ACARA", kind: "settings" },
  { title: "ACARA SIAP", kind: "created" },
  { title: "HALAMAN ACARA", kind: "event" },
  { title: "PENGATURAN", kind: "manage" },
  { title: "PENGINGAT", kind: "reminder" },
  { title: "BAGIKAN", kind: "share" },
] as const;

function PhonePreview() {
  return (
    <div className="showcase-phone" aria-label="Pratinjau aplikasi waktunya.bikinevents.com">
      <div className="phone-island"><span /></div>
      <div className="phone-screen">
        <div className="phone-status"><span>9:41</span><span>● ● ▰</span></div>
        <div className="phone-brand">
          <WaktunyaMark className="phone-mark" idPrefix="cs-phone" />
          <strong>waktunya</strong>
          <span>part of bikinevents</span>
        </div>
        <span className="phone-kicker">SEBUAH MOMEN AKAN TIBA</span>
        <h2>Peluncuran<br /><em>koleksi baru.</em></h2>
        <p>Sabtu, 9 Januari<br />09.00 WIB</p>
        <div className="phone-timer">
          <div><b>08</b><small>HARI</small></div>
          <i>:</i>
          <div><b>12</b><small>JAM</small></div>
          <i>:</i>
          <div><b>24</b><small>MENIT</small></div>
        </div>
        <div className="phone-share">＋ &nbsp; TAMBAHKAN KE KALENDER</div>
        <div className="phone-bottom">DIBUAT DENGAN WAKTUNYA.BIKINEVENTS.COM</div>
      </div>
    </div>
  );
}

function ScreenPreview({ kind }: { kind: (typeof screens)[number]["kind"] }) {
  if (kind === "form") {
    return <><div className="screen-heading">Bikin momen<br />jadi lebih dekat.</div><div className="screen-label">NAMA ACARA</div><div className="screen-input">Peluncuran koleksi...</div><div className="screen-label">WAKTU DIMULAI</div><div className="screen-input">9 Jan 2027 · 09.00</div><div className="screen-button">BUAT COUNTDOWN</div></>;
  }
  if (kind === "countdown") {
    return <><div className="screen-kicker">ACARA DIMULAI DALAM</div><div className="screen-count">08<span>:</span>12<span>:</span>24</div><div className="screen-count-label">HARI &nbsp;&nbsp; JAM &nbsp;&nbsp; MENIT</div><div className="screen-rule" /><div className="screen-caption">Peluncuran koleksi baru</div><div className="screen-button">BAGIKAN ACARA</div></>;
  }
  if (kind === "settings") {
    return <><div className="screen-heading">Atur detail<br />acaramu.</div><div className="screen-label">TANGGAL & WAKTU</div><div className="screen-input">9 Januari · 09.00</div><div className="screen-label">PILIH TEMA</div><div className="screen-swatches"><i /><i /><i /><i /></div><div className="screen-button">SIMPAN PERUBAHAN</div></>;
  }
  if (kind === "created") {
    return <><div className="screen-success">✓</div><div className="screen-heading centered">Countdown<br />siap dibagikan.</div><div className="screen-link">/koleksi-baru</div><div className="screen-button">SALIN TAUTAN</div><div className="screen-text-link">LIHAT HALAMAN</div></>;
  }
  if (kind === "event") {
    return <><div className="screen-kicker">SEBUAH MOMEN MENDEKAT</div><div className="screen-heading">Peluncuran<br /><em>koleksi baru.</em></div><div className="screen-mini-clock"><b>08</b><b>12</b><b>24</b></div><div className="screen-mini-label">HARI &nbsp; JAM &nbsp; MENIT</div><div className="screen-button">+ KALENDER</div></>;
  }
  if (kind === "manage") {
    return <><div className="screen-heading">Kelola<br />acaramu.</div><div className="screen-label">NAMA ACARA</div><div className="screen-input">Peluncuran koleksi baru</div><div className="screen-label">TAUTAN ACARA</div><div className="screen-link">/koleksi-baru</div><div className="screen-button">SIMPAN</div></>;
  }
  if (kind === "reminder") {
    return <><div className="screen-kicker">JANGAN SAMPAI TERLEWAT</div><div className="screen-heading centered">Ingatkan aku<br />saat waktunya.</div><div className="screen-input">nama@email.com</div><div className="screen-button">KIRIM PENGINGAT</div><div className="screen-small-copy">Kami akan mengingatkanmu saat acara dimulai.</div></>;
  }
  return <><div className="screen-heading">Ajak temanmu<br />ikut menunggu.</div><div className="screen-share-icon">LINK</div><div className="screen-input">/koleksi-baru</div><div className="screen-button">SALIN TAUTAN</div><div className="screen-text-link">BAGIKAN KE WHATSAPP</div></>;
}

export default function ComingSoonPage() {
  return (
    <main className="showcase-page">
      <header className="showcase-nav">
        <Link aria-label="waktunya, beranda" className="brand showcase-brand" href="/">
          <WaktunyaLogo idPrefix="cs-nav" />
        </Link>
        <div className="showcase-nav-actions">
          <Link className="showcase-back" href="/">Kembali ke menu utama</Link>
          <ModeToggle />
        </div>
      </header>

      <section className="showcase-board">
        <div className="showcase-leaf leaf-one" />
        <div className="showcase-leaf leaf-two" />
        <div className="showcase-title">
          <span>KENALAN DENGAN WAKTUNYA · UJI COBA GRATIS</span>
          <h1>COUNTDOWN &<br />EVENT PAGE<br />BUAT MOMENMU</h1>
          <p>Setiap momen besar punya hitung mundurnya.</p>
        </div>
        <PhonePreview />
        <div className="showcase-gallery">
          {screens.map((screen, index) => (
            <article className="showcase-screen" key={screen.kind}>
              <div className="screen-topbar"><WaktunyaMark className="screen-logo" idPrefix={`cs-screen-${index}`} /><span>•••</span></div>
              <div className={`screen-content screen-${screen.kind}`}>
                <ScreenPreview kind={screen.kind} />
              </div>
              <div className="screen-caption-row"><span>{String(index + 1).padStart(2, "0")}</span>{screen.title}</div>
            </article>
          ))}
        </div>
        <div className="showcase-note">SEGERA HADIR · UJI COBA GRATIS UNTUK ACARA, PELUNCURAN, DAN HAL YANG LAYAK DITUNGGU.</div>
      </section>

      <footer className="showcase-footer">
        <Link aria-label="waktunya, beranda" className="brand showcase-brand" href="/">
          <WaktunyaLogo idPrefix="cs-foot" />
        </Link>
        <Link className="showcase-cta" href="/#buat">Coba uji coba gratis</Link>
        <span className="showcase-parent">Part of bikinevents.com</span>
        <a href="https://dhiyaa-fazila.my.id/portofolio" target="_blank" rel="noopener noreferrer">
          CREATED BY <strong>PAJIL.DEV</strong>
        </a>
      </footer>
    </main>
  );
}
