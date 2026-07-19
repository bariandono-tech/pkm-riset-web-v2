"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

export interface PaletteItem {
  kind: "reference" | "project" | "area" | "task" | "page";
  id: string;
  title: string;
  sub?: string;
  href: string;
}

// Baris quick capture (N2): bukan navigasi — Enter membuat Note/Task baru
// di Notion lewat server action, dengan judul dari teks query palette.
interface CaptureItem {
  kind: "capture";
  target: "note" | "task";
  id: string;
  title: string;
  sub: string;
  captureTitle: string; // judul bersih (tanpa token due/#proyek)
  due?: string; // ISO yyyy-mm-dd
  projectId?: string;
}

/* ===== Parsing ringan quick capture task (V2-3) =====
   Token tanggal di UJUNG teks ("hari ini"/"today", "besok"/"tomorrow",
   "lusa"/"day after tomorrow", nama hari → kejadian berikutnya) dan token
   proyek "#teks" di mana pun (dicocokkan substring ke judul proyek). Token
   dilepas dari judul; hasil tampil di sub-label sebelum Enter, jadi
   salah-parse terlihat sebelum dibuat.

   Dwibahasa (V3): seluruh UI & konten produk berbahasa Inggris, jadi dulu
   fitur ini praktis mati bagi penggunanya sendiri — yang mengetik "friday"
   tidak dapat tanggal, tokennya malah ikut jadi judul. Kata Indonesia
   dipertahankan; keduanya hidup berdampingan. */

const DAY_WORDS: Record<string, number> = {
  minggu: 0, ahad: 0, senin: 1, selasa: 2, rabu: 3,
  kamis: 4, jumat: 5, "jum'at": 5, sabtu: 6,
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3,
  thursday: 4, friday: 5, saturday: 6,
};

function toIsoLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Tanggal relatif terhadap hari ini (tengah malam lokal). */
function dayFromToday(plus: number): Date {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth(), t.getDate() + plus);
}

function parseDueWord(word: string): Date | null {
  const w = word.toLowerCase();
  if (w === "today") return dayFromToday(0);
  if (w === "besok" || w === "tomorrow") return dayFromToday(1);
  if (w === "lusa") return dayFromToday(2);
  if (w in DAY_WORDS) {
    const diff = (DAY_WORDS[w] - new Date().getDay() + 7) % 7 || 7; // hari sama → pekan depan
    return dayFromToday(diff);
  }
  return null;
}

function parseCapture(raw: string, projects: PaletteItem[]) {
  let title = raw.trim();
  let due: string | undefined;
  let dueLabel: string | undefined;
  let projectId: string | undefined;
  let projectLabel: string | undefined;

  // Token proyek: "#teks" (kata terakhir yang cocok menang).
  const hashes = [...title.matchAll(/#(\S+)/g)];
  for (const h of hashes) {
    const needle = h[1].toLowerCase();
    const hit = projects.find((p) => p.title.toLowerCase().includes(needle));
    if (hit) {
      projectId = hit.id;
      projectLabel = hit.title.replace(/^\d+\.\s*/, "");
      title = title.replace(h[0], " ");
    }
  }
  title = title.replace(/\s+/g, " ").trim();

  // Token tanggal di ujung: "day after tomorrow" (3 kata), "hari ini" (2 kata),
  // atau 1 kata (besok/lusa/today/tomorrow/nama hari ID & EN). Tiap cabang
  // menyisakan minimal 1 kata judul.
  const words = title.split(" ");
  const tail = (n: number) => words.slice(-n).join(" ").toLowerCase();
  let dueDate: Date | null = null;
  let cut = 0;
  if (words.length > 3 && tail(3) === "day after tomorrow") {
    dueDate = dayFromToday(2);
    cut = 3;
  } else if (words.length > 2 && tail(2) === "hari ini") {
    dueDate = dayFromToday(0);
    cut = 2;
  } else if (words.length > 1) {
    dueDate = parseDueWord(words[words.length - 1]);
    if (dueDate) cut = 1;
  }
  if (dueDate && cut) {
    title = words.slice(0, -cut).join(" ");
    due = toIsoLocal(dueDate);
    dueLabel = dueDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  return { title, due, dueLabel, projectId, projectLabel };
}
// Hasil pencarian ISI konten (V2-4): judul tak cocok, tapi paragraf memuat
// query — sub berisi cuplikan konteks di sekitar kecocokan.
interface ContentItem {
  kind: "content";
  id: string;
  title: string;
  sub: string;
  href: string;
}
type ResultItem = PaletteItem | CaptureItem | ContentItem;

// Indeks konten dari GET /api/search-index, di-fetch sekali per sesi palette.
interface ContentIndexItem {
  id: string;
  title: string;
  href: string;
  text: string;
}

const KIND_LABEL: Record<PaletteItem["kind"] | "capture" | "content", string> = {
  reference: "Ref",
  // Istilah pengguna seragam "Stage" (audit G.1); kind internal tetap
  // "project" krn terikat CSS .cmdk-kind.project & pemetaan Notion Projects.
  project: "Stage",
  area: "Area",
  task: "Task",
  page: "Go",
  capture: "New",
  content: "¶",
};

const MIN_CONTENT_QUERY = 3;
const MAX_CONTENT_RESULTS = 5;

function makeSnippet(text: string, at: number, qLen: number): string {
  const from = Math.max(0, at - 32);
  const to = Math.min(text.length, at + qLen + 48);
  return `${from > 0 ? "…" : ""}${text.slice(from, to).trim()}${to < text.length ? "…" : ""}`;
}

// Aksi cepat statis — selalu tampil di atas hasil.
const QUICK: PaletteItem[] = [
  { kind: "page", id: "today", title: "Today", sub: "daily cockpit", href: "/today" },
  { kind: "page", id: "home", title: "Home", sub: "front page", href: "/" },
  { kind: "page", id: "tasks", title: "Work Board", sub: "all tasks", href: "/tasks" },
  { kind: "page", id: "areas", title: "Areas & Resources", sub: "PARA hubs", href: "/topic" },
  { kind: "page", id: "shelf", title: "The Shelf", sub: "notes as books", href: "/shelf" },
  { kind: "page", id: "edition", title: "The Sunday Edition", sub: "this week's newspaper", href: "/edition" },
];

const MAX_RESULTS = 12;

/**
 * Palet perintah global (⌘K / Ctrl-K): cari & lompat ke referensi, proyek,
 * area, dan tugas. Indeks ringan datang dari server (Masthead, ISR 60 dtk);
 * penyaringan sepenuhnya client-side.
 */
export default function CommandPalette({
  items,
  onCaptureAction,
  isOwner = false,
}: {
  items: PaletteItem[];
  // Server action quickCapture (dipass Masthead): buat Note/Task di Notion.
  onCaptureAction?: (
    target: "note" | "task",
    title: string,
    opts?: { due?: string; projectId?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  isOwner?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState(0);
  const [foot, setFoot] = useState<string | null>(null);
  const [contentIndex, setContentIndex] = useState<ContentIndexItem[] | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  /* Indeks isi konten: di-fetch sekali saat palette pertama dibuka (bukan
     dipass dari server — payload teks tak perlu menumpang di semua halaman).
     Gagal fetch → tetap null, dicoba lagi saat palette dibuka berikutnya. */
  useEffect(() => {
    if (!open || contentIndex !== null) return;
    let cancelled = false;
    fetch("/api/search-index")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => {
        if (!cancelled && Array.isArray(j.items)) setContentIndex(j.items);
      })
      .catch(() => {
        /* senyap — pencarian judul tetap jalan */
      });
    return () => {
      cancelled = true;
    };
  }, [open, contentIndex]);

  /* Hotkey global: ⌘K/Ctrl-K buka-tutup, Esc tutup. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* Saat terbuka: reset query, fokus input, kunci scroll latar. */
  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSel(0);
    setFoot(null);
    requestAnimationFrame(() => inputRef.current?.focus());
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const results = useMemo<ResultItem[]>(() => {
    const raw = query.trim();
    const q = raw.toLowerCase();
    const pool = [...QUICK, ...items];
    const filtered = q
      ? pool.filter((it) => `${it.title} ${it.sub ?? ""}`.toLowerCase().includes(q))
      : pool;
    // Quick capture selalu tersedia di bawah hasil selama ada teks query.
    // Baris task memakai hasil parsing V2-3 (due/#proyek); baris note apa adanya.
    let captures: CaptureItem[] = [];
    if (raw && onCaptureAction && isOwner) {
      const parsed = parseCapture(raw, items.filter((it) => it.kind === "project"));
      const taskSub = [
        "create in Notion",
        parsed.dueLabel && `due ${parsed.dueLabel}`,
        parsed.projectLabel && `→ ${parsed.projectLabel}`,
      ].filter(Boolean).join(" · ");
      captures = [
        { kind: "capture", target: "note", id: "new-note", title: `New note: “${raw}”`, sub: "create in Notion", captureTitle: raw },
        { kind: "capture", target: "task", id: "new-task", title: `New task: “${parsed.title || raw}”`, sub: taskSub, captureTitle: parsed.title || raw, due: parsed.due, projectId: parsed.projectId },
      ];
    }
    const titleResults = filtered.slice(0, MAX_RESULTS);

    // Pencarian isi konten: hanya query cukup panjang; lewati item yang
    // sudah muncul di hasil judul supaya tak dobel.
    let contentResults: ContentItem[] = [];
    if (q.length >= MIN_CONTENT_QUERY && contentIndex) {
      const seen = new Set(titleResults.map((it) => it.id));
      contentResults = contentIndex
        .filter((it) => !seen.has(it.id))
        .map((it) => ({ it, at: it.text.toLowerCase().indexOf(q) }))
        .filter(({ at }) => at >= 0)
        .slice(0, MAX_CONTENT_RESULTS)
        .map(({ it, at }) => ({
          kind: "content" as const,
          id: `content-${it.id}`,
          title: it.title,
          sub: makeSnippet(it.text, at, q.length),
          href: it.href,
        }));
    }

    return [...titleResults, ...contentResults, ...captures];
  }, [query, items, onCaptureAction, contentIndex]);

  const go = (item: ResultItem) => {
    if (item.kind === "capture") {
      if (!onCaptureAction) return;
      setFoot("Saving to Notion…");
      onCaptureAction(item.target, item.captureTitle, { due: item.due, projectId: item.projectId })
        .then((res) => {
          setFoot(
            res.ok
              ? `Saved to Notion: ${item.target === "note" ? "note" : "task"} “${item.captureTitle}”.`
              : res.error ?? "Failed to save to Notion. Try again."
          );
          if (res.ok) setQuery("");
        })
        .catch(() => setFoot("Failed to save to Notion. Try again."));
      return;
    }
    setOpen(false);
    router.push(item.href);
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel((s) => Math.min(s + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel((s) => Math.max(s - 1, 0));
    } else if (e.key === "Enter" && results[sel]) {
      e.preventDefault();
      go(results[sel]);
    }
  };

  return (
    <>
      <button
        type="button"
        className="nav-search-btn"
        aria-label="Search (Ctrl+K)"
        onClick={() => setOpen(true)}
      >
        Search <kbd>⌘K</kbd>
      </button>

      {/* Portal ke <body>: keluar dari stacking context masthead (sticky,
          z-index 100) supaya backdrop benar-benar menutupi seluruh halaman. */}
      {open && createPortal(
        <div className="cmdk-backdrop" onClick={() => setOpen(false)}>
          <div
            className="cmdk-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              ref={inputRef}
              className="cmdk-input"
              placeholder="Search references, stages, areas, tasks…"
              spellCheck={false}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSel(0);
                setFoot(null);
              }}
              onKeyDown={onInputKeyDown}
            />
            <ul className="cmdk-list">
              {results.length === 0 && <li className="cmdk-empty">No results.</li>}
              {results.map((it, i) => (
                <li key={`${it.kind}-${it.id}`}>
                  <button
                    type="button"
                    className={`cmdk-item${i === sel ? " selected" : ""}`}
                    onMouseEnter={() => setSel(i)}
                    onClick={() => go(it)}
                  >
                    <span className={`cmdk-kind ${it.kind}`}>{KIND_LABEL[it.kind]}</span>
                    <span className="cmdk-title">{it.title}</span>
                    {it.sub && <span className="cmdk-sub">{it.sub}</span>}
                  </button>
                </li>
              ))}
            </ul>
            <div className="cmdk-foot">{foot ?? "↑↓ navigate · Enter open · Esc close"}</div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
