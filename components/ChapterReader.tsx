"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import CodeBlockEnhancer from "@/components/CodeBlockEnhancer";
import MermaidRenderer from "@/components/MermaidRenderer";
import type { HeadingItem } from "@/lib/markdown";
import type { Action } from "@/lib/types";

/* ============ Preferensi baca (reader prefs) ============ */
type ReaderSize = "s" | "m" | "l";
type ReaderWidth = "normal" | "wide";
interface ReaderPrefs {
  size: ReaderSize;
  width: ReaderWidth;
}

const READER_PREFS_KEY = "nanos-reader-prefs";
const DEFAULT_PREFS: ReaderPrefs = { size: "m", width: "normal" };

const SIZE_OPTIONS: { value: ReaderSize; className: string; label: string }[] = [
  { value: "s", className: "size-s", label: "Small text" },
  { value: "m", className: "size-m", label: "Medium text" },
  { value: "l", className: "size-l", label: "Large text" },
];

// Segmen eyebrow: string biasa, atau {label, href} untuk segmen yang bisa
// diklik (mis. nama Area induk → /topic/[id]; audit B.3 — navigasi ke atas).
export type EyebrowSegment = string | { label: string; href: string };

export interface ChapterReaderProps {
  eyebrow: EyebrowSegment[]; // segmen pertama diberi class .series-name
  title: string;
  titleEm?: string;
  bylineEm: string; // nama miring pada byline
  bylineRest: string; // sisa teks byline setelah nama
  html: string; // konten Markdown yang sudah dirender
  headings: HeadingItem[];
  checklist: Action[];
  celebrationTitle: string;
  celebrationSub: string;
  statusControl?: React.ReactNode; // slot opsional: kontrol ubah status tahap
  // Aksi opsional saat bacaan tuntas (auto 80% ATAU tombol). Dipakai halaman
  // referensi untuk menandai Read Status = Completed di Notion. Dipanggil sekali.
  onCompleteAction?: () => Promise<{ ok: boolean }>;
  onProgressAction?: (pct: number) => Promise<{ ok: boolean }>;
  initialProgress?: number;
  isOwner?: boolean;
}

/* ============ Chime — dua nada lembut, kuint murni ============ */
function playChime() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [
      { freq: 880, start: 0, dur: 0.5 },
      { freq: 1318, start: 0.08, dur: 0.6 },
    ];
    notes.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = n.freq;
      gain.gain.setValueAtTime(0, now + n.start);
      gain.gain.linearRampToValueAtTime(0.08, now + n.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.05);
    });
  } catch {
    /* senyap */
  }
}

/* ============ ChapterReader ============ */
export default function ChapterReader(props: ChapterReaderProps) {
  const {
    eyebrow,
    title,
    titleEm,
    bylineEm,
    bylineRest,
    html,
    headings,
    checklist,
    celebrationTitle,
    celebrationSub,
    statusControl,
    onCompleteAction,
    onProgressAction,
    initialProgress,
    isOwner = false,
  } = props;

  const pathname = usePathname();
  const [activeHeading, setActiveHeading] = useState(headings[0]?.id ?? "");
  const [prefs, setPrefs] = useState<ReaderPrefs>(DEFAULT_PREFS);
  // Posisi baca tersimpan (px) yang ditawarkan lewat chip "Resume reading".
  const [resumeY, setResumeY] = useState<number | null>(null);
  // Focus mode: sembunyikan semua chrome kecuali bacaan (sesi saja, tak disimpan).
  const [focusMode, setFocusMode] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(checklist.map((a) => [a.id, a.status === "Done"]))
  );
  const [celebrated, setCelebrated] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [markedDone, setMarkedDone] = useState(false);
  // Status write-back ke Notion saat bacaan tuntas (null = tak ada aksi).
  const [saveState, setSaveState] = useState<null | "saving" | "saved" | "error">(null);
  const [, startSave] = useTransition();
  const bodyRef = useRef<HTMLElement>(null);
  const tocWrapperRef = useRef<HTMLDivElement>(null);
  const celebratedRef = useRef(false);
  // Milestone progres yang sudah dikirim ke Notion pada mount ini.
  const firedMilestonesRef = useRef<Set<number>>(new Set());

  /* Preferensi baca: dimuat SETELAH mount supaya render server & client
     pertama identik (hindari mismatch hidrasi); disimpan di localStorage. */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(READER_PREFS_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<ReaderPrefs>;
      setPrefs({
        size: saved.size === "s" || saved.size === "l" ? saved.size : "m",
        width: saved.width === "wide" ? "wide" : "normal",
      });
    } catch {
      /* prefs korup → pakai default */
    }
  }, []);

  const updatePrefs = (patch: Partial<ReaderPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(READER_PREFS_KEY, JSON.stringify(next));
      } catch {
        /* storage penuh/di-block → preferensi tetap berlaku untuk sesi ini */
      }
      return next;
    });
  };

  /* Resume reading: simpan posisi scroll per path (throttle 500 ms).
     Hampir tamat (>95%) → hapus simpanan; terlalu atas (<200px) → tak disimpan. */
  useEffect(() => {
    const key = `nanos-reading-pos:${pathname}`;
    let lastSave = 0;
    const onScroll = () => {
      const now = Date.now();
      if (now - lastSave < 500) return;
      lastSave = now;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      const pct = window.scrollY / max;
      try {
        if (pct > 0.95) localStorage.removeItem(key);
        else if (window.scrollY > 200) {
          localStorage.setItem(key, JSON.stringify({ y: window.scrollY, pct }));
        }
      } catch {
        /* storage di-block → fitur resume saja yang mati */
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  /* Tawarkan chip resume saat halaman dibuka dari atas dan ada posisi
     tersimpan yang berarti (10–95% bacaan). */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(`nanos-reading-pos:${pathname}`);
      if (!raw) return;
      const saved = JSON.parse(raw) as { y?: number; pct?: number };
      if (
        typeof saved.y === "number" &&
        typeof saved.pct === "number" &&
        saved.pct >= 0.1 &&
        saved.pct <= 0.95 &&
        window.scrollY < 200
      ) {
        setResumeY(saved.y);
      }
    } catch {
      /* simpanan korup → abaikan */
    }
  }, [pathname]);

  /* Focus mode dikendalikan lewat atribut di <html> supaya CSS bisa
     menyembunyikan chrome di LUAR komponen ini (masthead, seksi lain, footer). */
  useEffect(() => {
    const root = document.documentElement;
    if (focusMode) root.setAttribute("data-focus-mode", "");
    else root.removeAttribute("data-focus-mode");
    return () => root.removeAttribute("data-focus-mode");
  }, [focusMode]);

  useEffect(() => {
    if (!focusMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocusMode(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusMode]);

  const resumeReading = () => {
    if (resumeY === null) return;
    // Lewat marker + scrollIntoView, bukan window.scrollTo: pada kombinasi
    // body{overflow-x:clip} + html{scroll-behavior:smooth} sebagian browser
    // mengabaikan scrollTo programatik, sedangkan scrollIntoView selalu jalan.
    // Kompensasi scroll-padding-top (html) yang ikut diterapkan scrollIntoView,
    // supaya scrollY akhir = persis posisi tersimpan.
    const pad =
      parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const marker = document.createElement("div");
    marker.style.cssText = `position:absolute;top:${resumeY + pad}px;left:0;height:1px;width:1px;`;
    document.body.appendChild(marker);
    // "instant", BUKAN "auto": auto mengikuti CSS scroll-behavior (smooth di
    // html) dan animasinya batal begitu marker dilepas — restore wajib pasti.
    marker.scrollIntoView({ block: "start", behavior: "instant" });
    marker.remove();
    setResumeY(null);
  };

  const triggerCelebration = useCallback(() => {
    if (celebratedRef.current) return;
    celebratedRef.current = true;
    setCelebrated(true);
    setToastVisible(true);
    playChime();

    // Tandai selesai dibaca di Notion, bila halaman menyediakan aksinya.
    if (onCompleteAction) {
      setSaveState("saving");
      startSave(async () => {
        try {
          const r = await onCompleteAction();
          setSaveState(r?.ok ? "saved" : "error");
        } catch {
          setSaveState("error");
        }
      });
    }
  }, [onCompleteAction]);

  /* SATU handler scroll terpadu: TOC aktif + perayaan akhir + milestone progres.
     Kunci kemulusan di HP: handler scroll TIDAK memanggil getBoundingClientRect
     (nol forced reflow tiap frame). Semua geometri — offset absolut tiap heading
     & rect body — DICACHE dan hanya dihitung ulang saat layout benar-benar
     berubah (ResizeObserver di body: diagram Mermaid render, gambar termuat,
     ganti preferensi baca, resize). Saat scroll hanya window.scrollY dibaca lalu
     dibandingkan dengan cache. (Sebelumnya: spy me-loop getBoundingClientRect
     SEMUA heading tiap frame + dua listener lain reflow tiap event → scroll
     tersendat.) */
  useEffect(() => {
    const body = bodyRef.current;
    let headingTops: { id: string; top: number }[] = [];
    let bodyTop = 0;
    let bodyHeight = 1;

    /* Posisi LAYOUT absolut (jumlah offsetTop lewat rantai offsetParent), BUKAN
       getBoundingClientRect: rect terpengaruh transform, dan ScrollReveal
       memberi transform:translateY pada blok di bawah lipatan sampai ia masuk
       viewport — mengukur rect saat itu memberi offset yang salah (spy meleset,
       mis. §6 aktif di puncak halaman). offsetTop mengabaikan transform → stabil
       apa pun state reveal. */
    const absTop = (el: HTMLElement) => {
      let y = 0;
      let n: HTMLElement | null = el;
      while (n) {
        y += n.offsetTop;
        n = n.offsetParent as HTMLElement | null;
      }
      return y;
    };

    const measure = () => {
      headingTops = [];
      for (const h of headings) {
        const el = document.getElementById(h.id);
        if (el) headingTops.push({ id: h.id, top: absTop(el) });
      }
      if (body) {
        bodyTop = absTop(body);
        bodyHeight = body.offsetHeight || 1;
      }
    };

    // Aktif = heading terakhir yang atasnya sudah melewati garis pemicu (140px).
    const pickActive = () => {
      const line = window.scrollY + 140;
      let currentId = headings[0]?.id ?? "";
      for (const h of headingTops) {
        if (h.top <= line) currentId = h.id;
        else break;
      }
      return currentId;
    };

    // Persen bacaan yang sudah dilewati (0–1), dari geometri body tercache.
    const bodyPct = () => (window.scrollY + window.innerHeight - bodyTop) / bodyHeight;

    let dwellTimer: ReturnType<typeof setTimeout> | null = null;
    const floor = initialProgress ?? 0;

    const update = () => {
      if (headings.length) setActiveHeading(pickActive());
      const pct = bodyPct();

      /* Perayaan otomatis (V2-1): ambang 90% + BERDIAM 2,5 dtk. Dwell mencegah
         layout shift / restore posisi melintasi ambang sekejap dan menandai
         Completed tanpa niat (terjadi dua kali pada verifikasi 6–7 Jul 2026). */
      if (!celebratedRef.current) {
        if (pct >= 0.9) {
          dwellTimer ??= setTimeout(() => {
            dwellTimer = null;
            if (!celebratedRef.current && bodyPct() >= 0.9) triggerCelebration();
          }, 2500);
        } else if (dwellTimer) {
          clearTimeout(dwellTimer);
          dwellTimer = null;
        }
      }

      /* Write-back progres: milestone 25/50/75 sekali per mount, hanya yang di
         ATAS progres awal Notion (tak pernah menurunkan). Fire-and-forget. */
      if (onProgressAction) {
        const p100 = pct * 100;
        for (const m of [25, 50, 75]) {
          if (p100 >= m && m > floor && !firedMilestonesRef.current.has(m)) {
            firedMilestonesRef.current.add(m);
            void onProgressAction(m).catch(() => {
              /* senyap — milestone berikutnya/ISR akan menyusul */
            });
          }
        }
      }
    };

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        update();
      });
    };

    measure();
    update();
    // ResizeObserver di document.body: menangkap SEMUA perubahan tinggi dokumen
    // (gambar termuat di mana pun, reveal, ganti preferensi) tanpa polling →
    // cache offset selalu benar. Observe body, bukan chapter-body, agar
    // perubahan di atas area baca pun ikut menyegarkan cache.
    const ro = new ResizeObserver(() => measure());
    ro.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      ro.disconnect();
      if (dwellTimer) clearTimeout(dwellTimer);
    };
  }, [headings, triggerCelebration, onProgressAction, initialProgress]);

  /* Wrapper TOC ikut menggulir mengikuti item aktif. Dua level scroll:
     1. toc-list-wrapper (dalam): heading list saja.
     2. chapter-toc (luar): seluruh sidebar (heading + progress + tombol).
     Keduanya scrollable setelah CSS fix. scrollIntoView TIDAK dipakai:
     ia bisa menggeser scroll halaman utama. Kita sentuh scrollTop saja. */
  useEffect(() => {
    const wrapper = tocWrapperRef.current;
    if (!wrapper || !activeHeading) return;
    const item = wrapper.querySelector<HTMLElement>("li.active");
    if (!item) return;
    const pad = 8;
    // Scroll wrapper dalam (heading list)
    const wRect = wrapper.getBoundingClientRect();
    const iRect = item.getBoundingClientRect();
    if (iRect.top < wRect.top + pad) {
      wrapper.scrollTop += iRect.top - wRect.top - pad;
    } else if (iRect.bottom > wRect.bottom - pad) {
      wrapper.scrollTop += iRect.bottom - wRect.bottom + pad;
    }
    // Scroll sidebar luar (.chapter-toc) jika item masih di luar pandangan
    const sidebar = wrapper.closest<HTMLElement>(".chapter-toc");
    if (sidebar) {
      const sRect = sidebar.getBoundingClientRect();
      const iRect2 = item.getBoundingClientRect(); // re-read setelah scroll dalam
      if (iRect2.top < sRect.top + pad) {
        sidebar.scrollTop += iRect2.top - sRect.top - pad;
      } else if (iRect2.bottom > sRect.bottom - pad) {
        sidebar.scrollTop += iRect2.bottom - sRect.bottom + pad;
      }
    }
  }, [activeHeading]);

  return (
    <>
      <section className="chapter" id="chapter">
        <div className="wrap">
          <header className="chapter-head">
            <div className="chapter-eyebrow">
              {eyebrow.map((seg, i) => {
                const cls = i === 0 ? "series-name" : undefined;
                return (
                  <span key={i} style={{ display: "contents" }}>
                    {i > 0 && <span className="dot">·</span>}
                    {typeof seg === "string" ? (
                      <span className={cls}>{seg}</span>
                    ) : (
                      <Link href={seg.href} className={cls}>
                        {seg.label}
                      </Link>
                    )}
                  </span>
                );
              })}
            </div>
            <h2 className="chapter-title">
              {title}
              {titleEm && (
                <>
                  , <em>{titleEm}</em>
                </>
              )}
            </h2>
            <div className="chapter-byline">
              By <em>{bylineEm}</em> {bylineRest}
            </div>
          </header>

          <div className="chapter-layout">
            <aside className="chapter-toc">
              {statusControl}
              {headings.length > 0 && (
                <div className="toc-section">
                  <div className="toc-label">On this page</div>
                  <div className="toc-list-wrapper" ref={tocWrapperRef}>
                    <ul className="toc-list" id="toc-list">
                      {headings.map((h) => (
                        <li
                          key={h.id}
                          className={`toc-l${h.level}${activeHeading === h.id ? " active" : ""}${h.auto ? " toc-auto" : ""}`}
                        >
                          <a href={`#${h.id}`}>{h.text}</a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
              <div className="toc-section">
                <div className="toc-label">Your progress</div>
                <ul className="checklist" id="checklist">
                  {checklist.map((a) => (
                    <li
                      key={a.id}
                      className={checked[a.id] ? "checked" : ""}
                      onClick={() => setChecked((c) => ({ ...c, [a.id]: !c[a.id] }))}
                      style={{ cursor: "pointer" }}
                    >
                      <span className="check-box"></span>
                      <span>{a.title}</span>
                    </li>
                  ))}
                  <li className={`auto${celebrated ? " checked celebrated" : ""}`} id="auto-check">
                    <span className="check-box"></span>
                    <span>
                      Finish this reading <em>(auto near the end)</em>
                    </span>
                  </li>
                </ul>
              </div>
              <div className="toc-section">
                <button
                  className={`mark-done-btn${markedDone ? " done" : ""}`}
                  id="mark-done"
                  onClick={() => {
                    if (!markedDone) {
                      setMarkedDone(true);
                      triggerCelebration();
                    }
                  }}
                >
                  {markedDone ? "✓ marked done" : "Mark as read"}
                </button>
              </div>
            </aside>

            <div className="chapter-main">
              <div className="reader-toolbar" role="toolbar" aria-label="Reader settings">
                <span className="reader-toolbar-label">Reader</span>
                <div className="reader-seg" role="group" aria-label="Text size">
                  {SIZE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`${opt.className}${prefs.size === opt.value ? " active" : ""}`}
                      aria-label={opt.label}
                      aria-pressed={prefs.size === opt.value}
                      onClick={() => updatePrefs({ size: opt.value })}
                    >
                      A
                    </button>
                  ))}
                </div>
                <div className="reader-seg" role="group" aria-label="Column width">
                  <button
                    type="button"
                    className={prefs.width === "normal" ? "active" : ""}
                    aria-pressed={prefs.width === "normal"}
                    onClick={() => updatePrefs({ width: "normal" })}
                  >
                    normal
                  </button>
                  <button
                    type="button"
                    className={prefs.width === "wide" ? "active" : ""}
                    aria-pressed={prefs.width === "wide"}
                    onClick={() => updatePrefs({ width: "wide" })}
                  >
                    wide
                  </button>
                </div>
                <button
                  type="button"
                  className={`reader-focus-btn${focusMode ? " active" : ""}`}
                  aria-pressed={focusMode}
                  onClick={() => setFocusMode((f) => !f)}
                >
                  {focusMode ? "exit focus (Esc)" : "focus"}
                </button>
              </div>
              <article
                className={`chapter-body reader-${prefs.size}${prefs.width === "wide" ? " reader-wide" : ""}`}
                ref={bodyRef}
              >
                <div dangerouslySetInnerHTML={{ __html: html }} />
                <CodeBlockEnhancer />
                <MermaidRenderer />
              </article>
            </div>
          </div>
        </div>
      </section>

      {resumeY !== null && (
        <div className="resume-chip" role="status">
          <button type="button" className="resume-chip-btn" onClick={resumeReading}>
            Resume reading →
          </button>
          <button
            type="button"
            className="resume-chip-close"
            aria-label="Dismiss"
            onClick={() => setResumeY(null)}
          >
            ×
          </button>
        </div>
      )}

      <div className={`celebration${toastVisible ? " show" : ""}`} id="celebration">
        <button
          className="celebration-close"
          id="celebration-close"
          aria-label="Close"
          onClick={() => setToastVisible(false)}
        >
          ×
        </button>
        <svg className="celebration-tick" viewBox="0 0 50 50">
          <path d="M 10 28 L 22 40 L 42 14" />
        </svg>
        <div className="celebration-text">
          <span className="celebration-title">{celebrationTitle}</span>
          <span className="celebration-sub">{celebrationSub}</span>
          {saveState && (
            <span className={`celebration-save ${saveState}`}>
              {saveState === "saving" && "saving to Notion…"}
              {saveState === "saved" && "✓ marked done in Notion"}
              {saveState === "error" && "failed to save to Notion"}
            </span>
          )}
        </div>
      </div>
    </>
  );
}
