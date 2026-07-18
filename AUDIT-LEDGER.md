# ✅ AUDIT COMPLETE — 13/13 kategori (A–M) selesai · laporan: AUDIT-REPORT.md

# AUDIT-LEDGER — audit UX/UI menyeluruh (dikelola oleh loop, satu kategori per iterasi)

Format backlog: `- [status] <ID> <judul>` · status: todo | in-progress | done | skipped
Temuan pakai Finding Format lengkap di bagian bawah, dikelompokkan per kategori.

---

## Context Summary (Iteration 0 — dimuat 11 Jul 2026)

- **Intent PRD (v0.2.0, 11 Jul 2026, `D:\WORKSPACE\AIS-OS\projects\pkm-riset-web\PRD.md`):**
  personal research dashboard satu-pengguna (penulis/peneliti individu, riset PKM) yang memvisualkan Notion
  PARA Dashboard real-time (ISR 60 s + webhook); 5 entitas inti (Topic/Reference/Stage/Action/
  Reflection) + Widget; tujuan eksplisit: single pane of glass, live sync ≤60 s, read & track
  write-back, PARA-native, **zero Notion dependency for build** (snapshot jaring pengaman),
  project-first-class, weekly digest (The Sunday Edition).
- **Design goal:** sistem "Forge" — Fraunces/Newsreader/JetBrains Mono, estetika editorial koran,
  paper grain, tema dim/light, penomoran romawi & section eyebrow.
- **Stack terkonfirmasi vs kode:** Next.js 16.2.10 + React 19.2.4 + TS ✓ (package.json);
  `@xyflow/react`, `marked`, `highlight.js` ✓; Notion via raw fetch (bukan @notionhq/client) ✓.
  **Drift kecil:** package.json masih `"version": "0.1.0"` sementara PRD sudah 0.2.0.
- **Prior work:** `POLISH-LEDGER.md` MISSION COMPLETE 18/18 (P1.1–P3.5) — kontras dim/light
  sudah diaudit-eksak WCAG, hover tanpa layout shift, focus-visible SeriesMap/filter, masthead
  mobile, print stylesheet, font loading split, React Flow code-split terverifikasi. Kategori C/E/K
  wajib re-verifikasi klaim `done` yang mencurigakan, bukan mengulang dari nol.
- **Catatan provenance:** prompt misi ini menyebut konsep dari generasi PRD lama ("This Week",
  relabeling PARA→istilah riset sebagai goal). PRD v0.2.0 adalah otoritas; konsep lama diperiksa
  di kategori A/G sebagai kemungkinan sisa terminologi, bukan sebagai requirement.
- **Tooling visual:** sesi ini punya preview tools (dev server + snapshot/inspect/screenshot).
  Kategori visual (C, D, E, F, H, I) boleh render nyata; bila iterasi berjalan tanpa render,
  tandai `[static review only — not visually verified]` per temuan.

---

## ⚠️ HAZARD — source berubah saat audit berjalan (dicatat iterasi 5, 11 Jul 2026)

Working tree dimodifikasi oleh **proses/sesi lain** selama audit ini berjalan (bukan oleh loop
audit — loop ini hanya menyentuh AUDIT-LEDGER.md). Bukti:
- `components/Masthead.tsx` yang dibaca saat kategori B TIDAK punya MobileNav; saat kategori E
  SUDAH punya (import + `<MobileNav />` + komentar berubah).
- `git status` iterasi 5: `M app/globals.css`, `M app/layout.tsx`, `M components/Masthead.tsx`,
  `?? components/MobileNav.tsx`, `?? UPGRADE-WIDGETS-FIX.md` — tak satu pun ada di git status
  awal sesi (yang hanya `M CLAUDE.md`, `M UPGRADE-PROJECTS.md`). Belum di-commit (git log berhenti
  di audit(4)).
- Glob `components/*.tsx` naik 31→32 file (MobileNav muncul) di tengah sesi.

**Dampak:** misi ini mengandaikan source BEKU (audit-only, satu kategori/iterasi). Asumsi itu
gugur. Temuan bisa usang seketika (D.2 SUDAH terbukti usang — lihat koreksi di bawah). Melanjutkan
audit di atas tree yang berubah = boros token + temuan tak tepercaya.

**Loop DIHENTIKAN menunggu keputusan user** (opsi: (a) selesaikan/commit dulu kerja lain lalu
audit tree stabil; (b) audit di git worktree terpisah yang dipin ke commit tertentu/beku; (c)
lanjut sadar-risiko, temuan = snapshot bergerak). Kategori E ditandai in-progress; E.1 (kontras)
tetap valid karena token/usage-nya tak tersentuh perubahan itu.

### ✅ RESOLUSI HAZARD (iterasi 6, 11 Jul 2026)
User memilih opsi (a): kerja lain diselesaikan & di-commit. Tree kini STABIL & bersih di
`8a7299f` (F5). Reflog memastikan kerja itu = seri **F1–F5d** (F1 nav hamburger/viewport, F2–F4
grid Activity/clock/simetri, F5–F5d redesign deck 3-zona + widget Weather baru + auto-refresh),
di-commit DI ATAS audit(5) saya, lalu `git pull origin master` (merge). Commit audit(1)–(5) tetap
di ancestry master; AUDIT-LEDGER.md utuh. Audit dilanjutkan pada kode terkini.

**⚠️ REKONSILIASI DIPERLUKAN — temuan A–D dibuat SEBELUM seri F.** Yang terdampak & status:
- **D.2** — USANG (MobileNav = F1). Sudah dikoreksi.
- **D.3** — SEBAGIAN teratasi: `.mobile-nav-panel a` kini `min-height:44px` (globals.css:216).
  Concern target-sentuh kecil lain (facet/hub-due/filter) MASIH perlu re-cek.
- **D.1** — F1 pakai breakpoint ≤768px untuk nav; re-cek apakah seri F mengkonsolidasi atau
  MENAMBAH breakpoint deck baru (Weather/3-zona).
- **A.4** — hitungan komponen makin meleset (MobileNav + Weather widget baru ditambah).
- **C.1/C.2/C.3** — struktural (spacing scale, token --rust-green mati, drop-cap); token
  terverifikasi TAK berubah → tetap valid meski deck diredesign.
- **A.1/A.2** — struktural (snapshot kosong, year hardcode); tak tersentuh seri F → tetap valid.
Rekonsiliasi tuntas dilakukan di pass kompilasi AUDIT-REPORT.md (re-cek terarah, bukan ulang penuh).

---

## Backlog Kategori

- [done] A — PRD Compliance & Gap Analysis → temuan A.1–A.4 (+ verifikasi kepatuhan, lihat bawah)
- [done] B — Information Architecture & Navigation → temuan B.1–B.4
- [done] C — Visual Design System Consistency → temuan C.1–C.3
- [done] D — Responsive & Mobile UX → temuan D.1–D.3 (⚠️ D.2 USANG — lihat koreksi, MobileNav F1)
- [done] E — Accessibility (WCAG 2.1 AA) → temuan E.1–E.2 (dilanjutkan & selesai iterasi 6)
- [done] F — Interaction Design & Motion → temuan F.1
- [done] G — Content Strategy & Microcopy (Bilingual ID/EN) → temuan G.1–G.2
- [done] H — Empty / Loading / Error / Edge States → temuan H.1–H.2
- [done] I — Data Visualization Clarity → temuan I.1
- [done] J — Onboarding & First-Run Discoverability → temuan J.1–J.2
- [done] K — Performance & Perceived-Performance Signals → temuan K.1–K.2
- [done] L — Cross-Page Coherence → temuan L.1–L.3
- [done] M — Print / Export / Sharing → temuan M.1–M.2

**✅ SEMUA KATEGORI SELESAI (A–M). Siap kompilasi AUDIT-REPORT.md.**

## Catatan lintas-kategori (ditemukan di luar scope iterasi, JANGAN investigasi sekarang)

- [done] G-note-1 Microcopy Inggris di Hero → ditangani di kategori G (chrome konsisten Inggris,
  bukan inkonsistensi ID/EN; isu sebenarnya = Stage/Project/flow, lihat G.1).

---

# Temuan

## A — PRD Compliance & Gap Analysis

### A.1 Snapshot safety net kosong — tujuan "Zero Notion Dependency for Build" tidak terpenuhi secara praktis
- **STATUS: ✅ RESOLVED (11 Jul 2026, pasca-audit).** (1) Snapshot terisi via otomasi
  `sync: update data Notion otomatis` (~300 KB); (2) TETAPI insiden 10:14 UTC membuktikan
  risiko baru: sync otomatis MENIMPA snapshot sehat dgn hasil semua-kosong saat Notion gagal
  (fetchNotion fail-soft ke []) dan ter-push. Ditutup dgn guard di scripts/sync-notion.mts:
  hasil semua-kosong → batal tulis + exit 1 (override sadar `SYNC_ALLOW_EMPTY=1`), commit
  44c7aca. Rekomendasi (3) banner/warning snapshot basi masih terbuka (lihat P9/J.1).
- Severity: High
- Location: `data/snapshot.json` (144 byte) · `lib/data.ts:19-41` (fromSnapshotOrLive)
- PRD alignment: **Kontradiksi** dengan Tujuan #5 (§1.1) "build & dev tetap jalan walau Notion
  down" dan §3.3 "Fallback: data/snapshot.json dari npm run sync".
- Evidence: isi file = `{"generatedAt":"2026-07-10T11:44:00.363Z","topics":[],"references":[],
  "stages":[],"actions":[],"reflections":[]}` — semua array kosong. Mekanisme fallback di
  lib/data.ts benar-benar ada dan dipakai (line 35: catch → snapshot), tapi jaring pengamannya
  tidak menangkap apa pun: bila Notion API gagal, seluruh situs render kosong (hero fallback
  `stages[0]` pun undefined).
- Why it matters: satu-satunya mitigasi downtime/rate-limit Notion yang dijanjikan PRD saat ini
  non-fungsional. Untuk pengguna harian (pengguna mengecek dasbor sebelum kerja riset), Notion
  hiccup = dasbor kosong tanpa penjelasan.
- Recommendation: (1) jalankan `npm run sync` dengan data nyata dan commit hasilnya; (2) tambah
  langkah sync di CI/pre-deploy atau jadwal berkala; (3) pertimbangkan warning build-time atau
  banner UI bila snapshot kosong/berumur >N hari, supaya kegagalan jaring pengaman terlihat,
  bukan diam-diam.
- Effort estimate: XS (jalankan sync + commit) — S bila plus otomatisasi CI
- Impact estimate: High

### A.2 Tahun referensi hardcoded 2024 — data faktual salah di UI
- Severity: Medium
- Location: `lib/notion.ts:303` (`year: 2024`)
- PRD alignment: **Diakui PRD sendiri** sebagai Known Limitation §16.7 — jadi selaras-terdokumentasi
  tapi tetap cacat produk yang tampil ke pengguna.
- Evidence: setiap Reference dipetakan `year: 2024` tanpa membaca properti Notion apa pun.
  Tahun tampil di kartu referensi/reader; sekarang 2026 — semua referensi tampak berumur 2 tahun
  dan seragam palsu.
- Why it matters: dasbor riset menampilkan metadata sitasi; tahun palsu merusak
  kredibilitas "publication-grade" dan bisa menyesatkan saat menyusun daftar pustaka.
- Recommendation: tambah properti `Year` (number) di Notes [PARA] dan parse di notion.ts dengan
  fallback `new Date(addedDate).getFullYear()`; sembunyikan tahun bila tak ada nilai (pola
  fail-soft yang sama dengan deadline/priority/outcome).
- Effort estimate: S
- Impact estimate: Medium

### A.3 Versi package.json (0.1.0) tertinggal dari PRD (0.2.0)
- Severity: Low
- Location: `package.json:3` vs PRD §15 Upgrade Log
- PRD alignment: Drift dokumentasi ↔ kode.
- Evidence: PRD mencatat rilis 0.2.0 (11 Jul 2026, P1–P4 + E1–E3, cocok dengan git log d60bce9
  dst.); package.json masih `"version": "0.1.0"`.
- Why it matters: kecil, tapi versi adalah jangkar audit/rollback; dua sumber kebenaran yang
  tidak sinkron menumbuhkan drift lebih besar.
- Recommendation: bump `version` ke `0.2.0` dan jadikan bagian checklist rilis (update PRD +
  package.json bersamaan).
- Effort estimate: XS
- Impact estimate: Low

### A.4 Inventori komponen PRD salah hitung: tertulis 29 (16 server/13 client), aktual 31 file
- Severity: Low
- Location: PRD §5.1–§5.2 vs `components/*.tsx` (31 file)
- PRD alignment: Drift dokumentasi — tabel PRD sendiri mendaftar 31 baris komponen, tapi
  ringkasannya menulis "29 total" dan rasio 16/13.
- Evidence: glob `components/*.tsx` = 31 file; semua 31 memang terdaftar di tabel §5.1
  (tidak ada komponen tak-terdokumentasi ataupun komponen-hantu), hanya angka agregatnya keliru.
- Why it matters: angka ringkasan dipakai untuk klaim performa ("16/29 server = minimal client
  JS", §14) — basis klaim jadi tidak akurat.
- Recommendation: koreksi §5.2 dan §14 ke hitungan riil (31 total; hitung ulang rasio
  server/client dari keberadaan `"use client"`).
- Effort estimate: XS
- Impact estimate: Low

### A — Verifikasi kepatuhan (tidak jadi temuan; bukti kesesuaian PRD ↔ kode)
- **Rute 13/13 cocok** dengan Route Map §4.1: `/`, `/today`, `/tasks`, `/shelf`, `/topic`,
  `/topic/[id]`, `/stage/[id]`, `/reference/[id]`, `/edition`, `/feed.xml`, `sitemap.ts`,
  `robots.ts`, `/api/notion-webhook`, `/api/search-index` — semua ada di `app/`.
- **6 Server Actions** persis sesuai §6.2: setActionStatus, setStageStatus, setReferenceProgress,
  quickCapture, addPageComment, markReferenceRead (`app/actions.ts`).
- **ISR `revalidate = 60`** ada di seluruh 9 page.tsx sesuai §3.3.
- **Logika Current Stage §6.1** terimplementasi persis: `ongoing ?? stages.find(Planned) ??
  stages[0]` (`app/page.tsx:61`).
- **Widget deck fail-soft** sesuai §6.4 (`lib/data.ts:742` — sengaja tanpa fallback snapshot).
- **Scripts §7** (sync-notion.mts, publish.mts, createProjectStages.js, fillNotionProps.js) semua ada.
- **Year hardcode & stage properties manual** sudah jujur tercatat di Known Limitations PRD —
  tidak ada scope-creep tersembunyi yang terdeteksi: fitur v0.2.0 di kode (Docket, Dossier,
  Edition, velocity, search-index) semuanya terdokumentasi di PRD.
- **Konsep PRD-lama dari prompt misi** ("This Week"): tidak ada di PRD v0.2.0 maupun kode sebagai
  section tersendiri — perannya diserap oleh The Sunday Edition (§6.8). Bukan gap.

---

## B — Information Architecture & Navigation

### B.1 Nav bar mencampur route-halaman dan anchor-beranda tanpa pembeda visual
- Severity: Medium
- Location: `components/Masthead.tsx:70-83` (primary-nav)
- PRD alignment: Tak dibahas eksplisit PRD; §4.1 Route Map memisahkan halaman nyata dari section
  beranda, tapi UI menyatukannya jadi satu baris datar.
- Evidence: 9 tautan berurutan tanpa pemisah — 5 route nyata (Today, Areas `/topic`, Work Board
  `/tasks`, Shelf, Edition) berbaur dengan 4 anchor beranda (Library `/#library`, Research Map
  `/#series`, Read `/#chapter`, Notes `/#discussion`). Keempat anchor terverifikasi benar-benar
  ada di beranda (LibrarySection.tsx:35, SeriesMap.tsx:101, ChapterReader.tsx:351,
  Marginalia.tsx:72) — jadi berfungsi, tapi dari sub-halaman (mis. `/tasks`) klik "Research Map"
  melompat ke beranda lalu scroll: perilaku berbeda dari tautan halaman, tanpa isyarat visual.
- Why it matters: pengguna tak bisa memprediksi apakah sebuah item berpindah halaman atau
  menggulir dalam halaman. Prinsip "recognition over recall" + konsistensi Nielsen. Untuk pengguna
  yang memakai ini harian, model mental navigasi jadi kabur.
- Recommendation: kelompokkan secara visual — pisahkan grup "Halaman" (Today/Areas/Work Board/
  Shelf/Edition) dari grup "Di beranda" (Library/Map/Read/Notes) dengan separator/ornamen `/`
  yang sudah dipakai di masthead-meta, atau beri anchor beranda gaya berbeda (mis. prefiks `§`).
  Alternatif: sembunyikan anchor beranda saat tidak di `/`.
- Effort estimate: S (CSS + sedikit markup)
- Impact estimate: Medium

### B.2 Nav Masthead ↔ Colophon tidak konsisten; halaman nyata hilang dari footer, RSS hanya di footer
- Severity: Low
- Location: `components/Masthead.tsx:70-83` vs `components/Colophon.tsx:26-33`
- PRD alignment: Tak dibahas; §12 menyebut RSS auto-discovery via `<link>` tapi bukan penempatan
  nav.
- Evidence: footer "Navigation" hanya memuat The Sunday Edition, Reference Library, Research Map,
  Notes, dan RSS. Empat route nyata (Today, Areas, Work Board, Shelf) yang ada di masthead TIDAK
  ada di footer. Sebaliknya RSS ("The Wire") HANYA muncul di footer — tak terjangkau dari
  masthead maupun beranda.
- Why it matters: footer biasanya jadi peta situs cadangan; ketidakcocokan bikin pengguna ragu
  apakah sudah melihat semua bagian. RSS praktis tersembunyi.
- Recommendation: selaraskan daftar footer dengan route nyata (tambah Today/Areas/Work Board/
  Shelf), atau ubah judul footer jadi "Highlights" agar tak menyiratkan kelengkapan. Pertimbangkan
  ikon RSS kecil di masthead-meta.
- Effort estimate: XS
- Impact estimate: Low

### B.3 Reader (Reference & Stage) menampilkan Topic/Area induk sebagai teks non-klik — navigasi ke atas buntu & asimetris
- Severity: Medium
- Location: `app/reference/[id]/page.tsx:70-74` (eyebrow), `components/ChapterReader.tsx`
  (prop `eyebrow: string[]` dirender sebagai teks), homepage `app/page.tsx:114-118`
- PRD alignment: Tak dibahas; §2 model data menegaskan relasi Topic↔Reference↔Stage, tapi UI
  reader tak mengekspos relasi itu sebagai tautan.
- Evidence: reference reader menaruh `topicNames[0]` sebagai eyebrow (teks biasa). ChapterReader
  menerima `eyebrow` sebagai array string, jadi baik reference maupun stage TIDAK punya tautan
  ke Area induknya. Bandingkan arah sebaliknya yang mulus: `topic/[id]` → link ke stage
  (topic/[id]/page.tsx:139) dan ke Work Board (:192). Jadi Topic→Stage bisa diklik, tapi
  Reference→Topic / Stage→Topic tidak — navigasi hanya satu arah menurun.
- Why it matters: memutus loop navigasi PARA. Dari sebuah referensi, pengguna tak bisa melompat ke
  Area untuk melihat referensi/tugas serumpun — harus mundur manual. Melemahkan janji
  "single pane of glass" yang saling terhubung.
- Recommendation: jadikan eyebrow pertama (nama Area) sebuah `<Link href={/topic/${id}}>` di
  reference & stage reader. Butuh meneruskan `topicId` (bukan hanya nama) ke ChapterReader, atau
  render breadcrumb tautan terpisah di atas ChapterReader (mengikuti pola "← All areas" di
  topic/[id]/page.tsx:223).
- Effort estimate: S
- Impact estimate: Medium

### B.4 Beranda adalah mega-scroll yang menanam reader stage-berjalan penuh — wayfinding bergantung berat pada anchor
- Severity: Needs-confirmation
- Location: `app/page.tsx:88-144` (10 section berturut termasuk ChapterReader penuh + Marginalia)
- PRD alignment: **Selaras** — §4.2 memang mendaftar Chapter Reader & Marginalia sebagai bagian
  Home; ini desain sengaja, bukan bug.
- Evidence: beranda merender Hero → WidgetDeck → ResearchPulse → Library → ProjectDocket →
  SeriesMap → RelationGraph → ChapterReader (konten markdown stage penuh) → NextUp → Marginalia.
  ChapterReader beranda memuat seluruh isi stage berjalan (app/page.tsx:113-128), menduplikasi
  pengalaman `/stage/[id]` di dalam beranda.
- Why it matters: halaman sangat panjang; tanpa 4 anchor nav, menemukan section tertentu berarti
  scroll panjang. Karena beranda menggandakan reader stage, ada pula pertanyaan
  kanonikalitas/duplikasi konten (SEO & "di mana sebenarnya saya membaca ini"). Perlu observasi
  render nyata untuk menilai apakah friksinya material. `[static review only — not visually verified]`
- Why it matters (lanjut): masuk daftar sebagai needs-confirmation, bukan klaim pasti.
- Recommendation: verifikasi panjang render di kategori D (responsive) & I. Bila material,
  pertimbangkan meringkas ChapterReader beranda jadi teaser + CTA "baca di /stage/[id]"
  ketimbang menanam konten penuh, menyelesaikan duplikasi sekaligus.
- Effort estimate: M (bila diubah)
- Impact estimate: Needs-confirmation

### B — Verifikasi (bukan temuan)
- Keempat anchor beranda VALID (bukan tautan mati): #library, #series, #chapter, #discussion
  semua punya elemen target di beranda.
- Work Board **discoverable** di masthead ("Work Board" → /tasks) dan dari topic/[id] & today.
- Command Palette (⌘K) menyediakan jalur navigasi alternatif ke semua reference/stage/topic/task
  (Masthead.tsx:26-55) — mitigasi kuat untuk kepadatan nav.
- Tidak ada halaman yatim: semua 9 route saling terhubung; `/shelf` reachable dari nav.

---

## C — Visual Design System Consistency

### C.1 Tidak ada skala spacing (spacing scale token) — ritme antar-section mengandalkan angka px manual
- Severity: Medium
- Location: `app/globals.css` menyeluruh (0 token `--space/--gap/--sp/--pad`; grep nihil)
- PRD alignment: Tak dibahas; §8 mendeskripsikan tipografi & warna sebagai sistem tapi tak
  menyebut skala spacing.
- Evidence: seluruh padding/margin/gap adalah angka px langsung (mis. board-grid gap 40→24px,
  library padding-bottom 32→64px, section rhythm dituning tangan "~144-176px" di POLISH-LEDGER
  P1.1). Tidak ada `--space-1..n` atau basis 4/8px. Font & warna DIsentralisasi via token, spacing
  TIDAK — asimetri dalam sistem yang sama.
- Why it matters: tanpa skala, konsistensi vertikal rhythm rapuh — setiap section baru berisiko
  menyimpang dan harus dicocokkan manual (persis yang terjadi di P1.1). Melemahkan bar
  "publication-grade" yang bertumpu pada ritme tipografi konsisten. Ini debt struktural, bukan
  bug tampak-mata.
- Recommendation: perkenalkan skala 8px `--space-1:8px … --space-8:64px` (+ `--section-gap`) di
  `:root`, refactor bertahap nilai section-level ke token. Tak perlu sekaligus; mulai dari padding
  antar-section utama.
- Effort estimate: M (refactor bertahap) — L bila menyeluruh
- Impact estimate: Medium

### C.2 Token warna mati `--rust-green` — didefinisikan di 3 blok tema, direferensikan 0×
- Severity: Low
- Location: `app/globals.css:17, 39, 2542` (definisi light/dim/print) — 0 pemakaian
- PRD alignment: Tak dibahas; §8.3 menyebut palet tapi tak merinci token.
- Evidence: `var(--rust-green)` nihil di globals.css maupun seluruh TSX. Peran "hijau positif/done"
  sepenuhnya dipegang `--sage` (progress done, checklist, node done, board done). `--rust-green`
  murni token yatim.
- Why it matters: token mati membingungkan pemelihara (mengira ada dua hijau bermakna) dan
  menambah permukaan pemeliharaan tema (tiap blok tema mengangkut nilai tak terpakai).
- Recommendation: hapus `--rust-green` dari ketiga blok tema. Bila dimaksudkan untuk pembeda masa
  depan (mis. delta positif di velocity), dokumentasikan niatnya atau pakai sekarang.
- Effort estimate: XS
- Impact estimate: Low

### C.3 Drop cap tak seragam antar-konteks: padding-right 8px (reader) vs 10px (edition)
- Severity: Low
- Location: `app/globals.css:1185` (.chapter-body …::first-letter) vs `:3676`
  (.edition-lead-deck::first-letter)
- PRD alignment: Tak dibahas; §8.3 menyebut estetika editorial (drop cap implisit).
- Evidence: dua definisi drop cap identik dalam segala hal (64px, weight 700, opsz 144, accent,
  line-height 0.85) KECUALI padding kanan: reader `6px 8px 0 0`, edition `6px 10px 0 0`. Selisih
  2px pada jarak drop-cap ke teks.
- Why it matters: pada bar bespoke, dua drop cap yang seharusnya "elemen sama" harus identik;
  selisih 2px bikin edition sedikit lebih longgar. Kandidat token drop-cap bersama.
- Recommendation: ekstrak ke class utilitas `.drop-cap` atau custom property bersama, pakai di
  kedua tempat. Pilih satu nilai (8px atau 10px) konsisten.
- Effort estimate: XS
- Impact estimate: Low

### C — Verifikasi (bukan temuan / re-cek klaim POLISH-LEDGER)
- **Disiplin font kuat:** SEMUA font-family lewat 3 token (--serif-display/--serif-body/--mono);
  nol nama font mentah di aturan. Sesuai §8.1.
- **Semantik warna bersih:** `--sage`=sukses/done, `--rust-red`=error/late, `--accent`=brand.
  "Dua merah" (accent vs rust-red) & "dua hijau" (sage vs rust-green) AWALNYA tampak redundan,
  tapi accent(brand) vs rust-red(alert) sah berbeda peran — BUKAN redundansi. Hanya rust-green
  yang benar-benar mati (→ C.2).
- **Drop-cap nesting ter-guard:** callout/toggle first-letter di-reset `inherit`
  (globals.css:1863-1866) — tak ada drop-cap ganda di dalam directive.
- **Re-cek P1.2 (hover tanpa layout shift): SAHIH.** Satu-satunya sisa negative-margin
  (`margin-left:-20px`, :1903) adalah offset STATIS untuk task-list checkbox markdown, bukan
  state hover — bukan regresi.
- **Re-cek P1.6/P1.7 (kontras): token bertanda audit** (ink-3 5.10/5.35, bg-code digelapkan) hadir
  di :9,:28,:31 — akan diuji-hitung ulang di kategori E, bukan dipercaya buta.

---

## D — Responsive & Mobile UX

> Catatan tooling: snapshot.json kosong (lihat A.1) → menjalankan dev server tak merender konten
> bermakna untuk uji lebar layar. Kategori ini audit CSS media-query statis + re-cek klaim P2.x.
> Temuan bertanda `[static review only — not visually verified]`.

### D.1 Sistem breakpoint terfragmentasi lintas-generasi — 880 vs 900 & 720 vs 768 memicu reflow bertahap
- Severity: Medium
- Location: `app/globals.css` — media queries di :312(640), :340/720/900(core), :2722/2909/3021/3373/
  3732/3743(880, edition/docket), :3317/3327/3338(1024/768/480, widget deck), :3024(560)
- PRD alignment: Tak dibahas; PRD tak menetapkan skala breakpoint.
- Evidence: delapan breakpoint berbeda dipakai — 480, 560, 640, 720, 768, 880, 900, 1024. Inti
  situs (lama) pakai 720/900; komponen deck (DeckActivity/DeckClock, :3317-3346) pakai set
  1024/768/480; edition & docket (:2722 dst.) pakai 880. **880 vs 900 hanya beda 20px**: dalam
  pita 881–900px sebagian komponen sudah collapse, sisanya belum → tata letak "patah setengah".
  Sama untuk 720 vs 768.
- Why it matters: reflow bertahap terlihat janky saat resize / di device yang jatuh tepat di pita
  sempit itu (mis. tablet potret 768–800px). Melemahkan kesan "bespoke". Ini konsekuensi kode
  ditulis lintas generasi (v0.1 core vs v0.2 deck/edition) tanpa token breakpoint bersama.
  `[static review only — not visually verified]`
- Recommendation: konsolidasikan ke 3–4 breakpoint kanonik (mis. 480/768/1024 atau 480/720/1024),
  ganti 880→900 dan 768→720 (atau sebaliknya) agar seragam. Idealnya via custom-media/dokumentasi
  di §8 PRD.
- Effort estimate: M
- Impact estimate: Medium

### D.2 Nav mobile (≤480px) membengkak jadi 5 tautan `nav-key` — regresi dari desain P2.1 (2 item), risiko overflow di 375px
- Severity: Medium
- Location: `components/Masthead.tsx:72,74,75,76,77` (nav-key) + `app/globals.css:1785-1789`
- PRD alignment: Tak dibahas; POLISH-LEDGER P2.1 menetapkan mobile nav = "Area + Work Board"
  (2 halaman nyata). Kode SEKARANG bertentangan dengan catatan P2.1 itu.
- Evidence: di ≤480px aturan `.primary-nav a { display:none } / a.nav-key { display:inline }`
  menyisakan semua item ber-class `nav-key`. Terhitung dari Masthead: Today, Areas, Work Board,
  Shelf, Edition = **5 tautan** (bukan 2). "Work Board" sendiri sudah lebar; 5 tautan teks + tombol
  ⌘K + ThemeToggle pada bar 375px sangat mungkin wrap/overflow horizontal. Tampak Shelf/Edition/
  Today mendapat `nav-key` di kerja E-series belakangan, menganulir keputusan sempit P2.1 tanpa
  meninjau ulang muat-tidaknya. Regresi terhadap desain terkonfirmasi dari kode; dampak overflow
  `[static review only — not visually verified]`.
- Why it matters: overflow nav = horizontal scroll atau tombol tertekan di layar terkecil —
  persis skenario mobile-first yang P2.1 coba lindungi. Untuk pengguna yang cek dasbor dari ponsel,
  header berantakan langsung terasa.
- Recommendation: kembalikan ke 2–3 nav-key prioritas (mis. Today + Work Board + Areas), sisanya
  dijangkau via ⌘K (yang sudah mengindeks semua). Atau perkenalkan tombol menu ringkas. Tetapkan
  aturan "maks N nav-key" agar penambahan halaman baru tak diam-diam membengkakkan nav mobile.
- Effort estimate: XS (kurangi class nav-key) — S (menu)
- Impact estimate: Medium

### D.3 Tak ada penegakan ukuran target sentuh minimum (44px) — elemen mono interaktif kecil di sentuh
- Severity: Needs-confirmation
- Location: `app/globals.css:1779-1782` (pointer:coarse hanya menetralkan hover), + elemen mono
  kecil mis. `.facet-value` 11px (:2421), `.hub-task-due` 10.5px (:2483), `.board-focus-due` 12px
  (:2177), tombol `.filter`
- PRD alignment: Tak dibahas; menyentuh §13/§14 secara tak langsung tapi tak diatur.
- Evidence: satu-satunya blok `pointer: coarse` hanya mematikan latar hover; tak ada aturan
  `min-height/min-width: 44px` atau padding sentuh untuk elemen interaktif. Banyak kontrol memakai
  mono 10–12px. WCAG 2.5.5 (Target Size) menyarankan ≥44×44px. Perlu verifikasi render untuk
  memastikan mana yang benar-benar di bawah ambang (beberapa mungkin sudah dibungkus li/tombol
  lebih besar). `[static review only — not visually verified]`
- Why it matters: target sentuh mungil bikin toggle task/filter meleset di ponsel — friksi harian
  di perangkat sentuh.
- Recommendation: tambah blok `@media (pointer: coarse)` yang memberi `min-height:44px` +
  padding pada `.filter`, `.nav-key`, checkbox task, dan tautan meta interaktif. Verifikasi
  aktual di kategori E (bersama audit keyboard/focus) atau render device-emulation.
- Effort estimate: S
- Impact estimate: Needs-confirmation

### ⚠️ KOREKSI D.2 (iterasi 5) — SUDAH USANG, di-superseded oleh MobileNav (F1)
Saat kategori E, ditemukan `components/MobileNav.tsx` (baru, untracked) = tombol hamburger untuk
≤768px yang memindahkan SEMUA link nav ke panel dropdown (`.mobile-nav-panel`), sudah di-wire ke
Masthead (`<MobileNav />` :84) dengan `.mobile-nav { display:block }` di ≤768px (globals.css:228).
Ini menyelesaikan tepat risiko overflow yang D.2 laporkan. **D.2 tidak lagi berlaku** pada state
kode terkini. (D.1 breakpoint & D.3 target-sentuh masih relevan.) Dicatat sebagai pelajaran: audit
di atas tree yang berubah menghasilkan temuan usang — lihat HAZARD.

### D — Verifikasi (bukan temuan / re-cek P2.x)
- **Re-cek P2.3 SAHIH:** `.relgraph-canvas` desktop 520px (:1932), ≤720px `clamp(420px,62vh,560px)`
  (:2111) + `touch-action` untuk scroll (:2117). Tinggi kanvas graph mobile tertangani.
- **Re-cek P2.2:** board-grid & area-summary punya aturan 1-kolom/2-kolom di 900/720 (:1927,:2355);
  hero-meta `1fr 1fr` di ≤480 (:1788). Collapse grid dasar ada.
- **SeriesMap** pakai `.prereq-svg` (SVG viewBox, skala otomatis) — bukan tinggi px tetap, aman di
  kecil (dikonfirmasi lebih lanjut di kategori I).
- Nav ≤480 menyembunyikan anchor beranda (Library/Map/Read/Notes) — dapat diterima (section
  terjangkau via scroll); isu bukan penyembunyian itu, melainkan jumlah nav-key yang tersisa (D.2).

---

## E — Accessibility (WCAG 2.1 AA) — PARSIAL (dihentikan oleh HAZARD, iterasi 5)

### E.1 `--sage` (4.38:1) & `--gold` (3.33:1) sebagai warna TEKS di light mode gagal WCAG AA
- Severity: Medium
- Location: `--sage` sbg teks: globals.css:325(.cmdk-kind.area), :575(.aside-tag.published),
  :947(.chapter-list-items li.done .ch-state), :1113(.mark-done-btn.done), :1743(.celebration-save
  .saved), :2210(.board-focus.done eyebrow), :2526(.hub-task-state.done). `--gold` sbg teks:
  :323(.cmdk-kind.reference), :2234/:2359(board/task due today·soon), :1961-1962(.star-btn).
- PRD alignment: Tak dibahas eksplisit; melampaui klaim §13/§14. POLISH-LEDGER P1.6/P1.7 HANYA
  mengaudit ink-3, accent, bg-code — sage & gold sbg teks TIDAK diperiksa. Ini gap audit prior.
- Evidence: dihitung eksak (WCAG relative luminance, script /tmp/contrast.mjs):
  `sage light #5d7440 on bg #f3ebd9 = 4.38:1` (gagal AA teks normal <4.5), `gold light #a87714
  on bg = 3.33:1` (gagal AA, hanya lolos AA-large / kontras komponen UI 3:1). Keduanya dipakai
  pada label mono kecil (10–12px) — kasus terburuk keterbacaan. **Dim mode AMAN** (sage 7.66,
  gold 8.25). Masalah khusus light mode.
- Why it matters: status "done"/"due" berwarna sage/gold jadi sulit dibaca di tema terang —
  justru info yang paling sering dipindai pengguna (mana tugas selesai, mana due). Gagal WCAG 2.1 AA
  1.4.3.
- Recommendation: gelapkan varian light: `--sage` → ~`#4d6334` (≈4.6:1) atau sediakan token teks
  terpisah `--sage-ink`/`--gold-ink` khusus light; ATAU jangan pakai sbg-warna itu untuk teks
  kecil (pakai ikon + ink-2). Verifikasi ulang dengan script yang sama.
- Effort estimate: S
- Impact estimate: Medium

### E.2 Kontrol nav mobile F1 (`.nav-burger`, `.mobile-nav-panel a`) tak punya focus-visible berbrand — inkonsisten dgn P1.5
- Severity: Low
- Location: `components/MobileNav.tsx` + `app/globals.css:178-223` (nav-burger & panel) — nihil
  aturan `:focus-visible`
- PRD alignment: Tak dibahas; POLISH-LEDGER P1.5 menetapkan pola focus-visible berbrand
  (`outline: 2px solid var(--accent)`) untuk semua kontrol interaktif — F1 (belakangan) tak ikut.
- Evidence: `.nav-burger` (tombol hamburger, kontrol nav utama di ≤768px) & tautan
  `.mobile-nav-panel a` tak punya `:focus-visible`. `outline:none` di :283 TERBUKTI hanya
  men-scope `.cmdk-input`, BUKAN reset global — jadi keduanya masih dapat outline UA default
  (fokus tetap TERLIHAT, bukan kegagalan WCAG 2.4.7). Tapi tak konsisten: filter, node SeriesMap,
  reader-seg, stage-status, ref-hide semua pakai ring accent berbrand (:663,:853,:1155,:2576,:2619).
- Why it matters: pengguna keyboard di mobile/tablet mendapat ring browser generik pada kontrol
  nav terpenting, sementara sisa situs konsisten berbrand — cacat kohesi kecil, bukan blokir.
- Recommendation: tambah `.nav-burger:focus-visible, .mobile-nav-panel a:focus-visible { outline:
  2px solid var(--accent); outline-offset: 2px; }` mengikuti pola P1.5.
- Effort estimate: XS
- Impact estimate: Low

### E — Verifikasi (bukan temuan / re-cek klaim + state F-series)
- **Re-cek P1.6/P1.7 SAHIH (dihitung eksak):** ink-3 light 5.10/5.47/4.52, ink-3 dim 5.35/4.94,
  accent light 7.58, accent dim 8.01, ink-2 8.23/8.24 — semua lolos AA (script /tmp/contrast.mjs).
- **prefers-reduced-motion KUAT:** ada catch-all global `*,*::before,*::after {animation-duration:
  0.01ms; transition-duration:0.01ms}` (globals.css:1827) + guard view-transition (:1833) + guard
  scroll-behavior. Menutup SEMUA animasi termasuk yang baru dari seri F (deck) — hilangnya guard
  deck-flip spesifik (redesign F5) tak berdampak. Re-cek P3.4 aman.
- **Re-cek P1.5 SAHIH:** focus-visible berbrand hadir di .filter, node SeriesMap, reader-seg,
  stage-status-opt, ref-hide-btn. (Hanya kontrol F1 yang terlewat → E.2.)
- **ARIA MobileNav benar:** aria-expanded, aria-controls="mobile-nav-panel", aria-label
  dinamis buka/tutup (MobileNav.tsx:30-32).
- **Alt text:** kedua `<img>` komponen ber-alt (DeckProfile alt={label}, Shelf alt={book.title}).
  Gambar dari markdown Notion bergantung author (di luar kendali kode).
- **Target sentuh:** `.mobile-nav-panel a` eksplisit `min-height:44px` (:216) — F1 menutup
  sebagian D.3.

---

## F — Interaction Design & Motion

### F.1 `ScrollReveal` efektif no-op — kelas `.reveal` + `.reveal-in` dipasang bersamaan, transisi tak pernah main
- Severity: Medium
- Location: `components/ScrollReveal.tsx:27-29` vs `app/globals.css:2147-2158`
- PRD alignment: **Kontradiksi implementasi ↔ maksud.** ScrollReveal terdaftar sbg komponen
  polish (§5.1). Komentar kodenya sendiri (ScrollReveal.tsx:31) menjanjikan "animasi smooth saat
  scroll masuk viewport" — perilaku aktual tak memenuhinya.
- Evidence: `.reveal` = `opacity:0; transform:translateY(20px); transition:…0.65s` (:2147);
  `.reveal.reveal-in` = `opacity:1; transform:none` (:2155). Di mount, `all.forEach(el =>
  el.classList.add("reveal","reveal-in"))` menambahkan KEDUA kelas dalam satu tick sinkron →
  browser tak pernah merender frame dengan HANYA `.reveal` (state opacity:0), sehingga tak ada
  state awal untuk ditransisikan → **animasi 0.65s tak pernah terlihat**. IntersectionObserver
  setelahnya redundan (semua elemen sudah `reveal-in` + langsung di-unobserve). Konten memang
  tampil (baik untuk no-JS, sesuai P1.4), tapi micro-interaction editorial-nya mati diam-diam.
- Why it matters: pada bar "publication-grade/bespoke", reveal-on-scroll yang tak menyala =
  polish yang dijanjikan tapi absen; ATAU (jika sengaja dimatikan utk anti-jank) maka komponen
  + CSS + observer = ~40 baris kode mati yang menyesatkan pemelihara. Dua-duanya perlu tindakan.
- Recommendation: bila animasi DIINGINKAN — pasang `.reveal` saja di mount, tunda `.reveal-in`
  ke callback IntersectionObserver (atau `requestAnimationFrame` ganda untuk yang sudah di
  viewport) supaya ada frame awal opacity:0. Bila TIDAK diinginkan — hapus komponen ScrollReveal,
  CSS `.reveal*`, dan pemasangannya di 5 halaman (bersihkan dead motion). Putuskan salah satu.
- Effort estimate: S
- Impact estimate: Medium

### F — Verifikasi (bukan temuan / re-cek P1.3, P1.4, seri F)
- **Re-cek P1.3 SAHIH:** `pop` di-scope ke `.task-check.done[data-pop]` (:2323) — task Done dari
  data tak pop saat render awal, hanya toggle sesi ini.
- **reduced-motion menyeluruh:** catch-all global (:1827) mematikan SEMUA animasi/transisi;
  hero riseIn, statusPulse infinite, drawTick, pop semua ternetralkan. Aman.
- **statusPulse infinite** (2.6s, .hero-label::before) sengaja sbg indikator status "Ongoing" +
  guard reduced-motion (:2141) — motion disengaja, bukan aksidental.
- **Seri F (deck) tak menambah animasi tak-terjaga:** satu-satunya timer deck = DeckClock
  `setInterval 1000ms` (jam hidup, pergantian angka; tak ada flip animation lagi pasca-F5).
  DeckActivity/DeckBackground tanpa motion sendiri.
- **Catatan minor (bukan temuan terpisah):** hero riseIn (`both` fill) main tiap mount/navigasi
  — di dasbor yang sering dikunjungi terasa sedikit repetitif, tapi standar & ternetralkan
  reduced-motion. Dipantau di kategori K bila jadi isu perceived-perf.

---

## G — Content Strategy & Microcopy (Bilingual ID/EN)

### G.1 Satu entitas disebut "Stage" / "Project" / "research flow" bergantian — tak ada istilah tetap
- Severity: Medium
- Location: entitas `Stage` (⇄ Notion Projects [PARA]) dilabeli beda di: SeriesMap.tsx:107,219
  ("Stage prerequisites", "Stages"), Hero.tsx:69,103 ("Stage X of Y"), StageDossier ("Stage") —
  TAPI ProjectDocket.tsx:117,120,130 ("The projects…", "a project is the work", "Lead project"),
  CommandPalette.tsx:322 (placeholder "…projects…") & Masthead.tsx:35 (kind "project"), dan
  homepage ChapterReader eyebrow app/page.tsx:115 ("Research flow").
- PRD alignment: PRD §2 memang memetakan Stage⇄Projects, tapi itu istilah data-model; UI
  membocorkan KEDUA istilah ke pengguna tanpa mendamaikan. ProjectDocket bahkan mengontraskan
  "reference is a source; a project is the work" memakai "project" sementara sisa situs "Stage".
- Evidence: pengguna melihat "Stage 3 of 7" di Hero, lalu "Lead project" + "a project is the work"
  di Docket tepat di bawahnya, lalu "Research flow" di reader — tiga nama untuk hal yang sama di
  satu halaman beranda.
- Why it matters: "apakah Stage = Project?" jadi pertanyaan nyata bagi pengguna. Kohesi terminologi
  adalah inti bar "publication-grade". Melanggar konsistensi (Nielsen) & prinsip satu-konsep-
  satu-nama.
- Recommendation: pilih SATU istilah pengguna (disarankan "Stage" karena dominan di reader/map/
  hero) dan ganti semua "project" user-facing di ProjectDocket & placeholder palette → "stage".
  Atau, bila "project" disengaja untuk Docket, tambah satu kalimat glosarium ("Stages are the
  projects in your PARA dashboard"). Simpan "Projects [PARA]" hanya sebagai label sumber data.
- Effort estimate: S
- Impact estimate: Medium

### G.2 Sintaks quick-capture menerima token Indonesia (besok/lusa/#proyek) tapi UI tak menyuratkannya
- Severity: Low
- Location: `components/CommandPalette.tsx:47-48,76-81` (parsing "besok/lusa/hari ini") vs
  placeholder Inggris ":322 "Search references, projects, areas, tasks…"
- PRD alignment: §6.3 mendokumentasikan sintaks ini sbg fitur; UI tak mengeksposnya.
- Evidence: palette mem-parse tanggal Indonesia & `#proyek`, tapi satu-satunya teks bantu
  (placeholder) berbahasa Inggris dan tak menyebut `+ note`, `+ task`, `besok`, atau `#`.
  Kemampuan bilingual jadi tak terlihat — pengguna harus tahu sintaksnya dari luar UI.
- Why it matters: fitur kuat yang tersembunyi = jarang dipakai; sekaligus satu-satunya "pulau"
  Indonesia dalam chrome Inggris jadi tak terjembatani. (Beririsan dgn kategori J onboarding.)
- Recommendation: tambah baris petunjuk mini di panel palette (mis. "+task Judul besok #Area ·
  +note Judul") atau contekan sintaks saat input diketik `+`. Selaraskan bahasa contoh.
- Effort estimate: S
- Impact estimate: Low

### G — Verifikasi (bukan temuan)
- **Chrome UI konsisten Inggris** (nav, Colophon, caption board, hero, edition) — voice editorial
  "Forge" memang Inggris; BUKAN inkonsistensi ID/EN. Tak ada terjemahan literal janggal.
- **Bahasa Indonesia terbatas** pada: komentar kode (dev-facing, tak relevan UX) + parsing
  quick-capture (→ G.2) + brand-tag. Bukan campur-aduk visible.
- **Tak ada lorem/placeholder tertinggal** di string user-facing yang ditinjau.
- **Minor (bukan temuan terpisah):** nav "Areas" sedangkan PRD & entitas mencakup "Resource"
  (type Area|Resource) — section pengguna hanya bilang "Areas", sedikit menutupi Resources.
  Route `/topic` tak pernah tampil ke pengguna (hanya URL). Dicatat untuk dipertimbangkan bersama
  G.1 saat penyeragaman istilah.

---

## H — Empty / Loading / Error / Edge States

### H.1 Beranda CRASH bila `stages` kosong total — `currentBase` undefined → `getStage(undefined.id)`
- Severity: High
- Location: `app/page.tsx:60-63`
- PRD alignment: **Kontradiksi** Tujuan #5 (build/dev jalan walau Notion down) — memperparah A.1.
- Evidence: `currentBase = ongoing ?? stages.find(s=>Planned) ?? stages[0]`. Bila `stages` = `[]`
  (nol stage — pengguna baru, ATAU Notion down + snapshot kosong per A.1), ketiga cabang undefined
  → `currentBase = undefined`. Baris 63 `getStage(currentBase.id)` → **TypeError: Cannot read
  properties of undefined (reading 'id')** → beranda 500. Tak ada guard `if (!currentBase)`.
- Why it matters: total-emptiness adalah state produksi yang wajar (akun baru, outage Notion,
  snapshot kosong). Digabung A.1 (snapshot memang kosong), satu hiccup Notion mengubah beranda
  dari "kosong anggun" menjadi "tumbang". Dan (lihat H.2) tak ada error boundary → layar error
  mentah Next.js.
- Recommendation: guard eksplisit — bila `!currentBase`, render empty-state beranda ("Belum ada
  stage. Hubungkan Notion / buat Project pertama.") alih-alih memanggil getStage. Kombinasikan
  dgn perbaikan A.1 (isi snapshot).
- Effort estimate: S
- Impact estimate: High

### H.2 Tak ada error / not-found / loading boundary — kegagalan & URL salah tampil layar default Next.js
- Severity: Medium
- Location: `app/**` — glob `{loading,error,not-found,global-error}.tsx` = NIHIL
- PRD alignment: Tak dibahas; melanggar bar "publication-grade/bespoke" secara implisit.
- Evidence: tak ada satu pun boundary. Konsekuensi: (1) error apa pun (mis. H.1, atau fetch
  Notion melempar) → layar error Next.js default (tak bergaya, memutus estetika Forge, tanpa
  pemulihan); (2) `notFound()` dipanggil di reference/[id]:42 & stage/[id] → 404 default Next.js,
  bukan 404 berbrand; (3) tak ada loading UI untuk segmen dinamis (dapat diterima krn ISR, tapi
  navigasi dingin ke stage/reference besar tak punya isyarat).
- Why it matters: situs punya empty-state DATA yang indah tapi nol penanganan ERROR-level; salah
  ketik URL atau satu exception langsung membuang pengguna ke halaman Next.js generik — jomplang
  dengan sisa situs yang dipoles.
- Recommendation: tambah `app/not-found.tsx` (404 berbrand Forge) + `app/error.tsx` (client
  error boundary dgn tombol "coba lagi") + opsional `global-error.tsx`. Reuse token/tata letak
  masthead-colophon agar konsisten.
- Effort estimate: S–M
- Impact estimate: Medium

### H — Verifikasi (bukan temuan) — empty-state DATA sangat baik
- **Per-section zero-state matang & informatif:** WorkBoard "Queue is empty — board is clear."
  (:22) + board-empty (:352); topic/[id] hub-empty dgn INSTRUKSI ("Fill the Area relation…",
  "link them through…") utk nol project/action/reference (:148,:185,:214); StageDossier
  dossier-empty "No dependencies / No stages depend on this one / No references in this area"
  (:76,:90,:114); WidgetDeck fail-soft null (:27); SeriesMap "No area" (:25); topic index handle
  nol stage (:44). Re-cek P2.4 (Marginalia .comment-empty, checklist auto-item) SAHIH.
- Isu bukan pada kekosongan per-list (itu unggul), melainkan kekosongan TOTAL (H.1) + tak ada
  lapisan ERROR (H.2). Dua sisi berbeda dari ketahanan.

---

## I — Data Visualization Clarity

### I.1 RelationGraph merender SEMUA node (termasuk tiap task) tanpa cap/ringkasan — skala ke tak-terbaca saat data bertambah
- Severity: Medium
- Location: `components/RelationGraph.tsx:143-208` (bangun node) + `:1931-1958` (.relgraph-canvas
  520px, fitView)
- PRD alignment: §5.1 mendaftar RelationGraph sbg fitur; §4.2 di beranda. Tak ada batasan
  kepadatan disebut. Prinsip PRD "jujur/scannable" tersirat.
- Evidence: layout SUDAH baik — berkolom kiri→kanan (area → reference → project → task) dikelompok
  per blok area (bukan force-graph hairball). TAPI ia menaikkan node untuk SETIAP topic, reference,
  project, DAN setiap task (`pushTask` dipanggil untuk semua). Dengan riset matang (mis. 40 ref +
  80 task) kanvas jadi sangat tinggi; React Flow `fitView` mengecilkan agar muat 520px → label
  node menyusut sampai tak terbaca, memaksa zoom+pan. Task = node daun (relasi ke 1 induk) →
  penyumbang kepadatan terbesar dengan wawasan relasional terkecil (noise). `[static review only —
  belum diverifikasi dgn volume data nyata; snapshot kosong per A.1]`
- Why it matters: graf relasi yang perlu di-zoom untuk dibaca gagal tujuannya ("scannable at a
  glance") — pengguna harus SUDAH tahu yang dicari untuk menafsirkannya (persis anti-pola yang
  diperingatkan). Beban terbesar dari task yang paling sedikit gunanya.
- Recommendation: (1) jadikan task opsional — toggle "tampilkan tasks" default OFF, atau ringkas
  jadi badge hitung ("3 tasks") pada node project alih-alih node individual; (2) cap node/beri
  paginasi per-area seperti tab SeriesMap; (3) tambah label kolom ("Area · Reference · Project ·
  Task") agar semantik kiri→kanan terbaca tanpa menebak. Verifikasi dgn snapshot berisi data.
- Effort estimate: M
- Impact estimate: Medium

### I — Verifikasi (bukan temuan)
- **SeriesMap sangat baik:** kepadatan dikelola via tab per-area (role=tablist, :120) — hanya satu
  area tampil sekaligus; legenda 5-item lengkap (not started/done/ongoing/required/recommended,
  :208-213 — warna + gaya garis); label node punya `labelBelow` utk hindari tumpang-tindih
  (:198); node ber-aria-label. Scannable.
- **Kedua graf punya legenda** (SeriesMap map-legend; RelationGraph legend-swatch per-kind via
  COLORS, :506). Color-coding konsisten dgn token semantik (done=sage, dst.).
- **RelationGraph task Done** diberi opacity 0.55 + line-through (:154) — pembeda visual ada,
  meski maknanya tak ada di legenda (minor, bagian dari I.1 rekomendasi label).
- Detail panel klik-node RelationGraph (:412-432) memberi tautan navigasi — mitigasi baik untuk
  "graf padat": klik → detail terbaca, tak harus mengandalkan label kecil.

---

## J — Onboarding & First-Run Discoverability

### J.1 Tak ada surface onboarding/first-run — instalasi dingin (nol data Notion) crash/kosong tanpa panduan
- Severity: Medium
- Location: seluruh app — 13 rute (§4.1) tak ada /about,/help,/welcome; 32 komponen tak ada
  onboarding/welcome (grep nihil); homepage `app/page.tsx` mengandaikan data ada
- PRD alignment: §1.2 target = "penulis/peneliti individu yang mengelola riset via Notion PARA".
  PRD tak mendefinisikan first-run; asumsinya pengguna SUDAH punya PARA terisi.
- Evidence: buka dingin tanpa data → per H.1 beranda CRASH (currentBase undefined); walau H.1
  diperbaiki jadi empty-state, tetap tak ada yang menjelaskan cara menghubungkan Notion, memetakan
  properti (StudiOS=✅, Tags Reference/Journal, relasi Area), atau membuat Project pertama. Satu-
  satunya teks "how to" di seluruh app = placeholder Marginalia (Marginalia.tsx:29).
- Why it matters: siapa pun selain pembangunnya (atau pengguna sendiri di mesin baru) tak bisa
  memulai. Bahkan sbg dashboard pribadi, mengganti token/DB baru tanpa umpan-balik "apa yang
  hilang" menyulitkan pemulihan. Bar "single pane of glass" mengandaikan panel bisa dinyalakan.
- Recommendation: (1) empty-state beranda (setelah fix H.1) berperan ganda sbg onboarding —
  daftar checklist "Hubungkan NOTION_TOKEN · buat DB PARA · tandai StudiOS ✅ · buat Project
  pertama"; (2) opsional halaman /about ringkas menjelaskan pemetaan PARA↔Notion (reuse teks
  Colophon yang sudah ada). Effort kecil, dampak besar utk ketahanan setup.
- Effort estimate: S–M
- Impact estimate: Medium

### J.2 Pengetahuan implisit tak disuratkan di UI — logika edition, sumber checklist, kolom graf, sintaks capture
- Severity: Low
- Location: lintas-permukaan — konsolidasi gap discoverability yang juga tercatat di G.2/I.1/G.1
- PRD alignment: fitur terdokumentasi di PRD (§6.3 capture, §6.8 edition Mon–Sun) tapi TAK
  disuratkan di UI tempat pengguna butuh.
- Evidence: (a) The Sunday Edition memakai jendela Senin 00:00–Minggu 23:59 & prioritas lead
  story — pengguna tak diberi tahu "minggu" mana; (b) checklist ChapterReader auto-menambah
  "Selesaikan bacaan" + task tertaut — sumbernya tak dijelaskan; (c) kolom RelationGraph
  (area→ref→project→task) tanpa label (→ I.1); (d) sintaks quick-capture ID tersembunyi (→ G.2);
  (e) Stage=Project=research flow tak didamaikan (→ G.1). Masing-masing kecil; polanya = UI
  mengasumsikan model mental pembangun.
- Why it matters: menambah friksi tafsir; fitur canggih kurang terpakai karena "hanya pembuat
  yang tahu". Untuk dashboard yang dikunjungi harian dampaknya melunak (pengguna hafal), tapi menekan
  nilai bila dibagikan/di-fork atau saat pengguna lupa detail.
- Recommendation: micro-hint kontekstual (tooltip/caption) di titik pemakaian: caption "minggu
  ini" bertanggal di edition, satu baris sumber di header checklist, label kolom graf, contekan
  sintaks capture. Kerjakan bersama G.1/G.2/I.1 (banyak tumpang-tindih).
- Effort estimate: S
- Impact estimate: Low

### J — Verifikasi (bukan temuan)
- **Tujuan situs TERSURAT** di chrome: brand-tag "personal research dashboard — PARA"
  (Masthead) + Colophon menjelaskan "data dikelola di Notion pakai metode PARA; situs ini
  jendela bacanya". Jadi APA-nya jelas; yang kurang = BAGAIMANA memulai/menghubungkan (J.1) &
  makna bagian-bagiannya (J.2).
- Command Palette (⌘K) discoverable via tombol "Search ⌘K" di masthead — jalur aksi utama terlihat.

---

## K — Performance & Perceived-Performance Signals

### K.1 Biaya klien kontinu baru dari deck (F-series): DeckClock tick 1 dtk + DeckWeather fetch eksternal berkala
- Severity: Low
- Location: `components/DeckClock.tsx:48` (setInterval 1000ms), `components/DeckWeather.tsx:78,105`
  (fetch eksternal + setInterval refreshMin*60000, min 5 mnt/default 30)
- PRD alignment: Deck = kosmetik/fail-soft (§6.4); PRD tak membahas biaya klien deck.
- Evidence: DeckClock memicu `setState` tiap detik selama beranda terbuka (re-render jam terus-
  menerus). DeckWeather melakukan `fetch(apiUrl)` sisi-KLIEN (dependensi jaringan eksternal
  pertama di situs yang selain itu server/ISR) + auto-refresh interval. Keduanya fail-soft &
  interval Weather wajar (≥5 mnt), jadi bukan jank berat — tapi kerja kontinu saat idle + satu
  panggilan jaringan klien baru.
- Why it matters: di laptop sederhana/baterai, tick per-detik + poll cuaca = kerja latar kecil
  yang dulu nol (situs sepenuhnya statis/ISR). Perlu diketahui sbg tren, bukan alarm.
- Recommendation: DeckClock — jeda interval saat tab tersembunyi (`document.hidden`/
  visibilitychange) atau update per menit bila detik tak ditampilkan. DeckWeather — pastikan
  `apiUrl` diproksi via route sendiri (hindari ekspos kunci/CORS/privasi dari klien); verifikasi
  interval default 30 mnt cukup. Effort kecil.
- Effort estimate: S
- Impact estimate: Low

### K.2 `<html lang="id">` padahal chrome/konten UI berbahasa Inggris — screen reader salah lafal, sinyal bahasa SEO keliru (a11y/SEO — ditemukan saat K)
- Severity: Low
- Location: `app/layout.tsx:57` (`lang="id"`) vs metadata `locale: "en_US"` (:31) & seluruh
  chrome Inggris
- PRD alignment: Tak dibahas; melampaui §12 SEO & §13 a11y.
- Evidence: elemen root `lang="id"` tapi title/description/OG `en_US` dan semua teks UI Inggris
  (nav, hero, colophon). Screen reader memakai `lang` untuk memilih fonem → membaca teks Inggris
  dengan pelafalan Indonesia. Mesin telusur juga memakai sinyal ini.
- Why it matters: WCAG 3.1.1 (Language of Page) — nilai `lang` harus cocok bahasa konten
  dominan. Konten dominan = Inggris → seharusnya `lang="en"`. (Konten body dari Notion bisa ID,
  tapi chrome-nya Inggris.)
- Recommendation: set `lang="en"` (chrome dominan Inggris). Bila nanti UI dibuat ID, ganti
  konsisten. Blok konten markdown ber-bahasa-lain idealnya diberi `lang` lokal sendiri.
- Effort estimate: XS
- Impact estimate: Low

### K — Verifikasi (bukan temuan / re-cek P3.x)
- **Re-cek P3.1 SAHIH pasca-F1:** Fraunces+Newsreader `display=swap` (layout.tsx:45), JetBrains
  Mono terpisah `display=optional` (:49). Split font bertahan walau F1 mengubah layout.tsx
  (tambah Viewport API). Viewport F1 TIDAK mengunci zoom (tanpa user-scalable=no) → a11y baik.
- **Re-cek P3.3 SAHIH & lebih baik:** hanya `RelationGraph.tsx` yang impor `@xyflow/react`
  (:13-14). **SeriesMap ternyata SVG mentah (.prereq-svg), BUKAN React Flow** — jadi React Flow
  hanya di 1 komponen (beranda), bukan 2. (Cross-ref: PRD §5.1 keliru menyebut SeriesMap
  "React Flow" → drift dokumentasi, gabung ke A.4/rekonsiliasi.)
- **Grain data-URI** di CSS statis (P2.5/P3.2) — tak direkreasi per render.
- **Beranda berat-by-design** (React Flow + semua section + markdown penuh + deck) = rute
  terberat sekaligus landing (cross-ref B.4/I.1). Dampak jank nyata `[belum diukur — perlu render
  + data]`; dicatat needs-confirmation, bukan temuan baru.

### 📎 Addendum A.4 (ditemukan iterasi 12): inventori komponen kini 33
`components/DeckWeather.tsx` (F5d) + `components/MobileNav.tsx` (F1) = komponen baru sejak PRD
ditulis. **ANGKA FINAL (iterasi 14, dihitung eksak): 34 komponen, 16 server / 18 client.** PRD
§5.1/§5.2 tertulis 29 (16 server/13 client) → klaim §14 "16/29 = 55% server" sebenarnya
16/34 = **47% server** (proporsi client JS lebih tinggi dari klaim). Ini angka final A.4 utk laporan.

---

## L — Cross-Page Coherence

### L.1 Konten stage-berjalan terduplikasi di `/` dan `/stage/[id]` dgn afordance berbeda, tanpa canonical
- Severity: Medium
- Location: `app/page.tsx:113-128` (ChapterReader beranda) vs `app/stage/[id]/page.tsx:66-84`
  (StageDossier + ChapterReader + StageStatusControl)
- PRD alignment: §4.2 mendaftar ChapterReader sbg bagian Home & Stage — duplikasi disengaja,
  tapi konsekuensinya tak ditangani.
- Evidence: stage yang sama dirender penuh (markdown identik) di dua URL. Beranda: HANYA
  ChapterReader (tanpa StageDossier, tanpa StageStatusControl → read-only). /stage/[id]: strip
  StageDossier + statusControl. Jadi entitas sama tampil beda afordance; dan (L.2) tanpa
  `<link rel=canonical>` kedua URL bersaing di indeks mesin telusur atas isi identik.
- Why it matters: (1) kebingungan "di mana saya sebenarnya membaca/mengubah ini" (di beranda tak
  bisa ubah status/lihat dossier); (2) duplikasi konten = dilusi SEO tanpa canonical. Cross-ref
  B.4.
- Recommendation: jadikan ChapterReader beranda TEASER (ringkasan + "baca selengkapnya di
  /stage/[id]") alih-alih konten penuh — sekaligus menyelesaikan mega-scroll B.4; ATAU set
  canonical /stage/[id] + beri isyarat "pratinjau" di beranda.
- Effort estimate: M
- Impact estimate: Medium

### L.2 Nol `generateMetadata` di semua rute dinamis — `<title>`/deskripsi identik seluruh situs
- Severity: Medium
- Location: `app/**` — grep `generateMetadata` NIHIL; hanya `layout.tsx` punya metadata statis
- PRD alignment: §12 menjanjikan "Meta tags" & SEO; realisasinya satu meta global saja.
- Evidence: setiap rute (/stage/[id], /reference/[id], /topic/[id], /edition, /today, dst.)
  mewarisi `title: "Research — Personal Research Dashboard (PARA)"` & deskripsi sama dari layout.
  Tab browser, hasil pencarian, dan pratinjau bagikan untuk SEMUA referensi/stage terlihat
  identik.
- Why it matters: wayfinding tab (banyak tab reference tak terbedakan), SEO (judul unik hilang),
  berbagi tautan (semua kartu sama). Melemahkan §12 & bar "publication-grade" saat dibagikan.
- Recommendation: tambah `export async function generateMetadata()` per rute dinamis → judul
  `"{reference.title} — Research"` + deskripsi dari tagline/subtitle; set `alternates.canonical`
  per halaman. Reference/stage sudah punya data yang dibutuhkan.
- Effort estimate: S–M
- Impact estimate: Medium

### L.3 Byline stage hardcoded "Bariandono" vs byline reference dinamis (`reference.author`)
- Severity: Low
- Location: `app/stage/[id]/page.tsx:76` & `app/page.tsx:121` (`bylineEm="Bariandono"`) vs
  `app/reference/[id]/page.tsx:77` (`bylineEm={reference.author}`)
- PRD alignment: Tak dibahas.
- Evidence: reader reference menarik penulis dari data; reader stage menetapkan string literal
  "Bariandono" di dua tempat. Sumber byline tak konsisten antar-tipe.
- Why it matters: kecil (dashboard 1-pengguna), tapi bila stage kelak punya properti penulis/
  kolaborator, hardcode mengabaikannya; juga inkonsistensi pola.
- Recommendation: seragamkan — tarik dari data (properti stage) atau, bila memang tetap, jadikan
  satu konstanta bersama, bukan literal berulang.
- Effort estimate: XS
- Impact estimate: Low

### L — Verifikasi (bukan temuan)
- **ChapterReader koheren by construction:** satu komponen dipakai homepage + stage + reference →
  TOC sidebar, drop cap, code block, pull quote, celebration IDENTIK di ketiganya (CSS/markup
  sama). Tak ada drift stage↔reference. (Drop-cap C.3 = chapter-vs-EDITION, di luar ChapterReader.)
- **Adaptasi via prop koheren, bukan drift:** reference→progress-tracking (onProgress/onComplete),
  stage→statusControl (StageStatusControl), homepage→read-only. Perbedaan afordance ini sengaja &
  masuk akal per tipe entitas; yang jadi isu hanyalah duplikasi (L.1), bukan gaya reader.

---

## M — Print / Export / Sharing

### M.1 Afordance print hanya di /edition — halaman baca (reference/stage) tak punya tombol print/simpan meski CSS print mendukung
- Severity: Medium
- Location: `components/EditionPrintBtn.tsx:8` (satu-satunya `window.print()`), dipakai hanya di
  `EditionFront.tsx:244`. `@media print` global di `globals.css:2634-2670`.
- PRD alignment: §6.8 & P2.6 menyediakan print untuk Edition; PRD tak menjanjikan print reader,
  tapi §1.2 target = penulis/peneliti individu (print/simpan referensi = kebutuhan wajar).
- Evidence: blok `@media print` bersifat GLOBAL (sembunyikan masthead/colophon/kontrol, paksa
  B/W, `break-inside:avoid`) → Ctrl+P di halaman baca SUDAH menghasilkan cetakan lumayan. Tapi
  TIDAK ada tombol/afordance print di /reference/[id] atau /stage/[id]. Selain itu daftar hide
  print TAK memuat `.chapter-toc` (sidebar TOC) → TOC ikut tercetak di samping konten, boros/aneh.
- Why it matters: permukaan paling relevan untuk riset PKM (membaca & menyimpan referensi/tahap)
  justru tak menawarkan cetak/simpan-PDF; kapabilitas ada tapi tersembunyi dari UI + belum
  dioptimalkan untuk layout reader.
- Recommendation: (1) tambah tombol Print/Save-PDF di toolbar reader (reuse pola EditionPrintBtn);
  (2) di `@media print` sembunyikan `.chapter-toc` & optimalkan lebar `.chapter-body` untuk kertas.
- Effort estimate: S
- Impact estimate: Medium

### M.2 Tak ada ekspor sitasi/metadata referensi — kebutuhan inti workflow riset, diperparah tahun hardcode (A.2)
- Severity: Medium
- Location: seluruh app — nihil `export/citation/download` untuk referensi (grep); data sitasi
  ada (author/title) tapi `year` hardcoded 2024 (`lib/notion.ts:303`, → A.2)
- PRD alignment: §1.2 target penulis/peneliti individu; ekspor sitasi tak ada di PRD — kandidat
  future work bernilai tinggi.
- Evidence: referensi menampilkan author/year/title tapi tak ada cara mengekspornya sbg sitasi
  (APA/BibTeX/teks). Untuk menyusun daftar pustaka riset, pengguna menyalin manual — dan `year`
  selalu "2024" (A.2), jadi sitasi manual pun salah.
- Why it matters: ini fitur MISSING bernilai tertinggi untuk use-case yang dinyatakan (riset PKM).
  Dashboard riset yang tak bisa mengeluarkan sitasi memaksa kerja ganda di titik paling penting
  (menulis daftar pustaka).
- Recommendation: tambah tombol "Salin sitasi" per referensi (format APA dari author/year/title/
  url) — WAJIB didahului fix A.2 (year nyata dari properti Notion) agar sitasi benar. Opsional
  ekspor BibTeX. Nilai tinggi, effort sedang.
- Effort estimate: M (butuh A.2 lebih dulu)
- Impact estimate: Medium (High untuk use-case riset PKM)

### M — Verifikasi (bukan temuan)
- **Re-cek P2.6 SAHIH:** `@media print` global — override token B/W, sembunyikan chrome & kontrol
  (masthead/colophon/celebration/compose/filter/next-up/reader-toolbar/mark-done), grain off,
  `.reveal` dipaksa tampil, `break-inside:avoid` kartu. Fondasi print kuat.
- **Ekspor ringan ADA:** RSS `/feed.xml` ("The Wire") = sindikasi/ekspor 20 item terbaru; sitemap
  & robots untuk discoverability. Berbagi per-halaman lemah karena L.2 (OG/title identik).

---

## Log Iterasi

- Iterasi 1 (11 Jul 2026): Iteration 0 context load + seed ledger + kategori A selesai →
  temuan A.1 (High), A.2 (Medium), A.3, A.4 (Low). Commit `audit(1)`.
- Iterasi 2 (11 Jul 2026): kategori B (IA & Navigation) → B.1 (Medium, nav campur route/anchor),
  B.2 (Low, masthead↔footer tak konsisten), B.3 (Medium, reader→topic buntu), B.4
  (needs-confirmation, mega-scroll beranda). Commit `audit(2)`.
- Iterasi 3 (11 Jul 2026): kategori C (Visual Design System) → C.1 (Medium, tak ada spacing scale),
  C.2 (Low, token mati --rust-green), C.3 (Low, drop-cap drift 2px). Re-cek P1.2 hover sahih.
  Commit `audit(3)`.
- Iterasi 4 (11 Jul 2026): kategori D (Responsive & Mobile) → D.1 (Medium, breakpoint terfragmentasi
  880/900/768/720), D.2 (Medium, nav mobile 5 nav-key regresi P2.1), D.3 (needs-confirmation, target
  sentuh <44px). Re-cek P2.3 relgraph clamp sahih. Commit `audit(4)`.
- Iterasi 5 (11 Jul 2026): mulai kategori E (a11y). Kontras dihitung ulang → P1.6/P1.7 SAHIH; temuan
  BARU E.1 (Medium, sage/gold sbg teks light gagal AA). Di tengah audit terdeteksi source berubah
  oleh proses lain (MobileNav F1 + globals/layout/Masthead termodifikasi belum di-commit) →
  D.2 jadi usang, HAZARD dicatat, loop DIHENTIKAN menunggu keputusan user. Commit `audit(5-partial)`.
- Iterasi 6 (11 Jul 2026): user commit kerja F1–F5d, tree stabil di 8a7299f. HAZARD RESOLVED.
  Kategori E dilanjutkan & SELESAI → E.2 (Low, focus-visible F1) + verifikasi (reduced-motion
  catch-all, P1.5/P1.6/P1.7 re-cek sahih, ARIA MobileNav, alt text). Catat rekonsiliasi A–D vs
  seri F. Commit `audit(6)`.
- Iterasi 7 (11 Jul 2026): kategori F (Interaction & Motion) → F.1 (Medium, ScrollReveal no-op —
  .reveal+.reveal-in bersamaan). Re-cek P1.3 pop & reduced-motion catch-all sahih. Commit `audit(7)`.
- Iterasi 8 (11 Jul 2026): kategori G (Microcopy ID/EN) → G.1 (Medium, Stage/Project/flow
  bergantian), G.2 (Low, sintaks quick-capture ID tersembunyi). Chrome konsisten Inggris (bukan
  temuan). Commit `audit(8)`.
- Iterasi 9 (11 Jul 2026): kategori H (Empty/Error/Edge) → H.1 (High, beranda crash saat stages
  kosong — kompound A.1), H.2 (Medium, nol error/404/loading boundary). Empty-state per-section
  unggul (verifikasi P2.4 sahih). Commit `audit(9)`.
- Iterasi 10 (11 Jul 2026): kategori I (Dataviz Clarity) → I.1 (Medium, RelationGraph tanpa cap,
  task sbg noise, fitView mengecilkan label). SeriesMap unggul (tab per-area, legenda). Commit
  `audit(10)`.
- Iterasi 11 (11 Jul 2026): kategori J (Onboarding) → J.1 (Medium, nol first-run, cold=crash/kosong
  per H.1), J.2 (Low, pengetahuan implisit tak disuratkan). Tujuan situs tersurat (bukan temuan).
  Commit `audit(11)`.
- Iterasi 12 (11 Jul 2026): kategori K (Performance) → K.1 (Low, biaya klien deck baru), K.2
  (Low, lang="id" vs konten Inggris — a11y/SEO). Re-cek P3.1 font & P3.3 React Flow sahih (SeriesMap
  ternyata SVG, bukan React Flow). Addendum A.4: komponen aktual 33. Commit `audit(12)`.
- Iterasi 13 (11 Jul 2026): kategori L (Cross-Page Coherence) → L.1 (Medium, duplikasi stage /↔
  /stage/[id] tanpa canonical), L.2 (Medium, nol generateMetadata → title identik sesitus), L.3
  (Low, byline stage hardcode). ChapterReader koheren by construction. Commit `audit(13)`.
- Iterasi 14 (11 Jul 2026): kategori M (Print/Export/Sharing) → M.1 (Medium, print hanya di edition),
  M.2 (Medium, nol ekspor sitasi — kompound A.2). A.4 final: 34 komponen (16 server/18 client).
  SEMUA KATEGORI A–M SELESAI. Commit `audit(14)`.
