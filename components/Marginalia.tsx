"use client";

import { useState } from "react";
import type { Reflection } from "@/lib/types";
import { formatDateShort } from "@/lib/format";

/** ISO dari Notion → "Jun 28"; label non-ISO ("just now") lolos apa adanya. */
function noteDate(createdAt: string): string {
  return /^\d{4}-\d{2}-\d{2}/.test(createdAt) ? formatDateShort(createdAt) : createdAt;
}

interface MarginaliaProps {
  contextLabel: string; // mis. "Metodologi"
  reflections: Reflection[];
  // Aksi opsional: simpan catatan sebagai komentar asli di halaman Notion
  // (server action addPageComment yang sudah di-bind pageId oleh halaman).
  // Tanpa prop ini, catatan hanya hidup di sesi browser seperti semula.
  onSaveAction?: (text: string) => Promise<{ ok: boolean; error?: string }>;
  isOwner?: boolean;
}

interface LocalNote extends Reflection {
  isNew?: boolean;
}

export default function Marginalia({ contextLabel, reflections, onSaveAction, isOwner = false }: MarginaliaProps) {
  const [notes, setNotes] = useState<LocalNote[]>(reflections);
  const [draft, setDraft] = useState("");
  const [placeholder, setPlaceholder] = useState(
    `Add a note, correction, or question about ${contextLabel}. Markdown supported.`
  );

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    const note: LocalNote = {
      id: `local-${Date.now()}`,
      author: "Researcher",
      initials: "R",
      badge: "researcher",
      targetType: "stage",
      targetId: "",
      content: text,
      createdAt: "just now",
      starred: false,
      isNew: true,
    };
    setNotes((n) => [note, ...n]);
    setDraft("");
    if (!onSaveAction) {
      setPlaceholder("Saved in this session — Notion sync to follow.");
      return;
    }
    setPlaceholder("Saving to Notion…");
    onSaveAction(text)
      .then((res) => {
        setPlaceholder(
          res.ok
            ? "Saved as a comment on the Notion page."
            : res.error ?? "Failed to save to Notion. Try again."
        );
      })
      .catch(() => {
        setPlaceholder("Failed to save to Notion. Try again.");
      });
  };

  const toggleStar = (id: string) => {
    setNotes((n) => n.map((r) => (r.id === id ? { ...r, starred: !r.starred } : r)));
  };

  return (
    <section className="discussion" id="discussion">
      <div className="wrap">
        <div className="section-head" style={{ paddingTop: 0 }}>
          <div>
            <div className="section-eyebrow">V. Notes &amp; Reflections</div>
            <h2 className="section-title">
              Notes on {contextLabel} · <em>{notes.length} so far.</em>
            </h2>
          </div>
        </div>

        <div className="discussion-grid">
          <aside className="discussion-side">
            <h3>Ground rules</h3>
            <p>
              Notes here are written for one reader: yourself six months from now,
              drafting a chapter and forgetting why a decision was made.
            </p>
            <ul className="rules">
              <li>Name the section you are commenting on.</li>
              <li>One note, one idea.</li>
              <li>Star ★ what deserves a place in the chapter.</li>
            </ul>
          </aside>

          <div className="discussion-main">
            {isOwner && (
              <div className="comment-compose">
                <div className="compose-avatar">BR</div>
                <div className="compose-body">
                  <textarea
                    className="compose-input"
                    placeholder={placeholder}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <div className="compose-foot">
                    <span>Cite a section number where possible.</span>
                    <button className="compose-submit" onClick={submit}>
                      save note
                    </button>
                  </div>
                </div>
              </div>
            )}

            {notes.length === 0 && (
              <p className="comment-empty">
                No notes on {contextLabel} yet — write the first one above.
              </p>
            )}
            <ul className="comment-list">
              {notes.map((r) => (
                <li key={r.id} className="comment">
                  <div className="comment-avatar">{r.initials}</div>
                  <div className="comment-body">
                    <div className="comment-head">
                      <span className="comment-author">{r.author}</span>
                      {r.badge && <span className="comment-badge">{r.badge}</span>}
                      <span className="comment-meta">{noteDate(r.createdAt)}</span>
                    </div>
                    <p className="comment-text">{r.content}</p>
                    <div className="comment-actions">
                      <button
                        className={`star-btn${r.starred ? " starred" : ""}`}
                        onClick={() => toggleStar(r.id)}
                        aria-label={r.starred ? "Remove star" : "Add star"}
                      >
                        {r.starred ? "★ starred" : "☆ star"}
                      </button>
                      {r.citeLabel && <a href="#chapter">{r.citeLabel}</a>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
