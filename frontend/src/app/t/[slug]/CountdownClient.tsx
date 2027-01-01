"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Timer, apiRequest, formattedDate } from "@/lib/api";
import ModeToggle from "../../ModeToggle";
import WaktunyaLogo, { WaktunyaMark } from "../../WaktunyaLogo";

type Parts = { days: number; hours: number; minutes: number; seconds: number };
function getParts(target: string): Parts {
  const difference = Math.max(0, new Date(target).getTime() - Date.now());
  return {
    days: Math.floor(difference / 86400000),
    hours: Math.floor((difference / 3600000) % 24),
    minutes: Math.floor((difference / 60000) % 60),
    seconds: Math.floor((difference / 1000) % 60),
  };
}

export default function CountdownClient({ slug }: { slug: string }) {
  const [timer, setTimer] = useState<Timer | null>(null);
  const [parts, setParts] = useState<Parts>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    void apiRequest<Timer>(`/timers/${encodeURIComponent(slug)}`)
      .then((data) => {
        if (active) { setTimer(data); setParts(getParts(data.target_time)); }
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Countdown tidak ditemukan."));
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    if (!timer) return;
    const interval = window.setInterval(() => setParts(getParts(timer.target_time)), 1000);
    return () => window.clearInterval(interval);
  }, [timer]);

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await apiRequest(`/timers/${encodeURIComponent(slug)}/subscribe`, {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setMessage("Email berhasil didaftarkan ke daftar pengingat acara.");
      setEmail("");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Email belum berhasil disimpan.");
    }
  }

  if (error) return <main className="center-state"><WaktunyaMark className="state-mark" idPrefix="public-error" /><h1>Countdown tidak ditemukan</h1><p>{error}</p><Link className="button button-dark" href="/">Buat countdown sendiri</Link></main>;
  if (!timer) return <main className="center-state"><span className="loader" />Sedang memuat momen...</main>;
  const ended = parts.days + parts.hours + parts.minutes + parts.seconds === 0;
  const calendarStart = new Date(timer.target_time);
  const calendarEnd = new Date(calendarStart.getTime() + 60 * 60 * 1000);
  const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(timer.title)}&details=${encodeURIComponent(timer.description || "")}&dates=${calendarStart.toISOString().replaceAll(/[-:]/g, "").replace(".000", "")}/${calendarEnd.toISOString().replaceAll(/[-:]/g, "").replace(".000", "")}`;

  return (
    <main className={`public-page theme-${timer.theme}`}>
      <nav className="public-nav"><Link aria-label="waktunya, beranda" className="brand" href="/"><WaktunyaLogo idPrefix="public-nav" /></Link><div className="public-nav-actions"><ModeToggle /><button className="share-button" onClick={copyLink}>{copied ? "Tersalin ✓" : "Bagikan"}</button></div></nav>
      <section className="public-content">
        <div className="public-kicker"><span className="live-dot" /> {ended ? "MOMENNYA TIBA" : "SEBUAH MOMEN SEDANG MENDEKAT"}</div>
        <h1>{timer.title}</h1>
        {timer.description && <p className="public-description">{timer.description}</p>}
        <div className="target-date">◷ &nbsp;{formattedDate(timer.target_time)}</div>
        {ended ? (
          <div className="ended-state"><span>✦</span><h2>Waktunya tiba.</h2><p>Semoga momen ini jadi sesuatu yang istimewa.</p>{timer.is_pro && timer.action_url && <a className="button button-cream" href={timer.action_url} target="_blank" rel="noreferrer">{timer.action_label || "Buka tautan"}</a>}</div>
        ) : (
          <div className="countdown-grid">
            {([["days", "HARI"], ["hours", "JAM"], ["minutes", "MENIT"], ["seconds", "DETIK"]] as const).map(([key, label]) => (
              <div className="countdown-unit" key={key}><strong>{String(parts[key]).padStart(2, "0")}</strong><span>{label}</span></div>
            ))}
          </div>
        )}
        {timer.is_pro && <form className="reminder-form" onSubmit={subscribe}><label htmlFor="reminder">Ingatkan aku saat waktunya tiba</label><div><input id="reminder" type="email" placeholder="Alamat email kamu" required value={email} onChange={(e) => setEmail(e.target.value)} /><button className="button button-cream">Ingatkan aku</button></div>{message && <small>{message}</small>}</form>}
        <div className="public-actions"><a className="button button-outline" href={calendarUrl} target="_blank" rel="noreferrer">Tambahkan ke kalender</a><button className="button button-outline" onClick={copyLink}>{copied ? "Tautan tersalin" : "Salin tautan"}</button></div>
        {!timer.is_pro && <div className="watermark">PART OF <a href="https://bikinevents.com" target="_blank" rel="noreferrer">BIKINEVENTS.COM</a></div>}
      </section>
      <div className="public-bottom">Momen besar terasa lebih dekat saat dihitung bersama.</div>
      <span className="background-star star-a">✳</span><span className="background-star star-b">✳</span>
    </main>
  );
}
