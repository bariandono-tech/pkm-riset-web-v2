"use client";

import { useEffect, useState } from "react";
import type { Widget } from "@/lib/types";

// Weather — cuaca sekarang + prakiraan harian (F5d: Notion-driven), memanjang
// di bawah Activity di kolom tengah deck. Sumber: Open-Meteo (gratis, tanpa
// API key). Card hanya dirender bila ada row `Weather` yang Enabled di DB
// `Widgets [NaNOS]`; lokasi & perilaku dari properti Config (key=value):
//   lat / lon  — koordinat (default Pontianak -0.03 / 109.34)
//   place      — label kota (default "Pontianak")
//   days       — jumlah hari prakiraan 1–7 (default 5)
//   refresh    — auto-refresh dalam menit, minimal 5 (default 30)
// Fail-soft: fetch pertama gagal → card hilang senyap; refresh berikutnya
// gagal → data lama dipertahankan. Hydration-safe: SSR render placeholder.

const DEFAULT_LAT = -0.03; // Pontianak
const DEFAULT_LON = 109.34;
const DEFAULT_PLACE = "Pontianak";
const DEFAULT_DAYS = 5;
const DEFAULT_REFRESH_MIN = 30;
const MIN_REFRESH_MIN = 5;

function num(raw: string | undefined, fallback: number): number {
  const n = parseFloat(raw ?? "");
  return Number.isFinite(n) ? n : fallback;
}

// Kode cuaca WMO (dipakai Open-Meteo) → glyph + label ringkas
function describe(code: number): { glyph: string; label: string } {
  if (code === 0) return { glyph: "☀️", label: "clear sky" };
  if (code <= 2) return { glyph: "⛅", label: "partly cloudy" };
  if (code === 3) return { glyph: "☁️", label: "overcast" };
  if (code === 45 || code === 48) return { glyph: "🌫️", label: "fog" };
  if (code <= 57) return { glyph: "🌦️", label: "drizzle" };
  if (code <= 67) return { glyph: "🌧️", label: "rain" };
  if (code <= 77) return { glyph: "🌨️", label: "snow" };
  if (code <= 82) return { glyph: "🌧️", label: "rain showers" };
  if (code >= 95) return { glyph: "⛈️", label: "thunderstorm" };
  return { glyph: "☁️", label: "cloudy" };
}

interface ForecastDay {
  date: string;
  code: number;
  max: number;
  min: number;
}

interface WeatherData {
  temp: number;
  code: number;
  days: ForecastDay[];
}

export default function DeckWeather({ widget }: { widget: Widget }) {
  const cfg = widget.config;
  const lat = num(cfg.lat, DEFAULT_LAT);
  const lon = num(cfg.lon, DEFAULT_LON);
  const place = cfg.place || DEFAULT_PLACE;
  const forecastDays = Math.min(7, Math.max(1, Math.round(num(cfg.days, DEFAULT_DAYS))));
  const refreshMin = Math.max(MIN_REFRESH_MIN, num(cfg.refresh, DEFAULT_REFRESH_MIN));

  const apiUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&timezone=auto&forecast_days=${forecastDays}`;

  const [data, setData] = useState<WeatherData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let ctrl: AbortController | null = null;

    const load = () => {
      ctrl?.abort();
      ctrl = new AbortController();
      fetch(apiUrl, { signal: ctrl.signal })
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        })
        .then((j) => {
          const days: ForecastDay[] = (j.daily?.time ?? []).map((date: string, i: number) => ({
            date,
            code: j.daily.weather_code?.[i] ?? 3,
            max: Math.round(j.daily.temperature_2m_max?.[i] ?? 0),
            min: Math.round(j.daily.temperature_2m_min?.[i] ?? 0),
          }));
          setData({
            temp: Math.round(j.current?.temperature_2m ?? 0),
            code: j.current?.weather_code ?? 3,
            days,
          });
          setFailed(false);
        })
        .catch((e) => {
          // Refresh gagal saat sudah punya data → pertahankan data lama;
          // hanya kegagalan sebelum data pertama yang menyembunyikan card.
          if (e.name !== "AbortError") setFailed(true);
        });
    };

    load();
    const id = setInterval(load, refreshMin * 60 * 1000);
    return () => {
      clearInterval(id);
      ctrl?.abort();
    };
  }, [apiUrl, refreshMin]);

  if (failed && !data) return null; // fail-soft: tanpa cuaca, deck tetap utuh

  const now = data ? describe(data.code) : null;

  return (
    <div className="deck-card deck-weather">
      <div className="deck-weather-now">
        <div className="deck-weather-place">
          {place}
          <span>weather</span>
        </div>
        <span className="deck-weather-glyph" aria-hidden="true">
          {now ? now.glyph : "…"}
        </span>
        <div className="deck-weather-temp">
          {data ? `${data.temp}°C` : "—"}
          <span>{now ? now.label : ""}</span>
        </div>
      </div>
      {data && data.days.length > 0 && (
        <div
          className="deck-weather-days"
          style={{ gridTemplateColumns: `repeat(${data.days.length}, 1fr)` }}
        >
          {data.days.map((d) => {
            const w = describe(d.code);
            return (
              <div key={d.date} className="deck-weather-day" title={w.label}>
                <span className="deck-weather-day-name">
                  {new Date(`${d.date}T00:00:00`).toLocaleDateString("en-US", { weekday: "short" })}
                </span>
                <span className="deck-weather-day-glyph" aria-hidden="true">{w.glyph}</span>
                <span className="deck-weather-day-max">{d.max}°</span>
                <span className="deck-weather-day-min">{d.min}°</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
