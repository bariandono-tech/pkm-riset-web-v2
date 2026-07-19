"use client";

/**
 * Checklist ringkas di dossier halaman /stage/[id].
 * Write-back via setActionStatus (sudah ada di app/actions.ts).
 */
import { useState } from "react";
import Link from "next/link";
import { setActionStatus } from "@/app/actions";
import type { ResolvedAction } from "@/lib/data";
import { formatDateShort } from "@/lib/format";

interface Props {
  actions: ResolvedAction[];
  isOwner?: boolean;
}

export default function DossierTaskList({ actions, isOwner = false }: Props) {
  const [checked, setChecked] = useState<Record<string, boolean>>(
    () => Object.fromEntries(actions.map((a) => [a.action.id, a.action.status === "Done"]))
  );
  const [saving, setSaving] = useState<string | null>(null);

  const toggle = async (id: string, done: boolean, original: string) => {
    const next = done ? "To Do" : "Done";
    setChecked((c) => ({ ...c, [id]: !done }));
    setSaving(id);
    await setActionStatus(id, next);
    setSaving(null);
  };

  if (actions.length === 0) {
    return <p className="dossier-empty" style={{ marginTop: 8 }}>No tasks for this stage.</p>;
  }

  return (
    <ul className="dossier-task-list">
      {actions.map((ra) => {
        const { action, target } = ra;
        const done = checked[action.id];
        return (
          <li key={action.id} className={`dossier-task-item${done ? " done" : ""}`}>
            <button
              type="button"
              className="dossier-task-check"
              aria-label={done ? `Mark not done: ${action.title}` : `Mark done: ${action.title}`}
              aria-pressed={done}
              onClick={() => toggle(action.id, done, action.status)}
              disabled={saving === action.id || !isOwner}
            >
              <span className="dossier-task-box" aria-hidden="true" />
            </button>
            <div className="dossier-task-body">
              <span className="dossier-task-title">{action.title}</span>
              {action.due && (
                <span className="dossier-task-due">{formatDateShort(action.due)}</span>
              )}
              {target && (
                <span className="dossier-task-target">
                  <Link href={target.href}>{target.label}</Link>
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
