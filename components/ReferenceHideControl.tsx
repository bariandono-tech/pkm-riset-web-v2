"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { MutationResult } from "@/app/actions";

/**
 * Tombol "Hide from site" di kaki halaman /reference/[id] — write-back yang
 * mencentang checkbox `Hidden` di Notion sehingga referensi hilang dari situs
 * (pasangan model opt-out di getNotionReferences). Konfirmasi dua langkah
 * supaya tak ke-hide karena salah klik; re-enable manual dari Notion dengan
 * menghapus centang `Hidden`. Setelah sukses, kembali ke Beranda.
 */
export default function ReferenceHideControl({
  onHideAction,
  isOwner = false,
}: {
  onHideAction: () => Promise<MutationResult>;
  isOwner?: boolean;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "confirm" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  if (!isOwner) return null;

  const hide = () => {
    if (isSaving) return;
    setError(null);
    startSaving(async () => {
      const result = await onHideAction();
      if (!result.ok) {
        setPhase("idle");
        setError(result.error);
        return;
      }
      setPhase("done");
      // Halaman ini sendiri sudah tersaring keluar — antar pulang ke Beranda.
      setTimeout(() => router.push("/"), 1600);
    });
  };

  if (phase === "done") {
    return (
      <div className="ref-hide">
        <span className="ref-hide-note">
          Hidden from site — re-enable by unchecking <strong>Hidden</strong> in Notion.
        </span>
      </div>
    );
  }

  return (
    <div className="ref-hide">
      {phase === "idle" ? (
        <button type="button" className="ref-hide-btn" onClick={() => setPhase("confirm")}>
          hide from site
        </button>
      ) : (
        <>
          <span className="ref-hide-note">Hide this reference from the site?</span>
          <button
            type="button"
            className="ref-hide-btn danger"
            disabled={isSaving}
            onClick={hide}
          >
            {isSaving ? "hiding…" : "yes, hide it"}
          </button>
          <button
            type="button"
            className="ref-hide-btn"
            disabled={isSaving}
            onClick={() => setPhase("idle")}
          >
            cancel
          </button>
        </>
      )}
      {error && <span className="ref-hide-error">{error}</span>}
    </div>
  );
}
