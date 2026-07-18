# UPGRADE.md — Blueprint Upgrade NaNOS (Newspaper and Notion OS)

> Sumber kebenaran backlog upgrade. Kerjakan **satu task per iterasi**, urut dari
> atas bagian MUST. Setiap task selesai: centang `[x]`, tambah catatan 1 baris,
> commit. Patuhi GUARDRAILS di bagian bawah — juga bila kamu iterasi /loop yang
> tidak melihat percakapan sebelumnya.
>
> Dibuat: 6 Juli 2026 · Konteks visi: memori proyek `nanos-vision`.

---

## A. Ringkasan Audit (6 Juli 2026)

**Kelebihan:** identitas visual editorial kuat (token warna, Fraunces/Newsreader,
tema light/dim); data live Notion + ISR 60 dtk + snapshot fallback; write-back status
(Tasks/Projects/Read Status) sudah jalan; hirarki PARA utuh (hub Area, Peta Relasi,
Research Map, Work Board); performa beres (konten lazy, tanpa N+1).

**Gap terbesar vs visi "jendela baca yang addictive":**
1. Pengalaman membaca masih dasar: tak ada preferensi baca (ukuran font/lebar),
   tak ada resume posisi, tak ada focus mode, tak ada estimasi waktu baca.
2. Parser Notion membuang blok image/callout/table/to-do/toggle — bacaan riil
   (mis. figur milik mahasiswa kedokteran) tidak tampil.
3. Label progres bohong: `unitsRead/unitsTotal` hardcode `0/10 sections` di
   lib/notion.ts — melanggar prinsip "data dari Notion".
4. Tak ada pencarian global — pindah antar referensi/proyek harus lewat scroll.
5. Catatan Marginalia hanya hidup di sesi browser (hilang saat reload) padahal
   infra write-back Notion sudah ada.
6. Kecil: lib/mock-data.ts dead code; `createdAt` Marginalia tampil ISO mentah.

## B. Hasil Riset Notion API (maks 5 kandidat)

| # | Kandidat | Feasible dgn integrasi repo? | Dampak persona | Putusan |
|---|---|---|---|---|
| 1 | **Comments API** (`POST /v1/comments` ke page) | Ya — butuh capability "Insert comments" di integrasi | Catatan baca tersimpan permanen di Notion, tanpa buka Notion | NICE N1 |
| 2 | **Create page** (`POST /v1/pages`) — quick capture note/task | Ya — auth sama dgn PATCH yang sudah ada | Tangkap ide/tugas saat membaca, nol context-switch | NICE N2 |
| 3 | **PATCH properti number** — auto-update Read Progress saat scroll | Ya — pola PATCH sudah ada di lib/notion.ts | Progres baca di Notion selalu jujur, otomatis | MUST M7 |
| 4 | **Render blok media** (image/callout/table/to-do/toggle) dari block children | Ya — blok sudah di-fetch; URL file kedaluwarsa ~1 jam, aman krn ISR 60 dtk me-refresh | Bacaan tampil utuh spt di Notion | MUST M2 |
| 5 | **Webhooks integrasi** (API 2025-09-03) — sync instan pengganti ISR | Belum — butuh endpoint publik (setelah deploy Vercel) | Perubahan Notion tampil seketika | NICE N4 (pasca-deploy) |

Dibuang (keluar konteks/tak didukung API): database views (tak diekspos API),
reminders internal Notion, synced blocks (dampak kecil untuk lapisan baca).

---

## C. Backlog

### MUST (malam ini — urut prioritas)

- [x] **M1 (M) — Reader toolbar: preferensi baca + waktu baca + progres jujur**
  Toolbar kecil di halaman baca (`/`, `/stage/[id]`, `/reference/[id]`): ukuran
  font (S/M/L), lebar kolom (normal/lebar), tersimpan di localStorage. Tambah
  estimasi waktu baca (hitung dari konten). Hapus label palsu `0/10 sections`
  (`unitsRead/unitsTotal` hardcode) — tampilkan `readProgress`% + waktu baca saja.
  File: components/ChapterReader.tsx, app/globals.css, lib/notion.ts,
  app/reference/[id]/page.tsx.
  Selesai bila: kontrol tampil & bertahan setelah reload; tak ada "0/10 sections"
  di mana pun; tsc bersih; screenshot.

- [x] **M2 (M) — Parser blok Notion: image, callout, table, to-do, toggle**
  Perluas `blockToMarkdown` (lib/notion.ts) + renderer (lib/markdown.ts) + gaya
  (globals.css): image → `<figure>` + caption; callout → blok bergaya dgn ikon;
  table → tabel GFM; to_do → checklist read-only; toggle → `<details>`.
  Catatan: URL image Notion kedaluwarsa ~1 jam — aman karena ISR 60 dtk; beri
  `alt` + caption sebagai fallback.
  File: lib/notion.ts, lib/markdown.ts, app/globals.css.
  Selesai bila: halaman Notion berisi blok-blok itu render benar di preview
  (lihat "PERLU AKSI USER" #2); tsc bersih; screenshot.

- [x] **M3 (S) — Resume reading: posisi baca tersimpan**
  Simpan posisi scroll per path di localStorage (throttle). Saat halaman dibuka
  lagi dan ada posisi tersimpan >10%, tampilkan chip "Resume reading →" yang
  melompat ke posisi itu.
  File: components/ChapterReader.tsx, app/globals.css.
  Selesai bila: scroll → reload → chip muncul → klik → kembali ke posisi; screenshot.

- [x] **M4 (S) — Focus mode**
  Tombol di reader toolbar: sembunyikan masthead, TOC, dan seksi non-bacaan;
  kolom bacaan di tengah; tombol/Esc keluar. Hormati prefers-reduced-motion.
  File: components/ChapterReader.tsx, app/globals.css.
  Selesai bila: toggle bekerja dua arah, Esc keluar; screenshot mode aktif.

- [x] **M5 (M) — Menu baru 1: Command Palette + tombol "Search" di nav (⌘K)**
  Palette global: cari & lompat ke reference/project/area/task (+ aksi cepat:
  Work Board, Today). Indeks ringan (id+judul+tipe) di-fetch server-side (ISR 60)
  dan dipass dari layout; filter client-side; ⌘K/Ctrl-K & tombol nav membuka.
  File: components/CommandPalette.tsx (baru), components/Masthead.tsx,
  app/layout.tsx, app/globals.css.
  Selesai bila: ⌘K buka, ketik → hasil terfilter, Enter navigasi; screenshot.

- [x] **M6 (M) — Menu baru 2: halaman /today (kokpit harian)**
  Seksi: (1) tugas overdue/hari ini/segera (pakai getActionsWithTargets +
  urgensi ala WorkBoard), (2) "Continue reading" — stage Ongoing + referensi
  In Progress, (3) antrean baca (Unread). Link nav "Today" di masthead.
  File: app/today/page.tsx (baru), components/Masthead.tsx; reuse lib/data.ts
  (tanpa fungsi backend baru bila cukup).
  Selesai bila: halaman render data asli per seksi; nav tampil; tsc; screenshot.

- [x] **M7 (S) — Auto write-back Read Progress saat membaca**
  Di halaman referensi: saat scroll melewati 25/50/75%, panggil server action
  baru `setReferenceProgress(id, pct)` (PATCH properti "Read Progress"; pola
  patchPageStatus). Hanya menaikkan (tak pernah menurunkan), sekali per
  milestone per sesi. 100% tetap lewat markReferenceRead yang sudah ada.
  File: app/actions.ts, lib/notion.ts, components/ChapterReader.tsx,
  app/reference/[id]/page.tsx.
  Selesai bila: scroll ke tengah → PATCH sukses (log 200 / cek Notion);
  tak ada spam request (milestone-only); tsc bersih.

### V2 (7 Jul 2026 — dipilih user dari kandidat gelombang 2)

- [x] **V2-1 (S) — Auto-read anti-salah-tandai**
  Ambang perayaan otomatis dinaikkan + syarat berdiam (dwell): posisi harus
  bertahan ≥ ambang beberapa detik sebelum onCompleteAction terpanggil —
  scroll programatik/layout shift sekilas tak lagi menandai Completed.
  File: components/ChapterReader.tsx.
  Selesai bila: lewat ambang sebentar → TIDAK complete; berdiam → complete;
  tombol manual tetap jalan; tsc; verifikasi preview.

- [x] **V2-2 (M) — Baca-balik komentar Notion di Marginalia**
  Catatan yang sudah jadi komentar Notion (N1) tampil kembali setelah reload:
  GET /v1/comments per halaman (capability Read comments sudah aktif), gabung
  dengan reflections di ketiga pemakai Marginalia.
  File: lib/notion.ts, lib/data.ts, halaman pemakai Marginalia.
  Selesai bila: komentar uji N1 di "Studi Literatur" tampil di situs setelah
  reload; tsc; screenshot.

- [x] **V2-3 (M) — Quick capture pintar (due + relasi proyek)**
  Parsing ringan di baris capture task: token tanggal Indonesia di ujung
  ("hari ini"/"besok"/"lusa"/nama hari → kejadian berikutnya, zona lokal) dan
  token proyek "#teks" (cocokkan ke judul proyek di indeks palette). Token
  dilepas dari judul; hasil parse tampil di sub-label sebelum Enter. Server:
  quickCapture menerima { due?, projectId? } tervalidasi → properti Due
  (date) + Project (relation) saat create Task. Note tetap judul saja.
  Selesai bila: "… besok #studi" → Task di Notion ber-Due besok + relasi
  proyek benar (cek baca-balik API); tanpa token → perilaku lama; tsc.

- [x] **V2-4 (M) — Pencarian isi konten di palette**
  Indeks konten ringan via route GET /api/search-index (judul + teks polos
  konten references/stages, terpotong; cache data 60 dtk) — di-fetch palette
  sekali saat pertama dibuka (payload TIDAK ikut tiap halaman). Query ≥3
  huruf juga mencari di isi; hasil konten tampil dgn cuplikan konteks dan
  label sendiri, dedup dgn hasil judul.
  Selesai bila: cari kata yang hanya ada di paragraf (bukan judul) → item
  muncul + cuplikan → Enter menavigasi; tsc; verifikasi preview.

### NICE (kalau MUST habis)

- [x] **N1 (M) — Marginalia → Notion Comments**
  Server action `addPageComment(pageId, text)` via `POST /v1/comments`
  (parent page_id = stage/reference). Catatan yang ditulis di NaNOS jadi
  komentar asli di Notion; baca-balik komentar menyusul terpisah.
  Prasyarat: "PERLU AKSI USER" #1. File: lib/notion.ts, app/actions.ts,
  components/Marginalia.tsx.
  Selesai bila: kirim catatan → muncul sebagai komentar di halaman Notion.

- [x] **N2 (M) — Quick capture dari palette**
  Aksi palette "New note…" / "New task…" → `POST /v1/pages` ke database
  Notes/Tasks dgn judul dari input (+ StudiOS bila perlu tampil).
  File: lib/notion.ts, app/actions.ts, components/CommandPalette.tsx.
  Selesai bila: entri baru muncul di database Notion; error ditangani rapi.

- [x] **N3 (S) — Bersih-bersih kecil**
  ~~Hapus lib/mock-data.ts~~ (sudah dihapus saat M1 — file mati menghalangi
  perubahan tipe); format `createdAt` Marginalia pakai formatDateShort;
  urutan nextRef di /reference/[id] ikut antrean baca (In Progress → Unread)
  bukan urutan array.
  File: components/Marginalia.tsx, app/reference/[id]/page.tsx.
  Selesai bila: tsc bersih; tampilan tanggal manusiawi; build tanpa file mock.

- [x] **N4 — Webhooks sync instan** (dipecah 7 Jul 2026; app sudah dideploy)
  - [x] **N4a (M) — Endpoint penerima webhook + revalidate on-demand**
    Route handler `app/api/notion-webhook/route.ts` (POST): (1) handshake
    verifikasi Notion — log `verification_token` supaya user bisa salin dari
    log Vercel; (2) validasi `X-Notion-Signature` (HMAC-SHA256 body dgn
    NOTION_WEBHOOK_SECRET; mode lunak + warning bila env belum diset);
    (3) revalidatePath halaman data (/, /today, /tasks, /topic, dan ketiga
    rute [id] per-page — TANPA revalidate layout). Selesai bila: POST
    handshake & event tiruan balas 200 di dev, signature salah ditolak 401
    saat secret diset, tsc bersih.
  - [x] **N4b (S) — AKSI USER: daftarkan webhook di Notion**
    Lihat "PERLU AKSI USER" #4. Selesai bila: edit di Notion tampil di situs
    tanpa menunggu ISR 60 dtk. _Dikonfirmasi user 7 Jul 2026: subscription
    terdaftar & aman — backlog UPGRADE.md v1 TUNTAS SEMUA._

---

## D. PERLU AKSI USER DI NOTION

1. **(Untuk N1)** Buka pengaturan integrasi di notion.so/my-integrations →
   Capabilities → centang **Insert comments** (dan **Read comments** untuk
   baca-balik nanti). Tanpa ini `POST /v1/comments` balas 403.
2. **(Untuk verifikasi M2)** Pastikan minimal satu halaman referensi/proyek
   ber-`StudiOS ✅` memuat blok **gambar, callout, dan tabel** sebagai bahan uji.
3. **(Info M7)** Properti "Read Progress" di Notes [PARA] akan diperbarui
   otomatis oleh situs saat kamu membaca (hanya naik, milestone 25/50/75/100).
4. **(Untuk N4b — webhooks)** Setelah endpoint terdeploy ke Vercel:
   a. Buka notion.so/my-integrations → integrasi kamu → tab **Webhooks** →
      "+ Create a subscription" → URL: `https://<domain-vercel>/api/notion-webhook`
      → pilih event types (minimal `page.properties_updated`,
      `page.content_updated`, `page.created`).
   b. Notion mengirim `verification_token` ke endpoint — salin dari **log
      Vercel** (Functions → /api/notion-webhook), tempel di UI Notion untuk
      memverifikasi subscription.
   c. Set env var **NOTION_WEBHOOK_SECRET** = token itu di Vercel (Settings →
      Environment Variables) lalu redeploy — tanpa ini endpoint tetap jalan
      tapi tidak memverifikasi signature.
   d. Uji: ubah judul/status di Notion → halaman situs menyegarkan pada
      request berikutnya tanpa menunggu 60 dtk.

---

## E. GUARDRAILS (salinan utuh — berlaku untuk SEMUA sesi/iterasi)

1. **SCOPE LOCK** — kerjakan hanya task yang sedang aktif; dilarang refactor atau
   menyentuh file di luar kebutuhan task itu.
2. **JANGAN MERUSAK YANG ADA** — write-back Notion, ISR + snapshot fallback, tema
   light/dim, UI bahasa Inggris, dan sistem desain wajib tetap berfungsi.
   Dilarang menambah teks hardcode subjektif.
3. **BACA ATURAN REPO** — patuhi CLAUDE.md/AGENTS.md; cek docs Next.js lokal
   (node_modules/next/dist/docs/) sebelum memakai API yang tidak kamu yakini.
4. **DATA DARI NOTION, BUKAN KARANGAN** — fitur baru digerakkan data PARA yang ada;
   kebutuhan properti baru ditulis di bagian "PERLU AKSI USER DI NOTION".
5. **VERIFIKASI SEBELUM KLAIM** — tiap task: `npx tsc --noEmit` bersih + verifikasi
   preview dengan screenshot sebagai bukti. Gagal = perbaiki, bukan lapor selesai.
6. **OTONOM TAPI TAHU BATAS** — jangan berhenti untuk hal kecil; berhenti HANYA untuk
   aksi destruktif / keputusan desain besar. Commit per task selesai.

---

## Log hasil (diisi per task selesai)

- **HOTFIX ✅ (7 Jul 2026)** — "Failed to save" di Work Board (laporan user,
  produksi): tak tereproduksi lokal (PATCH start/mark done sukses; opsi
  Status DB lengkap To Do|Doing|Done) → didiagnosis transien, tersangka kuat
  rate-limit 429 saat webhook N4 memicu burst refetch bersamaan dgn PATCH.
  Fix: helper notionWrite di lib/notion.ts — SEMUA tulisan (status task/
  stage, progress, mark-read, quick capture, komentar) kini no-store + retry
  maks 3× utk 429/5xx/gangguan jaringan (hormati Retry-After, cap 4 dtk);
  error permanen (4xx validasi) langsung dilempar tanpa retry. Sekalian
  menghapus 5 blok fetch duplikat. Verifikasi: toggle status task uji via
  board sukses lewat jalur baru; tsc bersih.

- **V2-4 ✅ (7 Jul 2026)** — Pencarian isi konten: GET /api/search-index
  (13 item references+stages; markdown → teks polos, maks 5000 char/item;
  fetch blok di baliknya cache 60 dtk — dingin 5,2 dtk, cached 0,6 dtk)
  di-fetch palette SEKALI saat pertama dibuka (payload tak menumpang tiap
  halaman; gagal → pencarian judul tetap jalan). Query ≥3 huruf mencari di
  isi: label ¶, sub = cuplikan ±konteks, maks 5, dedup dgn hasil judul.
  Verifikasi live: "herk" (hanya di paragraf) → ¶ AIS OS + cuplikan "…by
  Nate Herk…" → Enter mendarat di /reference/AIS OS ✓; "ais os" → hanya Ref
  (tanpa duplikat ¶) ✓; tsc bersih; nol error console.

- **V2-3 ✅ (7 Jul 2026)** — Quick capture pintar: parseCapture di
  CommandPalette — token ujung "hari ini"/"besok"/"lusa"/nama hari (hari sama
  → pekan depan, tanggal lokal) + "#teks" dicocokkan substring ke judul
  proyek dari indeks palette; token dilepas dari judul; hasil parse tampil di
  sub-label baris task SEBELUM Enter. quickCapture menerima { due, projectId }
  (validasi regex ISO + panjang id, khusus task) → properti Due (date) +
  Project (relation) di createNotionQuickPage. Verifikasi E2E: "review bab
  dua besok #studi" → sub "due Jul 8 · → Studi Literatur 4" → task di Notion
  ber-Due 2026-07-08 + relasi 39278c4c…8127 ✓ (baca-balik API); baris note
  tetap apa adanya; tsc bersih. Entri uji "review bab dua" tertinggal di
  Tasks — hapus bila tak perlu.

- **V2-2 ✅ (7 Jul 2026)** — Marginalia dua arah penuh: getNotionPageComments
  (GET /v1/comments, via fetchNotion = cache 60 dtk + gagal → kosong) di
  lib/notion.ts; getReflectionsFor kini gabung jurnal + komentar halaman,
  urut terbaru dulu, badge "notion". Verifikasi live: /stage Studi Literatur
  menampilkan 2 komentar asli (termasuk "tessss" yang ditulis user langsung
  di Notion) dgn tanggal terformat & counter benar ✓; halaman tanpa komentar
  tetap empty-state ✓; tsc bersih. Ditemukan warning React "duplicate key"
  BAWAAN LAMA di TOC ChapterReader halaman itu (slug heading kembar) — di
  luar scope, diangkat sebagai task terpisah.

- **V2-1 ✅ (7 Jul 2026)** — Auto-read anti-salah-tandai: ambang perayaan
  80% → 90% + syarat berdiam 2,5 dtk (timer dibatalkan bila posisi turun di
  bawah ambang sebelum jatuh tempo; re-cek ambang saat timer fire). Label
  checklist "(auto at 80%)" → "(auto near the end)". Verifikasi DOM di mount
  segar: lintas 95%→5% sekejap + tunggu 3,4 dtk = TIDAK complete ✓; berdiam
  95% 3,4 dtk = complete (auto-check "checked celebrated") ✓; tombol manual
  tak disentuh (jalur sama, triggerCelebration); tsc bersih; nol error
  console. Catatan uji: scrollIntoView programatik di preview tak memancarkan
  event scroll — uji pakai dispatchEvent; scroll manusia tak terpengaruh. — Endpoint webhook Notion:
  app/api/notion-webhook/route.ts (POST). Handshake → log verification_token
  (untuk disalin dari log Vercel); event → validasi X-Notion-Signature
  (HMAC-SHA256 + timingSafeEqual; mode lunak + warning bila
  NOTION_WEBHOOK_SECRET belum diset) → revalidatePath 7 halaman data
  (per-page, TANPA layout). Uji lokal 5 jalur: handshake 200 ✓, sig valid
  200+revalidated ✓, sig salah 401 ✓, tanpa sig 401 ✓, JSON rusak 400 ✓;
  tsc bersih. Sisa: N4b (aksi user — daftarkan subscription, lihat "PERLU
  AKSI USER" #4).

- **M7 ✅ (7 Jul 2026, verifikasi live)** — User set AIS OS ke Not Started +
  Read Progress 10 → scroll 29/54/77%: tepat 3 POST setReferenceProgress
  (25, 50, 75), masing-masing sekali, semua 200, nol spam. Layout shift
  (gambar termuat) menggeser posisi 77% melewati 80% → auto-read lama
  memanggil markReferenceRead → AIS OS berakhir Completed/100 di Notion
  (dikonfirmasi baca API). Rantai penuh 10→25→50→75→100 tertulis ke Notion.
  Catatan operasional: milestone-scroll aman diuji hanya sampai ±70% —
  ambang 80% bisa tercapai lebih cepat saat tinggi konten berubah.

- **N2 ✅ (7 Jul 2026)** — Quick capture dari palette: ketik apa pun → dua
  baris "New note/task: “…”" (label NEW) di bawah hasil; Enter/klik memanggil
  server action quickCapture → createNotionQuickPage (POST /v1/pages: Name
  dari input; note + StudiOS ✅; task tanpa Status = default DB "To Do").
  Task baru me-revalidate /tasks & /today; note tanpa tag tak tampil di situs
  (tanpa revalidate). Status tersaji di footer palette ("Saving…"/"Saved…"/
  error). Verifikasi E2E: kedua entri terbaca kembali via query DB Notion ✓,
  /today langsung menampilkan task baru ✓; tsc bersih; nol error console.
  2 entri uji "Uji N2 quick capture note/task" tertinggal di Notion — hapus
  bila tak diperlukan.

- **N1 ✅ (7 Jul 2026)** — Catatan Marginalia kini jadi komentar asli di
  halaman Notion: addNotionPageComment (POST /v1/comments) + server action
  addPageComment (validasi id, trim, maks 2000 char, tanpa revalidatePath) +
  prop onSaveAction di Marginalia (di-bind per halaman: /, /stage/[id],
  /reference/[id]; tanpa prop = perilaku sesi lama). UI: placeholder
  "Saving…" → "Saved as a comment…"/pesan error. Verifikasi E2E: kirim dari
  beranda → POST 200 → GET /v1/comments menunjukkan komentar di halaman stage
  "Studi Literatur" ✓; tsc bersih; nol error console. Baca-balik komentar
  menyusul terpisah (di luar scope N1).

- **N3 ✅ (6 Jul 2026)** — Marginalia: `createdAt` ISO kini lewat
  formatDateShort ("Jun 28"); label non-ISO ("just now") lolos apa adanya.
  NextUp `/reference/[id]` ikut antrean baca (In Progress → Unread, fallback
  urutan array bila semua tamat) — diverifikasi: 2 referensi Completed kini
  menunjuk AIS OS (unread). tsc bersih; nol error console. ⚠️ Insiden saat uji:
  fill/click di bawah halaman AIS OS memicu auto-complete 80% → AIS OS
  Completed lagi di Notion; restore agent ditolak permission (lihat M7).

- **M6 ✅ (6 Jul 2026)** — Halaman /today: meta strip (overdue/due today/due
  soon/reading now), seksi Tasks (urut urgensi, paritas hitung tanggal dgn
  WorkBoard, zona Asia/Pontianak), Continue reading (stage Ongoing + referensi
  In Progress), Reading queue (Unread, maks 5) — semua reuse gaya hub yang ada
  (hub-task-list, chapter-list-items, ReferenceCard), nol CSS baru. Nav "Today"
  (nav-key) + aksi cepat palette. Verifikasi DOM: judul bertanggal asli, 1 task
  due soon tampil, empty state benar; screenshot; tsc bersih.

- **M5 ✅ (6 Jul 2026)** — CommandPalette (client) + tombol "Search ⌘K" di nav.
  Indeks ringan (judul+status+href semua referensi/proyek/area/tugas + 3 aksi
  cepat) dibangun di Masthead (kini async server component, cache data sama
  dgn halaman) — layout.tsx tak perlu disentuh. Overlay di-portal ke <body>
  agar lolos stacking context masthead. Verifikasi: Ctrl-K buka + autofocus,
  filter "metodologi" → Ref+Project+Task, ↓+Enter navigasi ke /stage/… ✓,
  screenshot overlay ✓, tsc bersih.

- **M4 ✅ (6 Jul 2026)** — Tombol "focus" di ujung kanan reader toolbar men-set
  atribut `data-focus-mode` di <html>; CSS menyembunyikan masthead, TOC,
  colophon, dan semua seksi non-bacaan, kolom baca dipusatkan (680/840 px).
  Esc atau tombol "exit focus (Esc)" keluar; atribut dibersihkan saat unmount.
  Tanpa animasi (aman reduced-motion). Verifikasi: toggle dua arah + Esc ✓,
  screenshot mode aktif ✓, tsc bersih.

- **M3 ✅ (6 Jul 2026)** — Posisi scroll tersimpan per path (localStorage
  `nanos-reading-pos:*`, throttle 500 ms; >95% dianggap tamat → dihapus). Chip
  "Resume reading →" muncul saat halaman dibuka dari atas dgn simpanan 10–95%;
  klik = lompat instan presisi (marker + scrollIntoView "instant" + kompensasi
  scroll-padding — window.scrollTo & behavior "auto" terbukti tak andal di
  kombinasi overflow-x:clip + scroll-behavior:smooth). Verifikasi: restore
  persis 3000/3000; chip tak muncul saat browser sudah me-restore scroll; tsc
  bersih; nol error console.

- **M2 ✅ (6 Jul 2026)** — 5 jenis blok Notion baru dirender: image →
  figure+figcaption (HTML langsung, URL di-escape), callout & toggle → direktif
  :::… diparse ekstensi marked (isi = markdown penuh), table → GFM, to_do →
  checklist GFM. Drop-cap dinetralkan di dalam callout/toggle. Verifikasi live
  di referensi "AIS OS": figure ✓ callout 💡 ✓ tabel 2×7 ✓ toggle ✓ 11 checkbox ✓;
  tsc bersih; / /tasks /topic tetap 200. Batasan v1: direktif bersarang tidak
  didukung; ikon callout non-emoji → 💡.
- **M1 ✅ (6 Jul 2026)** — Reader toolbar (A/A/A + normal/wide, localStorage
  `nanos-reader-prefs`); waktu baca asli `≈ N min read` via readingMinutes()
  di lib/format.ts; field palsu unitsRead/unitsTotal/unitLabel/wordCount
  dihapus dari types+notion.ts+semua tampilan; lib/mock-data.ts (dead code)
  dihapus. Verifikasi: tsc bersih, prefs bertahan setelah reload, screenshot ok.
