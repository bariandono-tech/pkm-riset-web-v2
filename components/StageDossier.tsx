/**
 * StageDossier — strip dossier di atas ChapterReader halaman /stage/[id].
 * Server component: data dari getProjectDossiers().
 * Checklist write-back via DossierTaskList (client component).
 */
import Link from "next/link";
import type { ProjectDossier, ResolvedAction } from "@/lib/data";
import { deadlineLabel } from "@/lib/format";
import DossierTaskList from "./DossierTaskList";

interface Props {
  dossier: ProjectDossier;
  /** Tasks milik stage ini, dari resolvedActions (parent passes ini). */
  stageActions: ResolvedAction[];
  /** Stages yang punya stage ini sebagai prasyarat. */
  unlocks: ProjectDossier[];
  isOwner?: boolean;
}

export default function StageDossier({ dossier, stageActions, unlocks, isOwner = false }: Props) {
  const { stage, tasksDone, tasksTotal, taskPct, references, prereqs, topicNames } = dossier;
  const hasOutcome = Boolean(stage.outcome);
  const hasDeadline = Boolean(stage.deadline);

  // Urgent: deadline < 7 hari
  const deadlineUrgent = hasDeadline && (() => {
    const d = new Date(stage.deadline!);
    const diff = Math.round((d.getTime() - Date.now()) / 86_400_000);
    return diff < 7;
  })();

  return (
    <div className="dossier-strip">
      <div className="wrap">
        <div className="dossier-strip-grid">
          {/* — Kolom 1: Task progress + checklist */}
          <div className="dossier-strip-col">
            <p className="dossier-col-head">Tasks</p>
            <div className="dossier-task-meta">
              <span className="dossier-task-fraction">
                <strong>{tasksDone}</strong>/{tasksTotal}
              </span>
              <span className="dossier-task-label">done</span>
              {hasDeadline && (
                <span className={`dossier-chip deadline${deadlineUrgent ? " urgent" : ""}`}>
                  {deadlineLabel(stage.deadline!)}
                </span>
              )}
              {stage.priority && (
                <span className={`dossier-chip pri ${stage.priority.toLowerCase()}`}>
                  {stage.priority}
                </span>
              )}
            </div>
            <div className="dossier-bar">
              <div
                className={`dossier-bar-fill ${taskPct >= 100 ? "done" : ""}`}
                style={{ width: `${taskPct}%` }}
              />
            </div>
            <DossierTaskList actions={stageActions} isOwner={isOwner} />
          </div>

          {/* — Kolom 2: Prerequisites & unlocks */}
          <div className="dossier-strip-col">
            <p className="dossier-col-head">Dependencies</p>
            {prereqs.length > 0 ? (
              <ul className="dossier-prereq-list">
                {prereqs.map(({ stage: prereq, done }) => (
                  <li key={prereq.id} className={done ? "dossier-prereq-done" : ""}>
                    <span className="dossier-check" aria-hidden="true">{done ? "✓" : "○"}</span>
                    <Link href={`/stage/${prereq.id}`}>{prereq.title}</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dossier-empty">No dependencies.</p>
            )}

            <p className="dossier-col-head" style={{ marginTop: 24 }}>Unlocks</p>
            {unlocks.length > 0 ? (
              <ul className="dossier-prereq-list">
                {unlocks.map((u) => (
                  <li key={u.stage.id}>
                    <span className="dossier-check" aria-hidden="true">○</span>
                    <Link href={`/stage/${u.stage.id}`}>{u.stage.title}</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dossier-empty">No stages depend on this one.</p>
            )}
          </div>

          {/* — Kolom 3: Area references */}
          <div className="dossier-strip-col">
            <p className="dossier-col-head">References</p>
            {topicNames.length > 0 && (
              <p className="dossier-topics">{topicNames.join(" · ")}</p>
            )}
            {references.length > 0 ? (
              <ul className="dossier-ref-list">
                {references.slice(0, 5).map((ref) => (
                  <li key={ref.id}>
                    <Link href={`/reference/${ref.id}`}>{ref.title}</Link>
                  </li>
                ))}
                {references.length > 5 && (
                  <li className="dossier-ref-more">
                    +{references.length - 5} more
                  </li>
                )}
              </ul>
            ) : (
              <p className="dossier-empty">No references in this area.</p>
            )}
          </div>
        </div>

        {/* Outcome — Definition of done */}
        {hasOutcome && (
          <div className="dossier-outcome">
            <span className="dossier-outcome-label">Definition of done</span>
            <p>{stage.outcome}</p>
          </div>
        )}
      </div>
    </div>
  );
}
