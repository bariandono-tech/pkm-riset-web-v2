import Link from "next/link";
import type { PulseData } from "@/lib/data";
import type { ResolvedAction } from "@/lib/data";
import { formatDateShort } from "@/lib/format";

// The Pulse — dasbor denyut riset di beranda. Server component murni:
// semua angka dihitung di lib/data.ts dari properti Notion yang sudah ada.

function DeadlineRow({ item, tone }: { item: ResolvedAction; tone: "overdue" | "soon" | "later" }) {
  const { action, target } = item;
  return (
    <li className={`pulse-deadline ${tone}`}>
      <span className="pulse-deadline-date">{formatDateShort(action.due!)}</span>
      <span className="pulse-deadline-title">
        {action.title}
        {target && (
          <Link href={target.href} className="pulse-deadline-target">
            {target.label}
          </Link>
        )}
      </span>
      <span className="pulse-deadline-status">{action.status}</span>
    </li>
  );
}

/** Skala intensitas heatmap: 0 kosong, 1, 2, ≥3. */
function heatLevel(count: number): number {
  return count === 0 ? 0 : Math.min(count, 3);
}

export default function ResearchPulse({ data }: { data: PulseData }) {
  const { overdue, dueSoon, dueLater, topics, heatmap, velocity } = data;

  // Panel ini tetap 12 minggu meski data heatmap kini 52 minggu (deck F5) —
  // ambil 84 hari terakhir + hitung ulang statistik dari irisan yang tampil.
  const pulseDays = heatmap.slice(-12 * 7);
  const totalEvents = pulseDays.reduce((sum, d) => sum + d.count, 0);
  const activeDays = pulseDays.filter((d) => d.count > 0).length;
  const deadlines = [
    ...overdue.map((a) => ({ a, tone: "overdue" as const })),
    ...dueSoon.map((a) => ({ a, tone: "soon" as const })),
    ...dueLater.map((a) => ({ a, tone: "later" as const })),
  ].slice(0, 6);

  return (
    <section className="pulse" id="pulse">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="section-eyebrow">I·b. The Pulse</div>
            <h2 className="section-title">
              The state of the desk, <em>measured — not remembered.</em>
            </h2>
            <p className="section-deck">
              Every number below is computed live from Notion: deadlines from the task
              board, progress from the reading log, activity from the page history.
            </p>
          </div>
        </div>

        <div className="pulse-grid">
          {/* — Radar tenggat — */}
          <div className="pulse-panel">
            <div className="pulse-panel-head">
              <span>Deadline radar</span>
              <em>
                {overdue.length > 0
                  ? `${overdue.length} overdue`
                  : dueSoon.length > 0
                    ? `${dueSoon.length} due this week`
                    : "all clear"}
              </em>
            </div>
            {deadlines.length === 0 ? (
              <p className="pulse-empty">
                No dated tasks on the board. Give a task a due date in Notion and it
                appears here within a minute.
              </p>
            ) : (
              <ul className="pulse-deadline-list">
                {deadlines.map(({ a, tone }) => (
                  <DeadlineRow key={a.action.id} item={a} tone={tone} />
                ))}
              </ul>
            )}
            <div className="pulse-panel-foot">
              <Link href="/tasks">Full work board →</Link>
            </div>
          </div>

          {/* — Progres per Area — */}
          <div className="pulse-panel">
            <div className="pulse-panel-head">
              <span>Progress by area</span>
              <em>reading · stages · tasks</em>
            </div>
            <ul className="pulse-topic-list">
              {topics.map((t) => (
                <li key={t.topic.id} className="pulse-topic">
                  <div className="pulse-topic-row">
                    <Link href={`/topic/${t.topic.id}`} className="pulse-topic-name">
                      {t.topic.name}
                    </Link>
                    <span className="pulse-topic-nums">
                      {t.refsDone}/{t.refsTotal} read · {t.stagesDone}/{t.stagesTotal} stages
                      {t.actionsTotal > 0 && ` · ${t.actionsDone}/${t.actionsTotal} tasks`}
                    </span>
                  </div>
                  <div
                    className="pulse-bar"
                    role="progressbar"
                    aria-valuenow={t.readPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Rata-rata progres baca ${t.topic.name}`}
                  >
                    <span className="pulse-bar-fill" style={{ width: `${t.readPct}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* — Heatmap aktivitas — */}
          <div className="pulse-panel pulse-panel-wide">
            <div className="pulse-panel-head">
              <span>Activity — last twelve weeks</span>
              <em>
                {totalEvents} events across {activeDays} active days
              </em>
            </div>
            <div className="pulse-heatmap" aria-hidden="true">
              {pulseDays.map((d) => (
                <span
                  key={d.date}
                  className={`pulse-cell heat-${heatLevel(d.count)}`}
                  title={`${d.date} · ${d.count} ${d.count === 1 ? "event" : "events"}`}
                />
              ))}
            </div>
            <p className="pulse-heatmap-note">
              One cell per day; ink deepens with each reference added or stage touched
              in Notion that day.
            </p>
            <div className="pulse-panel-foot">
              <Link href="/edition">Read this week&rsquo;s edition →</Link>
            </div>
          </div>

          {/* — Velocity & proyeksi — */}
          {velocity.tasksPerWeek !== null && velocity.tasksPerWeek > 0 && (
            <div className="pulse-panel pulse-panel-wide">
              <div className="pulse-panel-head">
                <span>Velocity &amp; projection</span>
                <em>based on {velocity.tasksDone} tasks done in {velocity.projectWeeks} weeks</em>
              </div>
              <div className="pulse-velocity-row">
                <div className="pulse-vel-cell">
                  <span className="pulse-vel-value">
                    ≈ {velocity.tasksPerWeek}
                  </span>
                  <span className="pulse-vel-label">tasks / week</span>
                </div>
                {velocity.weeksToFinish !== null && (
                  <div className="pulse-vel-cell">
                    <span className="pulse-vel-value">
                      ~{velocity.weeksToFinish}
                    </span>
                    <span className="pulse-vel-label">
                      weeks to finish remaining stages
                    </span>
                  </div>
                )}
              </div>
              <p className="pulse-velocity-note">
                Estimated from total Done tasks ÷ project age. Null without sufficient data.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
