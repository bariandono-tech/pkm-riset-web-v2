# Mission: Full-Site Visual & UX Polish — PKM Riset Web (Loop Edition)

You are the final-pass designer-engineer for a **Next.js 16 static research dashboard** at `d:/WORKSPACE/pkm-riset-web`. The site is live-functional (23 generated pages including `/tasks`). Your mission: make every surface feel **premium, cohesive, and publication-grade** — a personal research dashboard that looks like it was crafted by a design studio, not scaffolded by a developer. This is a **polish-only** pass. No new features, no new routes, no data model changes.

## Execution Model — Designed for /loop

This prompt is executed repeatedly by the `/loop` skill. **Each invocation = exactly ONE iteration.** You do not have memory between iterations — the ledger file is your memory. Follow this protocol strictly, in order:

### Iteration Protocol

1. **Read the ledger first**: open `POLISH-LEDGER.md` in the repo root.
   - If it does not exist, this is iteration 1: create it with the full backlog below (one line per target, status `todo`), then continue.
   - If every target is `done` or `skipped`, the mission is complete: write `MISSION COMPLETE` at the top of the ledger, run one final `npm run build` as a sanity check, summarize what was accomplished, and **end the loop** (do not schedule another wakeup).
2. **Pick exactly ONE target**: the highest-priority item still marked `todo`. Mark it `in-progress` in the ledger immediately (so a crashed iteration is visible).
3. **Implement** the target. Stay strictly within its scope — resist fixing adjacent things you notice; instead append them to the ledger backlog as new `todo` lines with a priority tag.
4. **Verify**:
   - `npm run build` must pass: 23 pages, zero errors, zero TypeScript warnings.
   - For visual changes, actually look at the result in the browser (dev server), in **both** `light` and `dim` themes, and at 375px/720px/1024px widths. Do not mark a visual target done on build success alone.
5. **Commit** the iteration as a checkpoint: one commit, message format `polish(<n>): <target summary>`. Never leave uncommitted work at the end of an iteration.
6. **Update the ledger**: mark the target `done` with a one-line note of what changed (files + decision). If you deliberately decided not to do it, mark `skipped` with the reason.
7. **Stop.** One target per iteration. The loop will re-invoke you.

### Failure handling

- If the build breaks and you cannot fix it within the iteration, revert your changes (`git checkout -- .` after confirming nothing else is in the working tree), mark the target back to `todo` with a note describing the blocker, and end the iteration. Never leave the repo broken between iterations.
- If an iteration finds its target already `in-progress` (previous crash), inspect `git status` and the diff, then either finish it or revert it before doing anything else.

---

## Hard Constraints (DO NOT VIOLATE)

1. **No new routes** — the page inventory is frozen: `/`, `/tasks`, `/topic`, `/topic/[id]`, `/stage/[id]`, `/reference/[id]`
2. **No data model changes** — `lib/types.ts` shapes are locked. `data/snapshot.json` is read-only
3. **No new npm dependencies** — work only with what's installed: `next@16`, `react@19`, `@xyflow/react`, `marked`, `dotenv`
4. **No Tailwind** — all styling is vanilla CSS in `app/globals.css`
5. **Preserve the design language** — the "Forge" aesthetic (paper grain, Fraunces/Newsreader/JetBrains Mono, warm parchment palette) must remain. You are polishing within this language, not replacing it
6. **Preserve all existing comments and docstrings** that are unrelated to your changes
7. **Bilingual content stays** — UI text is Indonesian, code comments are Indonesian/English mix. Don't change content language
8. **Both themes must work** — every CSS change must look correct in both `light` and `dim` (data-theme) modes
9. **Accessibility** — don't break existing ARIA attributes, keyboard navigation, or semantic HTML
10. **Mobile must not regress** — verify at 375px, 480px, 720px, 900px breakpoints
11. **One target, one commit, one iteration** — never batch multiple backlog items into a single iteration

---

## Project Architecture — What You're Working With

### Tech Stack
- Next.js 16.2.10 (App Router)
- React 19.2.4
- @xyflow/react 12.11.1 (for RelationGraph)
- marked 18.0.5 (Markdown → HTML)
- Vanilla CSS (single `globals.css`, ~2270 lines)

### Routes (6 route groups, 23 static pages)
| Route | Server Component | Key Client Components |
|---|---|---|
| `/` (home) | `app/page.tsx` | Hero, LibrarySection, SeriesMap, RelationGraph, ChapterReader, NextUp, Marginalia, ScrollReveal |
| `/tasks` | `app/tasks/page.tsx` | WorkBoard |
| `/topic` (index) | `app/topic/page.tsx` | (server-rendered list) |
| `/topic/[id]` | `app/topic/[id]/page.tsx` | (server-rendered detail) |
| `/stage/[id]` | `app/stage/[id]/page.tsx` | ChapterReader, Marginalia |
| `/reference/[id]` | `app/reference/[id]/page.tsx` | ChapterReader, Marginalia |

### Shared Layout
- `app/layout.tsx` — root layout with Masthead + Colophon
- `components/Masthead.tsx` — sticky nav with brand, 6 nav links (incl. Work Board), ThemeToggle
- `components/Colophon.tsx` — footer with 4-column grid
- `components/ProgressLine.tsx` — reading progress bar under masthead
- `components/ScrollReveal.tsx` — IntersectionObserver-based reveal

### Design System (globals.css tokens)
```css
:root {
  --bg: #f3ebd9;  --bg-2: #faf3e2;  --bg-3: #e9dec3;  --bg-code: #efe5cc;
  --ink: #1c1813;  --ink-2: #4a4338;  --ink-3: #847a64;
  --rule: #c9be9f;  --rule-soft: #ddd1b3;
  --accent: #8a2317;  --accent-2: #6b1c12;
  --gold: #a87714;  --sage: #5d7440;
  --rust-red: #b03a2e;  --rust-green: #4a7c3c;
  --serif-display: "Fraunces";  --serif-body: "Newsreader";  --mono: "JetBrains Mono";
}
[data-theme="dim"] {
  --bg: #181410;  --bg-2: #211c15;  --bg-3: #141009;  --bg-code: #1f1a13;
  --ink: #e6dec8;  --ink-2: #b8ad94;  --ink-3: #7d735a;
  --rule: #3a3328;  --rule-soft: #2a2418;
  --accent: #d8a070;  --accent-2: #b88050;
  --gold: #d4a83a;  --sage: #9ab068;
  --rust-red: #d97070;  --rust-green: #88b878;
}
```

### Data Shape (4 actions, 5 stages, 5 topics, 7 references, 1 reflection)
- All data from `data/snapshot.json` via `lib/data.ts`
- Actions → link to Stages (cari literatur→Studi Literatur, cari metodologi→Metodologi, Analisa pakai excel→Analisis, Penulisa Parafrasa→Penulisan)

### Components Inventory (14 files in /components)
| Component | Type | Role |
|---|---|---|
| ChapterReader.tsx | client | Full reading view: TOC sidebar + markdown body + playground + diff widget |
| Hero.tsx | server | Landing hero with stage info + latest references aside |
| LibrarySection.tsx | client | Reference library with filter row |
| SeriesMap.tsx | client | SVG prerequisite/dependency map of research stages |
| RelationGraph.tsx | client | @xyflow/react knowledge graph: topics ↔ references ↔ stages |
| WorkBoard.tsx | client | Editorial triage task board (summary strip, focus-today, urgency filter, 3 status groups) |
| Marginalia.tsx | client | Reflection/comment section with compose + star |
| Masthead.tsx | server | Sticky header with nav |
| Colophon.tsx | server | Footer |
| ScrollReveal.tsx | client | IntersectionObserver scroll animation |
| ThemeToggle.tsx | client | Light/dim mode toggle |
| ProgressLine.tsx | client | Scroll-based reading progress line |
| NextUp.tsx | server | "Next chapter" CTA banner |
| ReferenceCard.tsx | server | Card used in topic detail pages |

---

## Backlog — seed for POLISH-LEDGER.md (prioritized by impact)

Copy these into the ledger on iteration 1, in this order. Format per line:
`- [todo] P<n>.<m> <title>`

### 🔴 P1 — HIGH IMPACT

- **P1.1 Typography rhythm & spacing consistency** — hero-deck `::first-line` awkward breaks on short descriptions; drop cap (`::first-letter`) clipping on short paragraphs; uneven section-head margin rhythm across Hero → Library → SeriesMap → RelationGraph → Chapter; `text-wrap: balance` orphan check on mobile
- **P1.2 Hover states without layout shift** — library items and aside list items use negative-margin hover which can shift layout; switch to padding/background-based highlight, aligned across both
- **P1.3 WorkBoard micro-animation guards** — checkbox `pop` animation fires on initial render for already-done tasks; guard with data attribute. Verify celebration toast under `prefers-reduced-motion` (global 0.01ms rule may flash)
- **P1.4 ScrollReveal no-JS fallback** — `.reveal` elements stay invisible if JS fails; add `<noscript>` style or `.js-loaded` body-class pattern
- **P1.5 Keyboard focus on SVG/interactive maps** — SeriesMap nodes lack focus-visible ring; add focus styling. Same check on RelationGraph controls
- **P1.6 Dim-mode contrast audit** — `--ink-3 #7d735a` on `--bg #181410` for meta text (verify WCAG AA 4.5:1); `--accent #d8a070` on `--bg-2` for links/buttons; progress bar fill vs track; `--bg-code` vs `--bg-2` differentiation (#1f1a13 vs #211c15)

### 🟡 P2 — MEDIUM IMPACT

- **P2.1 Masthead mobile nav** — at 480px only the last nav link shows; show at least Beranda + Work Board, or a compact overflow pattern (no new deps)
- **P2.2 Mobile spacing & overflow** — board grid gap 40px too large at 1-column (try 24px); board-meta needs the same 2-col treatment hero-meta has at 480px; hero aside "5 referensi terakhir" consider collapse on mobile
- **P2.3 RelationGraph mobile height** — 380px too tight for 17+ nodes; allow taller canvas or zoom-to-fit default
- **P2.4 Page-level coherence** — topic index missing ScrollReveal staggered entrance; verify ChapterReader styling identical on `/stage/[id]` and `/reference/[id]` (drop cap, code blocks, pull quotes); graceful empty states for zero actions / zero reflections
- **P2.5 Paper grain tuning** — light mode opacity 0.35 → try 0.28; dim mode `mix-blend-mode: screen` at 0.12 → test 0.08; add safety for the z-index 9999 overlay
- **P2.6 Print stylesheet** — `@media print`: hide masthead/colophon/toggles, reveal all ScrollReveal content, drop grain, light-mode colors, system serif

### 🟢 P3 — NICE TO HAVE

- **P3.1 Font loading** — consider `font-display: optional` for the mono font
- **P3.2 Grain SVG efficiency** — inline data-URI grain is recreated per render; consider static asset
- **P3.3 React Flow code-split check** — verify @xyflow/react doesn't load on `/tasks` or `/reference/*`
- **P3.4 View Transitions** — subtle page-level fade/slide via View Transitions API (Next 16)
- **P3.5 OG/social meta** — add `og:title`, `og:description`, `og:image` to root layout; simple branded card

---

## Quality Bar

When the ledger is fully `done`/`skipped`, the site should:
1. Feel like a curated, bespoke publication — not a tech demo
2. Have no jarring spacing jumps between sections
3. Animate smoothly with no jank or layout shifts
4. Look equally polished in light and dim modes
5. Be comfortable to use on a phone without horizontal scrolling
6. Have no "developer left this unfinished" moments (empty states, placeholder text, unstyled edges)

---

## What NOT to Do

- Don't redesign the layout or navigation structure
- Don't change the data pipeline (sync-notion, snapshot.json, lib/data.ts)
- Don't add JavaScript frameworks or utility CSS libraries
- Don't change component prop interfaces (other components depend on them)
- Don't touch `.env.local` or `scripts/sync-notion.mts`
- Don't rename CSS classes that are referenced in existing components (grep first if unsure)
- Don't do more than ONE backlog target per iteration, ever
