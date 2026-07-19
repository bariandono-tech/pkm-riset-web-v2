"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { setActionStatus } from "@/app/actions";
import type { ResolvedAction } from "@/lib/data";
import type { ActionStatus } from "@/lib/types";
import { formatDateLong, formatDateShort } from "@/lib/format";

type Urgency = "late" | "today" | "soon" | "later" | "none";
type UrgencyFilter = "all" | "late" | "soon";

const STATUS_ORDER: ActionStatus[] = ["To Do", "Doing", "Done"];

const STATUS_LABEL: Record<ActionStatus, string> = {
  "To Do": "To Do",
  Doing: "In Progress",
  Done: "Done",
};

const EMPTY_MESSAGE: Record<ActionStatus, string> = {
  "To Do": "Queue is empty — board is clear.",
  Doing: "Nothing in progress. Start one from the queue.",
  Done: "Nothing done yet — everything is still in progress.",
};

/** Selisih hari (due − hari ini), keduanya tanggal-saja; toleran ISO penuh. */
function dayDiff(dueIso: string, todayIso: string): number | null {
  const [dy, dm, dd] = dueIso.slice(0, 10).split("-").map(Number);
  const [ty, tm, td] = todayIso.slice(0, 10).split("-").map(Number);
  if (![dy, dm, dd, ty, tm, td].every(Number.isFinite)) return null;
  return Math.round((Date.UTC(dy, dm - 1, dd) - Date.UTC(ty, tm - 1, td)) / 86_400_000);
}

/** Tenggat ≤ 3 hari ke depan dianggap "segera". */
function urgencyOf(diff: number | null): Urgency {
  if (diff === null) return "none";
  if (diff < 0) return "late";
  if (diff === 0) return "today";
  if (diff <= 3) return "soon";
  return "later";
}

function relativeLabel(diff: number | null): string {
  if (diff === null) return "no due date";
  if (diff < 0) return `${-diff} days overdue`;
  if (diff === 0) return "due today";
  if (diff === 1) return "due tomorrow";
  return `in ${diff} days`;
}

interface BoardItem {
  resolved: ResolvedAction;
  status: ActionStatus; // status efektif (setelah override lokal)
  diff: number | null;
  urgency: Urgency;
}

interface WorkBoardProps {
  items: ResolvedAction[];
  todayIso: string;
  isOwner?: boolean;
}

export default function WorkBoard({ items, todayIso, isOwner = false }: WorkBoardProps) {
  // Override status hanya di sisi tampilan — TIDAK ditulis balik ke Notion.
  const [overrides, setOverrides] = useState<Record<string, ActionStatus>>({});
  const [filter, setFilter] = useState<UrgencyFilter>("all");
  const [toast, setToast] = useState<string | null>(null);
  // Tugas yang baru saja ditandai Done lewat klik sesi ini — pemicu animasi pop
  // (bukan yang sudah Done sejak render awal). Tak bisa disimpulkan dari overrides:
  // untuk tugas yang server-nya sudah Done, override justru dihapus saat kembali Done.
  const [justCompletedId, setJustCompletedId] = useState<string | null>(null);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const errorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Menandai ada penulisan ke Notion yang sedang berjalan (untuk indikator "menyimpan…").
  const [isSaving, startSaving] = useTransition();

  const setStatus = (id: string, original: ActionStatus, next: ActionStatus) => {
    const title = items.find((it) => it.action.id === id)?.action.title ?? "Task";
    const prevOverride = overrides[id]; // undefined bila belum ada override lokal

    // Interaksi baru menghapus toast error lama supaya tak menempel.
    if (errorTimer.current) clearTimeout(errorTimer.current);
    setErrorToast(null);

    // 1) Optimistik — perbarui tampilan seketika, sebelum Notion menjawab.
    setOverrides((prev) => {
      const merged = { ...prev };
      if (next === original) delete merged[id];
      else merged[id] = next;
      return merged;
    });
    setJustCompletedId(next === "Done" ? id : (cur) => (cur === id ? null : cur));
    if (next === "Done") {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      setToast(title);
      toastTimer.current = setTimeout(() => setToast(null), 4200);
    }

    // 2) Tulis balik ke Notion. Bila gagal, kembalikan tampilan seperti semula
    //    dan tampilkan toast error — jadi UI tak pernah berbohong soal data asli.
    startSaving(async () => {
      const result = await setActionStatus(id, next);
      if (result.ok) return;

      setOverrides((prev) => {
        const merged = { ...prev };
        if (prevOverride === undefined) delete merged[id];
        else merged[id] = prevOverride;
        return merged;
      });
      if (next === "Done") {
        setToast(null); // batalkan toast sukses optimistik
        setJustCompletedId((cur) => (cur === id ? null : cur));
      }
      if (errorTimer.current) clearTimeout(errorTimer.current);
      setErrorToast(`${title} — ${result.error}`);
      errorTimer.current = setTimeout(() => setErrorToast(null), 5200);
    });
  };

  const board: BoardItem[] = useMemo(
    () =>
      items.map((resolved) => {
        const diff = resolved.action.due ? dayDiff(resolved.action.due, todayIso) : null;
        return {
          resolved,
          status: overrides[resolved.action.id] ?? resolved.action.status,
          diff,
          urgency: urgencyOf(diff),
        };
      }),
    [items, overrides, todayIso],
  );

  const open = board.filter((b) => b.status !== "Done");
  const lateCount = open.filter((b) => b.urgency === "late").length;
  const soonCount = open.filter((b) => b.urgency === "soon" || b.urgency === "today").length;
  const doneCount = board.filter((b) => b.status === "Done").length;

  // Kandidat fokus: tugas terbuka paling mendesak (terlambat dulu, lalu tenggat terdekat).
  const focus = useMemo(() => {
    const byUrgency = [...open].sort((a, b) => {
      const ad = a.diff ?? Number.POSITIVE_INFINITY;
      const bd = b.diff ?? Number.POSITIVE_INFINITY;
      return ad - bd;
    });
    return byUrgency[0] ?? null;
  }, [open]);

  const matchesFilter = (b: BoardItem): boolean => {
    if (filter === "all") return true;
    if (filter === "late") return b.urgency === "late";
    return b.urgency === "soon" || b.urgency === "today";
  };

  const columnItems = (status: ActionStatus): BoardItem[] =>
    board
      .filter((b) => b.status === status && matchesFilter(b))
      .sort((a, b) => {
        const ad = a.diff ?? Number.POSITIVE_INFINITY;
        const bd = b.diff ?? Number.POSITIVE_INFINITY;
        if (ad !== bd) return ad - bd;
        return a.resolved.action.title.localeCompare(b.resolved.action.title, "id");
      });

  const renderCard = (b: BoardItem) => {
    const { action } = b.resolved;
    const done = b.status === "Done";
    const cardUrgency = done ? "none" : b.urgency;
    return (
      <article
        key={action.id}
        className={`task-card ${cardUrgency === "late" ? "late" : ""} ${
          cardUrgency === "today" || cardUrgency === "soon" ? "soon" : ""
        } ${done ? "done-card" : ""}`}
      >
        <div className="task-top">
          {/* data-pop: animasi pop hanya untuk done hasil interaksi sesi ini — bukan yang sudah Done sejak render awal */}
          <button
            type="button"
            className={`task-check ${done ? "done" : ""}`}
            data-pop={done && justCompletedId === action.id ? "" : undefined}
            aria-label={done ? `Mark not done: ${action.title}` : `Mark done: ${action.title}`}
            aria-pressed={done}
            disabled={!isOwner}
            onClick={() =>
              setStatus(action.id, action.status, done ? (action.status === "Done" ? "To Do" : action.status) : "Done")
            }
          >
            <span className="task-check-box"></span>
          </button>
          <h4 className="task-title">{action.title}</h4>
        </div>

        <div className="task-body">
          {action.due && (
            <div className={`task-due ${done ? "" : b.urgency}`}>
              {formatDateShort(action.due)} · {done ? "done" : relativeLabel(b.diff)}
            </div>
          )}
          {!action.due && <div className="task-due none">no due date</div>}

          <div className="task-target">
            {b.resolved.target ? (
              <Link href={b.resolved.target.href}>{b.resolved.target.label} →</Link>
            ) : (
              <span className="task-target-none">
                {action.targetType === "stage" ? "no stage" : "no reference"}
              </span>
            )}
          </div>

          <div className="task-actions">
            {b.status === "To Do" && isOwner && (
              <button type="button" onClick={() => setStatus(action.id, action.status, "Doing")}>
                start
              </button>
            )}
            {b.status === "Doing" && isOwner && (
              <button type="button" onClick={() => setStatus(action.id, action.status, "To Do")}>
                back to queue
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <section className="board" id="board">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="section-eyebrow">Work Board</div>
            <h2 className="section-title">
              All research tasks, <em>one board.</em>
            </h2>
            <p className="section-deck">
              Tasks from every research stage — what to do today, what is waiting, and
              what is past due. Status changes on this board are{" "}
              <strong>saved straight to Notion</strong>
              {isSaving ? " · saving…" : "."}
            </p>
          </div>
        </div>

        <div className="hero-meta board-meta">
          <div className="meta-cell">
            <span className="meta-label">To Do</span>
            <span className="meta-value">{board.filter((b) => b.status === "To Do").length}</span>
            <span className="meta-sub">waiting their turn</span>
          </div>
          <div className="meta-cell">
            <span className="meta-label">In Progress</span>
            <span className="meta-value">{board.filter((b) => b.status === "Doing").length}</span>
            <span className="meta-sub">underway</span>
          </div>
          <div className="meta-cell">
            <span className="meta-label">Done</span>
            <span className="meta-value">{doneCount}</span>
            <span className="meta-sub">of {board.length} tasks</span>
          </div>
          <div className="meta-cell">
            <span className="meta-label">Overdue</span>
            <span className={`meta-value ${lateCount > 0 ? "alert" : ""}`}>{lateCount}</span>
            <span className="meta-sub">past due</span>
          </div>
        </div>

        {focus ? (
          <div className={`board-focus ${focus.urgency === "late" ? "late" : ""}`}>
            <div className="board-focus-eyebrow">
              {focus.urgency === "late" ? "Most urgent — past due" : "Today's focus"}
            </div>
            <h3 className="board-focus-title">{focus.resolved.action.title}</h3>
            <div className="board-focus-meta">
              {focus.resolved.action.due && (
                <span className={`board-focus-due ${focus.urgency}`}>
                  {formatDateLong(focus.resolved.action.due)} · {relativeLabel(focus.diff)}
                </span>
              )}
              {focus.resolved.target && (
                <Link href={focus.resolved.target.href}>{focus.resolved.target.label} →</Link>
              )}
            </div>
            <div className="task-actions board-focus-actions">
              {focus.status === "To Do" && (
                <button
                  type="button"
                  onClick={() => setStatus(focus.resolved.action.id, focus.resolved.action.status, "Doing")}
                >
                  start
                </button>
              )}
              <button
                type="button"
                onClick={() => setStatus(focus.resolved.action.id, focus.resolved.action.status, "Done")}
              >
                mark done
              </button>
            </div>
          </div>
        ) : (
          <div className="board-focus done">
            <div className="board-focus-eyebrow">Today's focus</div>
            <h3 className="board-focus-title">All tasks done.</h3>
            <div className="board-focus-meta">
              <span>Board is clear — add new tasks from Notion when needed.</span>
            </div>
          </div>
        )}

        <div className="filter-row board-filters">
          <button
            type="button"
            className={`filter ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            All <span>{board.length}</span>
          </button>
          <button
            type="button"
            className={`filter ${filter === "late" ? "active" : ""}`}
            onClick={() => setFilter("late")}
          >
            Overdue <span>{lateCount}</span>
          </button>
          <button
            type="button"
            className={`filter ${filter === "soon" ? "active" : ""}`}
            onClick={() => setFilter("soon")}
          >
            Soon <span>{soonCount}</span>
          </button>
        </div>

        <div className="board-grid">
          {STATUS_ORDER.map((status) => {
            const cards = columnItems(status);
            const totalInStatus = board.filter((b) => b.status === status).length;
            return (
              <div className="board-col" key={status}>
                <div className="board-col-head">
                  <span>{STATUS_LABEL[status]}</span>
                  <em>{totalInStatus} tasks</em>
                </div>
                {cards.length > 0 ? (
                  cards.map(renderCard)
                ) : (
                  <p className="board-empty">
                    {totalInStatus === 0
                      ? EMPTY_MESSAGE[status]
                      : "Nothing matches this filter."}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="lib-foot">
          <span>
            {board.length} tasks · {open.length} open · {lateCount} overdue
          </span>
          <span>Source: Tasks [PARA] · Notion</span>
        </div>
      </div>

      <div className={`celebration ${toast ? "show" : ""}`} role="status" aria-live="polite">
        <svg className="celebration-tick" viewBox="0 0 48 48" aria-hidden="true">
          <path d="M12 26 L20 34 L36 14" />
        </svg>
        <div className="celebration-text">
          <span className="celebration-title">{toast} — done.</span>
          <span className="celebration-sub">saved to Notion</span>
        </div>
        <button
          type="button"
          className="celebration-close"
          aria-label="Close"
          onClick={() => setToast(null)}
        >
          ×
        </button>
      </div>

      <div className={`celebration error ${errorToast ? "show" : ""}`} role="alert" aria-live="assertive">
        <svg className="celebration-tick" viewBox="0 0 48 48" aria-hidden="true">
          <path d="M24 14 L24 27 M24 34 L24 34.5" />
        </svg>
        <div className="celebration-text">
          <span className="celebration-title">Failed to save</span>
          <span className="celebration-sub">{errorToast}</span>
        </div>
        <button
          type="button"
          className="celebration-close"
          aria-label="Close"
          onClick={() => setErrorToast(null)}
        >
          ×
        </button>
      </div>
    </section>
  );
}
