# POLISH-LEDGER — progres polish pass (dikelola oleh loop, satu target per iterasi)

**P1–P3 COMPLETE** — 18/18 target selesai (17 iterasi + 1 temuan baru), build final bersih 23 halaman, 18 commit `polish(n)` di branch p7-polish.

**P8–P11** — backlog dari AUDIT-REPORT.md §6 (audit A–M, 11 Jul 2026). Catatan: P8.1 (isi
snapshot.json, A.1) SUDAH TERSELESAIKAN sebelum implementasi — snapshot terisi 316 KB via
otomasi `sync: update data Notion otomatis`; tidak masuk backlog di bawah.

Format: `- [status] Pn.m Judul — catatan` · status: todo | in-progress | done | skipped

## 🔴 P1 — High impact

- [done] P1.1 Typography rhythm & spacing consistency — globals.css: hapus `.hero-deck::first-line` small-caps (tak aman untuk deskripsi dinamis pendek), tambah `min-height: 62px` di paragraf pertama chapter-body (guard drop cap 64px agar tak meluber), `.library` padding-bottom 32→64px (samakan ritme antar-section ~144-176px). `text-wrap: balance` diperiksa: aman (browser cap 6 baris, mengurangi orphan bukan menambah) — tidak diubah. Build 23 halaman lolos; verifikasi via CSS produksi (sesi ini tanpa tooling browser visual).
- [done] P1.2 Hover states without layout shift — globals.css: hapus pola `margin: 0 -Npx` + padding kompensasi pada hover `.library-item`, `.aside-list li`, dan `.chapter-list-items li` (pola itu memperlebar track 1fr grid saat hover → teks bisa re-wrap/jiggle). Sekarang highlight murni transisi background; override `pointer: coarse` ikut disederhanakan. Build 23 halaman lolos, CSS produksi bersih dari negative-margin hover.
- [done] P1.3 WorkBoard micro-animation guards — WorkBoard.tsx + globals.css: animasi `pop` kini di-scope ke `.task-check.done[data-pop]`; atribut `data-pop` hanya dipasang bila done berasal dari `overrides` sesi ini, jadi task yang sudah Done dari data tidak pop saat render awal. Toast reduced-motion diperiksa: kill-switch global 0.01ms membuat enter/exit instan tapi toast tetap 4200ms via timer JS — tidak ada flash, tak perlu perubahan. Build 23 halaman lolos.
- [done] P1.4 ScrollReveal no-JS fallback — TIDAK PERLU PERUBAHAN: kelas `.reveal` dipasang oleh JS sendiri di useEffect (bukan di markup server), reduced-motion bail out lebih awal, dan cleanup melepas kelas saat unmount. Diverifikasi: 0 kemunculan `.reveal` di HTML server ter-build (/, /tasks) — tanpa JS seluruh konten tetap terlihat. Kekhawatiran checklist ditulis untuk asumsi implementasi markup-side yang tidak berlaku di sini.
- [done] P1.5 Keyboard focus-visible — globals.css: node SeriesMap dapat ring emas `:focus-visible` pada `.node-rect` (stroke 2.5, membedakan dari highlight accent tetangga; onFocus JS tetap memicu highlight adjacency), UA outline default di-suppress. Tombol `.filter` (RelationGraph + Library) dapat `outline: 2px solid var(--accent)` + offset saat focus-visible, konsisten dua tema. Node SeriesMap memang sudah keyboard-accessible (tabIndex/role/Enter/Space) — hanya ring visual yang kurang. Build 23 halaman lolos.
- [done] P1.6 Dim-mode contrast audit — dihitung eksak (WCAG relative luminance): `--ink-3` dim 3.90:1 di bg (GAGAL AA) → dinaikkan ke `#948a72` (5.35 di bg, 4.94 di bg-2, tetap tersier di bawah ink-2 8.24); `--bg-code` dim vs bg-2 cuma 1.02 (nyaris identik) → digelapkan ke `#120e08` (teks di atasnya 14.3:1). `--accent` (7.40–8.01) dan progress fill di bg-3 (8.29) diverifikasi AMAN, tidak diubah. Build 23 halaman lolos.
- [done] P1.7 Light-mode ink-3 contrast — `--ink-3` light #847a64 (3.58:1, gagal AA) → `#6a624f`: 5.10 di bg, 5.47 di bg-2, 4.52 di bg-3 (lolos AA di ketiga permukaan), tetap tersier vs ink-2 8.23. Build 23 halaman lolos, token terverifikasi di CSS produksi.

## 🟡 P2 — Medium impact

- [done] P2.1 Masthead mobile nav — Masthead.tsx + globals.css: di ≤480px yang tampil kini `Area` + `Work Board` (kelas `nav-key`, dua halaman nyata) menggantikan aturan lama `:last-of-type` yang cuma menyisakan "Catatan" (anchor). Beranda tetap terjangkau via brand "R." di kiri. Tanpa JS/hamburger — Masthead tetap server component. Build 23 halaman lolos.
- [done] P2.2 Mobile spacing & overflow — `.board-grid` gap 40→24px di ≤900px (1 kolom). Sub-poin board-meta 480px TIDAK PERLU: `.board-meta` extend `.hero-meta` yang sudah `1fr 1fr` di 480px + aturan 2-kolom sendiri di 900px (cascade terverifikasi). Sub-poin collapse aside hero SENGAJA DILEWATI: butuh client JS atau `<details>` yang mengubah semantik desktop — risiko struktur hero > nilai; aside tetap tampil penuh di mobile. Build 23 halaman lolos.
- [done] P2.3 RelationGraph mobile height — `.relgraph-canvas` di ≤720px: 380px → `clamp(420px, 62vh, 560px)` (ikut viewport; 375×667 ≈ 420px, ponsel tinggi ≈ 550px). Sub-saran "zoom to fit default" TIDAK PERLU: prop `fitView` sudah aktif di ReactFlow sejak awal. `touch-action: pan-y` untuk scroll halaman di kanvas juga sudah ada. Build 23 halaman lolos.
- [done] P2.4 Page-level coherence — `<ScrollReveal />` ditambah ke 4 halaman yang belum punya (topic index, topic/[id], stage/[id], reference/[id]) → animasi masuk konsisten seluruh situs. Empty state Marginalia: pesan `.comment-empty` saat nol catatan (terverifikasi ter-render di HTML stage tanpa refleksi). Checklist nol-action sudah anggun (selalu ada item auto "Selesaikan bacaan"); ChapterReader konsisten by construction (komponen sama di semua entry point). Build 23 halaman lolos.
- [done] P2.5 Paper grain tuning — `body::before`: opacity light 0.35→0.28 (grain lebih halus di permukaan terang), dim 0.12→0.08 (blend `screen` tak mencuci permukaan gelap), z-index 9999→999 (tetap di atas layer tertinggi aplikasi 200, `pointer-events: none` dipertahankan, ruang >999 tersedia untuk elemen bebas-grain di masa depan). Build 23 halaman lolos, terverifikasi di CSS produksi.
- [done] P2.6 Print stylesheet — blok `@media print` di akhir globals.css: paksa palet putih/hitam + font sistem (Georgia/Courier) via override token (termasuk `[data-theme="dim"]`), sembunyikan chrome & kontrol interaktif (masthead, colophon, celebration, compose, filter, next-up, playground, mark-done-btn), grain dimatikan, `.reveal` dipaksa terlihat, `break-inside: avoid` untuk kartu. Build 23 halaman lolos, blok terverifikasi di CSS produksi.

## 🟢 P3 — Nice to have

- [done] P3.1 Font loading — layout.tsx: URL Google Fonts dipecah dua; Fraunces+Newsreader tetap `display=swap` (kritis identitas), JetBrains Mono terpisah dengan `display=optional` (tanpa FOUT, fallback monospace sistem bila tak sempat termuat). Preconnect sudah ada, tanpa request origin baru. Terverifikasi di HTML ter-build. Build 23 halaman lolos.
- [done] P3.2 Grain SVG efficiency — TIDAK PERLU PERUBAHAN: data-URI hanya ada di globals.css (chunk CSS statis, di-cache), nol kemunculan di TSX/JS — tidak ada rekreasi per render. Eksternalisasi ke file .svg justru menambah 1 HTTP request untuk ~400 byte + risiko flash sebelum gambar termuat. Premis checklist tidak berlaku pada implementasi ini.
- [done] P3.3 React Flow code-split check — TERVERIFIKASI OK tanpa perubahan: chunk xyflow (~188 KB, `17p4or9nfftkw.js`) hanya direferensikan index.html; nol referensi di tasks/reference/stage/topic. RelationGraph hanya diimpor app/page.tsx → route-level splitting Next.js bekerja benar.
- [done] P3.4 View Transitions — sesuai docs Next 16 bawaan (node_modules/next/dist/docs): `experimental.viewTransition: true` di next.config.ts + `{children}` dibungkus `<ViewTransition>` (dari react) di layout.tsx → cross-fade halus antar route; browser tanpa dukungan tetap navigasi normal. Guard `prefers-reduced-motion` ditambah untuk pseudo-element `::view-transition-*` (selektor global `*` tak menjangkaunya). Build 23 halaman lolos.
- [done] P3.5 OG/social meta — layout.tsx: `openGraph` (title/description/type/locale/siteName/images) + `twitter` summary_large_image; kartu `public/og.png` 1200×630 (3.8 KB) digenerate programatik bergaya Forge (parchment, bingkai tinta, blok accent) — file statis, BUKAN route opengraph-image, demi konstrain inventori halaman beku. Semua tag terverifikasi di HTML ter-build; tetap 23 halaman.

## 🔴 P8 — Quick Wins (High/Med impact · XS–S)

- [done] P8.2 Guard beranda saat stages kosong + empty-state (H.1) — app/page.tsx: guard `!currentBase` sebelum getStage; render section .chapter + .hub-empty berbrand dengan instruksi pemulihan (buat Project di Notion / npm run sync / cek env NOTION_*). Commit c88103e.
- [done] P8.3 Year referensi dari properti Notion, fallback addedDate (A.2) — lib/notion.ts: `year: getNumber(findProp(props,"Year")) || tahun created_time`; fail-soft bila properti Year belum ada di database. Sync script memakai fungsi yang sama → snapshot ikut benar pada sync berikutnya.
- [done] P8.4 Kontras AA sage/gold sbg teks (E.1) — token baru `--sage-ink #4d6334` (5.62 bg / 4.98 bg-3) & `--gold-ink #7f5a0e` (5.25 / 4.66), dihitung eksak dgn script kontras yang sama dgn audit; dim & print diisi nilai setara. 11 aturan TEKS dialihkan ke -ink (cmdk-kind, aside-tag, ch-state, mark-done, celebration-save, star-btn, board-focus eyebrow/due, task-due, hub-task-state); fill/border/ikon tetap --sage/--gold.
- [done] P8.5 ScrollReveal dihidupkan (F.1) — ScrollReveal.tsx: elemen di bawah viewport kini hanya diberi `.reveal` saat mount, `.reveal-in` menyusul dari IntersectionObserver → transisi 0.65s benar-benar main; elemen yang sudah terlihat dapat kedua kelas sekaligus (tanpa fade seluruh layar tiap navigasi). Reduced-motion branch tak berubah.
- [done] P8.6 lang="en" di html (K.2) + bump versi 0.2.0 (A.3) + hapus token --rust-green dari 3 blok tema light/dim/print (C.2) — layout.tsx, package.json, globals.css.
- [done] P8.7 Drop-cap definisi bersama reader+edition, padding seragam 8px (C.3); eyebrow ChapterReader kini menerima segmen `{label, href}` — reference reader: Area induk → Link /topic/[id]; stage reader & beranda: eyebrow pertama = Area induk (Link), fallback "Research stages" (B.3, sekaligus mencicil G.1 "Research flow").
- [done] P8.8 focus-visible berbrand `.nav-burger` & `.mobile-nav-panel a` (outline 2px accent, pola P1.5) (E.2); footer Navigation kini memuat semua route nyata (Today/Areas/Work Board/Shelf ditambahkan) selaras masthead (B.2).

## 🔵 P9 — Strategic (High/Med impact · M–L)

- [done] P9.1 app/not-found.tsx + app/error.tsx berbrand Forge (H.2) — pola section .chapter (eyebrow/judul/byline) + daftar aksi `.boundary-actions` (mono, border rule, hover accent, focus-visible). Catatan Next 16: prop error boundary = `unstable_retry` (BUKAN `reset`), sesuai node_modules/next/dist/docs. Masthead/Colophon tetap dari root layout.
- [done] P9.2 Judul + canonical per rute (L.2) — generateMetadata di reference/[id], stage/[id], topic/[id] (dari daftar cached tanpa konten, 0 fetch baru); metadata statis di /topic; canonical ditambah ke /, /today, /tasks, /shelf, /edition (yang title-nya sudah ada dari seri paralel). Helper lib/meta.ts `canonicalAlternates()` menyertakan ulang RSS autodiscovery karena `alternates` anak MENGGANTI milik layout (bukan merge). Brand via site.brandName.
- [todo] P9.3 Empty-state onboarding beranda + /about ringkas pemetaan PARA (J.1)
- [todo] P9.4 Ekspor "Salin sitasi APA" per referensi — SETELAH P8.3 (M.2); tombol print reader (M.1)
- [skipped] P9.5 Reader beranda jadi teaser (L.1/B.4) — **DITOLAK sbg keputusan produk (11 Jul 2026)**: beranda panjang dgn ChapterReader penuh adalah desain sengaja (PRD §4.2; B.4 memang needs-confirmation) — filosofi NaNOS = OS fokus membaca & review di satu tempat, bukan bolak-balik menu. Stage sbg bacaan ter-track setara notes itu sah; notes bermuara di Shelf, stage bermuara di beranda. Duplikasi/canonical tak relevan utk dashboard pribadi satu pengguna. JANGAN dikerjakan ulang.
- [todo] P9.6 RelationGraph: task opsional/ringkas + label kolom + cap kepadatan (I.1)
- [todo] P9.7 Perkenalkan skala spacing --space-* 8px, refactor bertahap (C.1)
- [todo] P9.8 Konsolidasi breakpoint ke 3–4 kanonik (D.1)

## 🟡 P10 — Fill-ins (Low/Low)

- [todo] P10.1 Koreksi hitung komponen & SeriesMap di PRD §5/§14 (A.4)
- [todo] P10.2 Hint sintaks quick-capture di panel palette (G.2)
- [todo] P10.3 Micro-hint kontekstual: edition week, sumber checklist, kolom graf (J.2)
- [todo] P10.4 Seragamkan byline stage (dari data / konstanta bersama) (L.3)
- [todo] P10.5 DeckClock pause saat tab hidden + proksi apiUrl Weather (K.1)
- [todo] P10.6 @media(pointer:coarse) min-height 44px utk kontrol mono kecil (D.3)

## 🟢 P11 — Terminologi (keputusan produk: DIPUTUSKAN "Stage", 11 Jul 2026)

- [done] P11.1 Istilah pengguna seragam "Stage" (G.1, keputusan produk 11 Jul 2026) — semua "project"/"Research flow" user-facing diganti: ProjectDocket (deck, Lead stage), CommandPalette (label kind + placeholder), RelationGraph (legenda, panel, judul, deck), SeriesMap fallback, EditionFront, today, topic index & hub, NextUp label ("Up next"), error quickCapture. Dipertahankan sengaja: "Projects [PARA]" sbg label sumber data Notion (Colophon, baris Source, instruksi hub) & "project age" ResearchPulse (bermakna riset keseluruhan, bukan entitas Stage). Identifier internal (kind "project", ProjectDossier, CSS) tak diubah.
