import type { Widget } from "@/lib/types";

// Chart — doughnut "Momentum": komposisi Tasks per Status (Done/Doing/To Do)
// dari data beranda yang sudah ada (tanpa fetch tambahan). Server-render murni
// (SVG deterministik, hydration-safe). Track penuh = To Do (var(--bg-3));
// arc Done (--accent) & Doing (--ink) digambar di atasnya. Fail-soft: 0 task
// → dial kosong dengan caption "no tasks". Config: label=... (judul card).

export interface TaskCounts {
  done: number;
  doing: number;
  todo: number;
}

const R = 40;
const C = 2 * Math.PI * R;

export default function DeckChart({
  widget,
  counts,
}: {
  widget: Widget;
  counts: TaskCounts;
}) {
  const total = counts.done + counts.doing + counts.todo;
  const pct = total ? Math.round((counts.done / total) * 100) : 0;

  const segments = [
    { key: "done", label: "Done", value: counts.done, color: "var(--accent)" },
    { key: "doing", label: "Doing", value: counts.doing, color: "var(--ink)" },
    { key: "todo", label: "To Do", value: counts.todo, color: "var(--bg-3)" },
  ];

  // Arc hanya untuk Done & Doing — To Do adalah sisa track di bawahnya.
  let offset = 0;
  const arcs = segments.slice(0, 2).map((s) => {
    const len = total ? (s.value / total) * C : 0;
    const arc = { ...s, len, offset };
    offset += len;
    return arc;
  });

  return (
    <div className="deck-card deck-chart">
      <div className="deck-card-head">{widget.config.label || widget.name || "Momentum"}</div>
      <div className="deck-chart-body">
        <svg
          className="deck-chart-svg"
          viewBox="0 0 100 100"
          role="img"
          aria-label={total ? `${pct}% of ${total} tasks done` : "No tasks yet"}
        >
          <circle cx="50" cy="50" r={R} fill="none" stroke="var(--bg-3)" strokeWidth="9" />
          {arcs
            .filter((a) => a.len > 0)
            .map((a) => (
              <circle
                key={a.key}
                cx="50"
                cy="50"
                r={R}
                fill="none"
                stroke={a.color}
                strokeWidth="9"
                strokeDasharray={`${a.len} ${C - a.len}`}
                strokeDashoffset={-a.offset}
                transform="rotate(-90 50 50)"
              />
            ))}
          <text x="50" y="51" className="deck-chart-num" textAnchor="middle">
            {total ? `${pct}%` : "—"}
          </text>
          <text x="50" y="63" className="deck-chart-sub" textAnchor="middle">
            {total ? "done" : "no tasks"}
          </text>
        </svg>
        <ul className="deck-chart-legend">
          {segments.map((s) => (
            <li key={s.key}>
              <span className="deck-chart-swatch" style={{ background: s.color }} />
              <span className="deck-chart-key">{s.label}</span>
              <span className="deck-chart-count">{s.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
