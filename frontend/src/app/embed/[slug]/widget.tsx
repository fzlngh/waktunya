"use client";

import { useEffect, useState } from "react";
import { Timer, apiRequest } from "@/lib/api";
import WaktunyaLogo from "../../WaktunyaLogo";

function remainingParts(target: string) {
  const difference = Math.max(0, new Date(target).getTime() - Date.now());
  return [
    Math.floor(difference / 86400000),
    Math.floor((difference / 3600000) % 24),
    Math.floor((difference / 60000) % 60),
    Math.floor((difference / 1000) % 60),
  ];
}

export function EmbedCountdown({ slug }: { slug: string }) {
  const [timer, setTimer] = useState<Timer | null>(null);
  const [parts, setParts] = useState<number[]>([0, 0, 0, 0]);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    void apiRequest<Timer>(`/timers/${encodeURIComponent(slug)}`)
      .then((data) => {
        if (active) {
          setTimer(data);
          setParts(remainingParts(data.target_time));
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!timer) return;
    const interval = window.setInterval(
      () => setParts(remainingParts(timer.target_time)),
      1000,
    );
    return () => window.clearInterval(interval);
  }, [timer]);

  if (error) {
    return (
      <main className="embed-page">
        <p>Countdown tidak ditemukan.</p>
        <a href="https://waktunya.bikinevents.com" target="_blank" rel="noreferrer">waktunya.bikinevents.com</a>
      </main>
    );
  }
  if (!timer) {
    return <main className="embed-page"><span className="embed-loading" />Memuat countdown...</main>;
  }

  const ended = parts.every((part) => part === 0);
  return (
    <main className={`embed-page theme-${timer.theme}`}>
      <a aria-label="waktunya, buka situs" className="brand embed-brand" href="https://waktunya.bikinevents.com" target="_blank" rel="noreferrer">
        <WaktunyaLogo idPrefix="embed-brand" />
      </a>
      <span className="embed-kicker">{ended ? "MOMENNYA TIBA" : "HITUNG MUNDUR"}</span>
      <h1>{timer.title}</h1>
      {timer.description && <p className="embed-description">{timer.description}</p>}
      {ended ? (
        <div className="embed-ended">
          <strong>Waktunya tiba.</strong>
          {timer.is_pro && timer.action_url && (
            <a href={timer.action_url} target="_blank" rel="noreferrer">
              {timer.action_label || "Buka tautan"}
            </a>
          )}
        </div>
      ) : (
        <div className="embed-clock">
          {parts.map((part, index) => (
            <div className="embed-unit" key={index}>
              <strong>{String(part).padStart(2, "0")}</strong>
              <span>{["HARI", "JAM", "MENIT", "DETIK"][index]}</span>
            </div>
          ))}
        </div>
      )}
      {!timer.is_pro && <span className="embed-credit">PART OF BIKINEVENTS.COM</span>}
    </main>
  );
}
