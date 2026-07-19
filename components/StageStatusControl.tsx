"use client";

import { useRef, useState, useTransition } from "react";
import { setStageStatus } from "@/app/actions";
import type { StageStatus } from "@/lib/types";

const OPTIONS: { value: StageStatus; label: string }[] = [
  { value: "Planned", label: "planned" },
  { value: "Ongoing", label: "ongoing" },
  { value: "Done", label: "done" },
];

/**
 * Kontrol ubah status tahap (write-back ke Projects [PARA]).
 * Optimistik: tampilan berubah seketika; bila Notion menolak, dikembalikan
 * seperti semula + pesan error — jadi UI tak pernah bohong soal data asli.
 */
export default function StageStatusControl({
  stageId,
  status: initialStatus,
  isOwner = false,
}: {
  stageId: string;
  status: StageStatus;
  isOwner?: boolean;
}) {
  const [status, setStatus] = useState<StageStatus>(initialStatus);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();
  const errorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const change = (next: StageStatus) => {
    if (next === status || isSaving) return;
    const prev = status;

    setStatus(next); // optimistik
    if (errorTimer.current) clearTimeout(errorTimer.current);
    setError(null);

    startSaving(async () => {
      const result = await setStageStatus(stageId, next);
      if (result.ok) return;
      setStatus(prev); // rollback
      setError(result.error);
      errorTimer.current = setTimeout(() => setError(null), 5200);
    });
  };

  if (!isOwner) return null;

  return (
    <div className="toc-section stage-status">
      <div className="toc-label">
        Stage status {isSaving && <em>· saving…</em>}
      </div>
      <div className="stage-status-seg" role="group" aria-label="Change stage status">
        {OPTIONS.map((o) => {
          const active = status === o.value;
          const tone = o.value === "Done" ? "done" : o.value === "Ongoing" ? "ongoing" : "";
          return (
            <button
              key={o.value}
              type="button"
              className={`stage-status-opt ${active ? "active" : ""} ${tone}`}
              aria-pressed={active}
              disabled={isSaving}
              onClick={() => change(o.value)}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {error && <div className="stage-status-error">{error}</div>}
    </div>
  );
}
