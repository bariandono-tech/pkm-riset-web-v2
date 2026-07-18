import type { Widget } from "@/lib/types";

// Activity — heatmap kontribusi ala GitHub contribution graph: 52 minggu
// terakhir dengan sel kecil rapat (CSS: lebar sel = 1fr, di-cap 13px), strip
// statistik ringkas di atas + caption & legend di bawah. Data heatmap dilempar
// dari page.tsx (sama dengan DeckCalendar) supaya tidak perlu fetch ulang.

// Grid: kolom = minggu, baris = hari (grid-auto-flow: column di CSS).
// Data diasumsikan harian berurutan (idx terakhir = hari ini); diambil
// WEEKS×DAYS hari terakhir. Empty cell jika tidak ada count. Di layar sempit
// CSS menyembunyikan kolom terlama (39 lalu 26 minggu) — lihat globals.css.

interface HeatmapDay {
  date: string;
  count: number;
}

interface DeckActivityProps {
  widget: Widget;
  heatmap: HeatmapDay[];
}

const WEEKS = 52;
const DAYS = 7;

const DEFAULT_CAPTION = "One cell per day — deeper ink, busier day in Notion.";

/** Runtun hari aktif beruntun: terpanjang + yang masih berjalan. */
function streaks(days: HeatmapDay[]): { current: number; longest: number } {
  let longest = 0;
  let run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    if (run > longest) longest = run;
  }
  // Runtun berjalan dihitung mundur dari hari ini. Hari ini yang masih 0
  // belum memutus runtun (harinya belum selesai) — mulai dari kemarin.
  let current = 0;
  const start = days.length - (days[days.length - 1]?.count ? 1 : 2);
  for (let i = start; i >= 0 && days[i]?.count > 0; i--) current++;
  return { current, longest };
}

export default function DeckActivity({ widget, heatmap }: DeckActivityProps) {
  const recent = heatmap.slice(-WEEKS * DAYS);
  const cells: (number | null)[] = [];
  const startIdx = Math.max(0, heatmap.length - WEEKS * DAYS);

  for (let w = 0; w < WEEKS; w++) {
    for (let d = 0; d < DAYS; d++) {
      const idx = startIdx + w * DAYS + d;
      if (idx < heatmap.length && heatmap[idx].count > 0) {
        cells.push(heatmap[idx].count);
      } else {
        cells.push(null);
      }
    }
  }

  const events = recent.reduce((sum, d) => sum + d.count, 0);
  const activeDays = recent.filter((d) => d.count > 0).length;
  const { current, longest } = streaks(recent);

  const stats = [
    { key: "Events", value: events },
    { key: "Active days", value: activeDays },
    { key: "Streak", value: `${current}d` },
    { key: "Longest", value: `${longest}d` },
  ];

  // Keterangan singkat di bawah grid — bisa dioverride dari config Notion
  // (key `caption`); string kosong menyembunyikan.
  const caption = widget.config.caption ?? DEFAULT_CAPTION;

  return (
    <div className="deck-card deck-activity">
      <ul className="deck-activity-stats">
        {stats.map((s) => (
          <li key={s.key}>
            <span className="deck-activity-stat-k">{s.key}</span>
            <span className="deck-activity-stat-v">{s.value}</span>
          </li>
        ))}
      </ul>
      <div className="deck-activity-cells">
        {cells.map((count, i) => (
          <div
            key={i}
            className={`deck-activity-cell${count ? ` heat-${Math.min(count, 4)}` : ""}`}
            title={count ? `${count} contribution${count > 1 ? "s" : ""}` : "No contributions"}
          />
        ))}
      </div>
      <div className="deck-activity-foot">
        {caption && <p className="deck-activity-caption">{caption}</p>}
        <div className="deck-activity-legend" aria-hidden="true">
          <span>Less</span>
          <i className="deck-activity-cell" />
          <i className="deck-activity-cell heat-1" />
          <i className="deck-activity-cell heat-2" />
          <i className="deck-activity-cell heat-3" />
          <i className="deck-activity-cell heat-4" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
