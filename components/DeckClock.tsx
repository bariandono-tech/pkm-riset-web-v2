"use client";

import { useEffect, useState } from "react";
import type { Widget } from "@/lib/types";

// Clock — analog minimal (F5, menggantikan digital satu-baris): SVG garis
// tipis, lingkaran --rule, jarum jam/menit --ink, jarum detik --accent.
// Digital kecil + nama hari di bawah dial (hormati config.format 12/24 &
// config.showDay — kontrak Notion tidak berubah). Hydration-safe: SSR render
// dial statis tanpa jarum (state null), jarum muncul setelah mount. Jarum
// loncat per detik (tanpa easing kontinu) — aman untuk reduced-motion.

const DAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

interface Tick {
  h: number; // 0–23
  m: number;
  s: number;
  hh: string;
  mm: string;
  meridiem: string | null;
  day: string;
}

function computeTick(is12: boolean): Tick {
  const now = new Date();
  const h = now.getHours();
  const meridiem = is12 ? (h >= 12 ? "PM" : "AM") : null;
  const hDisplay = is12 ? h % 12 || 12 : h;
  return {
    h,
    m: now.getMinutes(),
    s: now.getSeconds(),
    hh: String(hDisplay).padStart(2, "0"),
    mm: String(now.getMinutes()).padStart(2, "0"),
    meridiem,
    day: DAYS[now.getDay()],
  };
}

export default function DeckClock({ widget }: { widget: Widget }) {
  const is12 = widget.config.format === "12";
  const showDay = (widget.config.showDay ?? "false") === "true";
  const [tick, setTick] = useState<Tick | null>(null);

  useEffect(() => {
    setTick(computeTick(is12));
    const id = setInterval(() => setTick(computeTick(is12)), 1000);
    return () => clearInterval(id);
  }, [is12]);

  const hourDeg = tick ? (tick.h % 12) * 30 + tick.m * 0.5 : 0;
  const minDeg = tick ? tick.m * 6 + tick.s * 0.1 : 0;
  const secDeg = tick ? tick.s * 6 : 0;

  return (
    <div className="deck-card deck-clock">
      <div className="deck-card-head">{widget.config.label || "Local time"}</div>
      <div className="deck-clock-body">
        <svg
          className="deck-clock-svg"
          viewBox="0 0 100 100"
          role="img"
          aria-label={tick ? `${tick.hh}:${tick.mm}${tick.meridiem ? ` ${tick.meridiem}` : ""}` : "Clock"}
        >
          {/* Dial: dua lingkaran konsentris tipis + 12 penanda jam */}
          <circle cx="50" cy="50" r="48" fill="none" stroke="var(--rule)" strokeWidth="1" />
          <circle cx="50" cy="50" r="41" fill="none" stroke="var(--rule-soft)" strokeWidth="0.75" />
          {Array.from({ length: 12 }, (_, i) => (
            <line
              key={i}
              x1="50"
              y1="3.5"
              x2="50"
              y2="7.5"
              stroke="var(--ink-3)"
              strokeWidth={i % 3 === 0 ? 1.4 : 0.8}
              transform={`rotate(${i * 30} 50 50)`}
            />
          ))}
          {tick && (
            <>
              <line x1="50" y1="50" x2="50" y2="30" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${hourDeg} 50 50)`} />
              <line x1="50" y1="50" x2="50" y2="19" stroke="var(--ink)" strokeWidth="1.4" strokeLinecap="round" transform={`rotate(${minDeg} 50 50)`} />
              <line x1="50" y1="56" x2="50" y2="13" stroke="var(--accent)" strokeWidth="0.8" strokeLinecap="round" transform={`rotate(${secDeg} 50 50)`} />
              <circle cx="50" cy="50" r="2" fill="var(--accent)" />
            </>
          )}
        </svg>
        <div className="deck-clock-time">
          {tick ? `${tick.hh}:${tick.mm}` : "--:--"}
          {tick?.meridiem && <span className="deck-clock-mer">{tick.meridiem}</span>}
        </div>
        {showDay && tick && <div className="deck-clock-day">{tick.day}</div>}
      </div>
    </div>
  );
}
