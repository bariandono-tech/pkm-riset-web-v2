import Link from "next/link";
import type { Reference, Stage } from "@/lib/types";
import { formatDateShort, deadlineLabel, formatMonthYear } from "@/lib/format";

interface Period { start: string | null; end: string | null; }

interface HeroProps {
  ongoing: Stage;
  stagesTotal: number;
  stagesDone: number;
  latestReferences: Reference[];
  referencesTotal: number;
  referencesCompleted: number;
  period: Period;
}

function asideTag(ref: Reference): { className: string; label: string } {
  switch (ref.readStatus) {
    case "Completed":
      return { className: "aside-tag published", label: "read" };
    case "In Progress":
      return { className: "aside-tag published", label: "reading" };
    default:
      return { className: "aside-tag scheduled", label: "queued" };
  }
}

const typeLabel: Record<Reference["type"], string> = {
  Journal: "Journal",
  Book: "Book",
  "Web Clip": "Web Clip",
};

export default function Hero({
  ongoing,
  stagesTotal,
  stagesDone,
  latestReferences,
  referencesTotal,
  referencesCompleted,
  period,
}: HeroProps) {
  const pct = Math.round((stagesDone / stagesTotal) * 100);

  // Research period label: dynamic dari Start Date / End Date / Deadline stage.
  // Fallback: kosongkan elemen kalau tak ada tanggal satupun.
  const periodLabel =
    period.start && period.end
      ? `${formatMonthYear(period.start)} — ${formatMonthYear(period.end)}`
      : period.end
        ? `through ${formatMonthYear(period.end)}`
        : period.start
          ? `from ${formatMonthYear(period.start)}`
          : null;

  return (
    <section className="hero">
      <div className="hero-deco">
        Research period
        <br />
        {periodLabel ?? "—"}
      </div>
      <div className="wrap">
        <div className="hero-grid">
          <div className="hero-main">
            <div className="hero-eyebrow">
              <span className="hero-label">Current Stage</span>
              <span className="hero-marker">
                Stage {ongoing.sortOrder} of {stagesTotal} · {stagesDone} done
              </span>
            </div>
            <h1 className="hero-title">
              {ongoing.title}
              <br />
              <em>{ongoing.subtitle}</em>
            </h1>
            <p className="hero-deck">{ongoing.description}</p>
            <div className="hero-meta">
              <div className="meta-cell">
                <span className="meta-label">Framework</span>
                <span className="meta-value">PARA</span>
                <span className="meta-sub">synced live from Notion</span>
              </div>
              <div className="meta-cell">
                <span className="meta-label">Progress</span>
                <span className="meta-value">
                  {stagesDone} of {stagesTotal} stages
                </span>
                <span className="meta-sub">
                  {ongoing.deadline
                    ? `due ${formatDateShort(ongoing.deadline)} · ${deadlineLabel(ongoing.deadline)}`
                    : `≈ ${pct}% of the journey`}
                </span>
              </div>
              <div className="meta-cell">
                <span className="meta-label">References</span>
                <span className="meta-value">{referencesTotal} sources</span>
                <span className="meta-sub">{referencesCompleted} fully read</span>
              </div>
            </div>
            <div className="hero-actions">
              <a href="#chapter" className="btn-primary">
                Continue reading · Stage {ongoing.sortOrder}
                <span className="arrow">→</span>
              </a>
              <a href="#series" className="btn-ghost">
                View research map
              </a>
            </div>
          </div>
          <aside className="hero-aside">
            <div className="aside-head">
              <span>Latest</span>
              <em>last five references</em>
            </div>
            <ul className="aside-list">
              {latestReferences.map((ref) => {
                const tag = asideTag(ref);
                return (
                  <li key={ref.id}>
                    <Link href={`/reference/${ref.id}`} style={{ display: "contents" }}>
                      <span className="aside-date">{formatDateShort(ref.addedDate)}</span>
                      <span className="aside-title">
                        {ref.title} <em>({typeLabel[ref.type]})</em>
                      </span>
                      <span className={tag.className}>{tag.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="aside-foot">
              <Link href="/#library">Full library →</Link>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
