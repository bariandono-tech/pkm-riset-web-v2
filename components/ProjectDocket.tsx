import Link from "next/link";
import type { ProjectDossier, PulseVelocity } from "@/lib/data";
import type { Stage } from "@/lib/types";
import { formatDateShort, toRoman, daysUntil, deadlineLabel } from "@/lib/format";
import StageStatusControl from "./StageStatusControl";

// The Docket — Proyek sebagai warga kelas satu di beranda (P1). Server
// component murni: semua angka dari lib/data.ts (getProjectDossiers), tanpa
// fetch Notion baru. Interaksi status memakai StageStatusControl yang sudah ada.

const STATUS_LABEL: Record<string, string> = {
  Planned: "planned",
  Ongoing: "ongoing",
  Done: "done",
};

/** Chip deadline + priority — hanya tampil bila propertinya terisi di Notion. */
function StageChips({ stage }: { stage: Stage }) {
  if (!stage.deadline && !stage.priority) return null;
  const urgent = stage.deadline ? daysUntil(stage.deadline) < 7 : false;
  return (
    <span className="docket-chips">
      {stage.priority && (
        <span className={`docket-chip prio ${stage.priority === "P1" ? "p1" : ""}`}>
          {stage.priority}
        </span>
      )}
      {stage.deadline && (
        <span
          className={`docket-chip deadline ${urgent ? "urgent" : ""}`}
          title={formatDateShort(stage.deadline)}
        >
          {deadlineLabel(stage.deadline)}
        </span>
      )}
    </span>
  );
}

/** Baris meta ringkas untuk kartu utama: "X/Y tasks · due … · N refs". */
function metaLine(d: ProjectDossier, velocity: PulseVelocity): string {
  const parts: string[] = [];
  if (d.tasksTotal > 0) parts.push(`${d.tasksDone}/${d.tasksTotal} tasks`);
  if (d.nextDue) parts.push(`next due ${formatDateShort(d.nextDue)}`);
  if (d.references.length > 0)
    parts.push(`${d.references.length} ${d.references.length === 1 ? "ref" : "refs"}`);
  // Velocity projection: tampilkan hanya bila ada data dan stage ini Ongoing
  if (
    velocity.tasksPerWeek !== null &&
    velocity.tasksPerWeek > 0 &&
    d.stage.status === "Ongoing"
  ) {
    parts.push(`≈ ${velocity.tasksPerWeek} tasks/wk`);
  }
  return parts.join(" · ") || "no tasks or references mapped yet";
}

function LedgerRow({ d, num }: { d: ProjectDossier; num: number }) {
  const status = d.stage.status;
  return (
    <li className="docket-ledger-row">
      <span className="docket-ledger-num">{toRoman(num)}</span>
      <span className={`docket-ledger-status ${status.toLowerCase()}`}>
        {STATUS_LABEL[status] ?? status}
      </span>
      <span className="docket-ledger-titlewrap">
        <Link href={`/stage/${d.stage.id}`} className="docket-ledger-title">
          {d.stage.title}
          {d.stage.subtitle && <em> — {d.stage.subtitle}</em>}
        </Link>
        <StageChips stage={d.stage} />
      </span>
      <span className="docket-ledger-tasks">
        {d.tasksTotal > 0 ? `${d.tasksDone}/${d.tasksTotal}` : "—"}
      </span>
      <span className="docket-ledger-due">
        {d.overdueCount > 0 ? (
          <em className="overdue">{d.overdueCount} overdue</em>
        ) : d.nextDue ? (
          formatDateShort(d.nextDue)
        ) : (
          "—"
        )}
      </span>
    </li>
  );
}

export default function ProjectDocket({
  dossiers,
  stagesTotal,
  velocity,
}: {
  dossiers: ProjectDossier[];
  stagesTotal: number;
  velocity: PulseVelocity;
}) {
  if (dossiers.length === 0) return null;

  // Kartu utama = proyek Ongoing pertama; fallback ke Planned pertama (tahap
  // berikutnya yang belum dikerjakan), lalu stage pertama secara urutan —
  // konsisten dengan logika current-stage di page.tsx.
  const main =
    dossiers.find((d) => d.stage.status === "Ongoing") ??
    dossiers.find((d) => d.stage.status === "Planned") ??
    dossiers[0];
  const rest = dossiers.filter((d) => d.stage.id !== main.stage.id);
  const topRefs = main.references.slice(0, 3);

  return (
    <section className="docket" id="docket">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="section-eyebrow">II·b. The Docket</div>
            <h2 className="section-title">
              The stages, <em>not just the pages they became.</em>
            </h2>
            <p className="section-deck">
              A reference is a source; a stage is the work. This is the desk seen
              as a slate of open cases — what is moving, what it waits on, and what
              it will read.
            </p>
          </div>
        </div>

        <div className="docket-main">
          <div className="docket-main-left">
            <div className="docket-eyebrow">
              <span className="docket-marker">Lead stage</span>
              <span>
                Stage {main.stage.sortOrder} of {stagesTotal} · {STATUS_LABEL[main.stage.status]}
              </span>
              <StageChips stage={main.stage} />
            </div>
            <h3 className="docket-title">
              <Link href={`/stage/${main.stage.id}`}>{main.stage.title}</Link>
              {main.stage.subtitle && <em>{main.stage.subtitle}</em>}
            </h3>
            {main.stage.description && (
              <p className="docket-desc">{main.stage.description}</p>
            )}
            {main.stage.outcome && (
              <p className="docket-outcome">
                <span className="docket-outcome-label">Definition of done</span>
                {main.stage.outcome}
              </p>
            )}

            {main.tasksTotal > 0 && (
              <div
                className="docket-bar"
                role="progressbar"
                aria-valuenow={main.taskPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Progres task ${main.stage.title}`}
              >
                <span className="docket-bar-fill" style={{ width: `${main.taskPct}%` }} />
              </div>
            )}
            <p className="docket-meta">{metaLine(main, velocity)}</p>

            <StageStatusControl stageId={main.stage.id} status={main.stage.status} />
          </div>

          <div className="docket-main-right">
            <div className="docket-panel">
              <div className="docket-panel-head">Prerequisites</div>
              {main.prereqs.length === 0 ? (
                <p className="docket-panel-empty">
                  None — this is a starting stage.
                </p>
              ) : (
                <ul className="docket-prereq-list">
                  {main.prereqs.map((p) => (
                    <li key={p.stage.id} className={p.done ? "done" : ""}>
                      <span className="docket-check" aria-hidden="true">
                        {p.done ? "✓" : "○"}
                      </span>
                      <Link href={`/stage/${p.stage.id}`}>{p.stage.title}</Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="docket-panel">
              <div className="docket-panel-head">Reading for this stage</div>
              {topRefs.length === 0 ? (
                <p className="docket-panel-empty">
                  No references mapped to this stage&rsquo;s area yet.
                </p>
              ) : (
                <ul className="docket-ref-list">
                  {topRefs.map((r) => (
                    <li key={r.id}>
                      <Link href={`/reference/${r.id}`}>{r.title}</Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {rest.length > 0 && (
          <ul className="docket-ledger">
            {rest.map((d) => (
              <LedgerRow key={d.stage.id} d={d} num={d.stage.sortOrder} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
