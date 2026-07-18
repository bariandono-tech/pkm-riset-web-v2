import type { Widget } from "@/lib/types";

// Calendar — kalender kotak bulan berjalan. Titik --accent pada hari yang punya
// Task jatuh tempo (dueDates dilempar dari page.tsx — TIDAK fetch di komponen).
// Hari ini di-highlight. Zona waktu = server (konsisten dengan data date-only).

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DOW_MON = ["M", "T", "W", "T", "F", "S", "S"];
const DOW_SUN = ["S", "M", "T", "W", "T", "F", "S"];

export default function DeckCalendar({
  widget,
  dueDates,
}: {
  widget: Widget;
  dueDates: string[];
}) {
  const startMonday = (widget.config.startMonday ?? "true") !== "false";
  const showDots = (widget.config.showDots ?? "true") !== "false";

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0–11
  const today = now.getDate();

  const firstDow = new Date(year, month, 1).getDay(); // 0=Minggu
  const offset = startMonday ? (firstDow + 6) % 7 : firstDow;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Hari (angka) bulan ini yang punya tugas jatuh tempo.
  const dueSet = new Set(
    dueDates
      .map((d) => d.slice(0, 10))
      .filter((d) => {
        const [y, m] = d.split("-").map(Number);
        return y === year && m === month + 1;
      })
      .map((d) => Number(d.slice(8, 10)))
  );

  const cells: (number | null)[] = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const dow = startMonday ? DOW_MON : DOW_SUN;

  return (
    <div className="deck-card deck-calendar">
      <div className="deck-cal-head">
        {MONTHS[month]} {year}
      </div>
      <div className="deck-cal-grid">
        {dow.map((h, i) => (
          <span key={`h${i}`} className="deck-cal-dow" aria-hidden="true">
            {h}
          </span>
        ))}
        {cells.map((d, i) =>
          d === null ? (
            <span key={`b${i}`} className="deck-cal-cell empty" aria-hidden="true" />
          ) : (
            <span
              key={d}
              className={`deck-cal-cell${d === today ? " today" : ""}${
                showDots && dueSet.has(d) ? " due" : ""
              }`}
              aria-label={`${MONTHS[month]} ${d}, ${year}${
                dueSet.has(d) ? " — ada tugas jatuh tempo" : ""
              }`}
            >
              {d}
            </span>
          )
        )}
      </div>
    </div>
  );
}
