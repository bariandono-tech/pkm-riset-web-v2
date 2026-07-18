# UPGRADE-PROJECTS.md — Proyek Naik ke Halaman Depan

> Blueprint eksekusi untuk mengangkat **Projects (Stage)** jadi warga kelas satu
> di NaNOS — selama ini Reference dimanjakan (Library, kartu, filter, progres,
> reader) sementara Proyek cuma jadi "bab yang dibaca". Dokumen ini dieksekusi
> oleh sesi Claude berikutnya (Opus): kerjakan **satu task per iterasi**, urut
> P1 → P5, centang `[x]` + tulis 1 baris di Log, lalu commit. Patuhi GUARDRAILS.
>
> Dibuat: 7 Juli 2026 oleh Fable · Induk: `UPGRADE.md` (guardrails bagian E
> tetap berlaku) · Visi: memori proyek `nanos-vision` (Newspaper and Notion OS).

---

## A. Fakta repo yang WAJIB dipakai (jangan riset ulang, sudah diverifikasi)

**Data layer** — semua akses data lewat `lib/data.ts` (satu-satunya yang tahu
sumber). Notion live + ISR 60 dtk, fallback `data/snapshot.json`. Getter yang
relevan dan SUDAH ADA:
- `getAllStages()` (urut sortOrder, topicIds ternormalisasi `[]`),
  `getStage(id)` (lazy content), `getOngoingStage()`
- `getActionsWithTargets(): ResolvedAction[]` — Action + target ter-resolve
  (`{label, href}`); Action punya `due?: string` dan `status: To Do/Doing/Done`
- `getTopicHubs()` — per Area: stages + actions + references (transitif)
- `getPulseData()` — dipakai section The Pulse (jangan diduplikasi)

**Tipe Stage** (`lib/types.ts`): `id, title, subtitle, status
(Planned/Ongoing/Done), description, topicIds?, posX, posY, labelBelow?,
dependencyIds, recommendedIds, sortOrder, updatedDate, content`.

**Mapping Notion** (`lib/notion.ts` → `getNotionStages`, DB `Projects [PARA]`
via env `DB_PROJECTS`, filter checkbox `StudiOS = true`). Properti persis:
`Name` (title), `Excerpt` (rich_text → subtitle), `Status` (select; "In
Progress"/"Doing" dinormalkan ke Ongoing), `Description`, `Area` (relation),
`Pos X`, `Pos Y`, `Dependencies` (relation), `Order Index` (number);
`updatedDate` dari `page.last_edited_time`. Helper aman-bila-kosong sudah ada:
`getSelect/getRichText/getNumber/getRelation/getDate` — properti yang belum
dibuat user TIDAK boleh bikin crash (ikuti pola `getRelation(page.properties.Area)`).

**Write-back SUDAH ADA — jangan bikin baru:** `updateNotionStageStatus`,
`updateNotionActionStatus` (`lib/notion.ts`), dipakai `StageStatusControl.tsx`
dan `WorkBoard.tsx` lewat server actions di `app/actions.ts`.

**Beranda** (`app/page.tsx`), urutan section: Hero → The Pulse (I·b) → Library
(II) → SeriesMap/Research Map (III) → RelationGraph (III·b) → ChapterReader (IV,
stage ongoing sebagai bacaan) → NextUp → Marginalia (V).

**Bahasa visual koran** (`app/globals.css`): token `--ink/-2/-3, --rule,
--rule-soft, --accent, --bg/-2/-3`, font `--serif-display` (Fraunces) /
`--serif-body` (Newsreader), pola `.section-head`, `.section-eyebrow` bernomor
romawi, garis `border-bottom: 2px solid var(--ink)` untuk kepala panel (lihat
`.pulse-panel-head`). Dark mode otomatis via token — JANGAN hardcode warna.

---

## B. Task P1 — "The Docket" — kartu proyek utama di beranda  `[x]`

Section baru **`II·b. The Docket`** (id `#docket`) di `app/page.tsx` SETELAH
LibrarySection, SEBELUM SeriesMap. Komponen server murni
`components/ProjectDocket.tsx` + agregasi baru `getProjectDossiers()` di
`lib/data.ts` (komposisi dari getter yang ada, TANPA fetch Notion baru).

**`ProjectDossier` per stage** (hitung dari data yang ada):
- `stage`, `tasksDone/tasksTotal` (Action targetType "stage" milik stage ini),
  `taskPct`, `nextDue` (due terdekat dari task belum Done), `overdueCount`,
  `references` (Reference yang topicIds-nya beririsan dengan stage.topicIds),
  `prereqs` (dependencyIds ter-resolve → `{stage, done: boolean}`),
  `topicNames`.

**Layout:** proyek **Ongoing** tampil sebagai kartu utama besar (grid 2 kolom:
kiri judul `--serif-display` + deskripsi + bar progres task gaya `.pulse-bar` +
baris meta "X/Y tasks · due terdekat · N refs"; kanan daftar prasyarat dengan
tanda ✓/○ dan 3 referensi teratas sebagai tautan). Di bawahnya proyek lain
sebagai baris ledger ramping (angka romawi kecil ala `.library-item`): status —
judul — progres task mini — deadline. Semua judul link ke `/stage/{id}`.
Sertakan `StageStatusControl` pada kartu utama (komponen client yang sudah ada
— cek props-nya dulu di `components/StageStatusControl.tsx` sebelum dipakai).

**CSS:** prefix `.docket-*`, tiru pola `.pulse-*` (panel-head 2px ink,
rule-soft antar baris, responsif 1 kolom ≤880px). Tambah di akhir globals.css.

**Acceptance:** beranda render tanpa error; kartu Ongoing menampilkan angka
task nyata dari Notion; ledger menampilkan semua stage; typecheck bersih.

## C. Task P2 — Properti Notion baru + countdown deadline  `[x]`

Tambah ke tipe `Stage`: `deadline?: string` (ISO), `priority?: "P1"|"P2"|"P3"`,
`outcome?: string`. Mapping di `getNotionStages`:
`getDate(page.properties.Deadline)`, `getSelect(page.properties.Priority)`,
`getRichText(page.properties.Outcome)` — semua opsional, kosong = undefined,
TIDAK crash bila user belum membuat propertinya.

**Pemakaian di UI (hanya bila terisi):**
- Kartu Docket & ledger: chip `D-{n}` (selisih hari ke deadline; merah `--accent`
  bila < 7 hari atau lewat), chip priority (P1 pakai `--accent`).
- `Outcome` tampil di kartu utama sebagai kutipan miring "Definition of done".
- Hero (`components/Hero.tsx`): di `meta-cell` Progress, tambah `meta-sub`
  deadline stage ongoing bila ada — perubahan minimal, jangan rombak Hero.
- Sinkronkan `scripts/sync-notion.mts` agar snapshot ikut menyimpan field baru.

**Tulis di bagian F (aksi user)** — jangan PATCH schema database dari agent.

## D. Task P3 — Dossier `/stage/[id]`  `[x]`

`app/stage/[id]/page.tsx` sekarang cuma reader 85 baris. Upgrade jadi dossier
tanpa membuang reader: di atas ChapterReader tambah **strip dossier** (grid 3
sel gaya `.hero-meta`): (1) progres task + checklist ringkas (pakai pola
checklist ChapterReader / WorkBoard yang sudah ada, write-back via server
action yang ada), (2) prasyarat & "unlocks" (stage yang men-depend padanya)
masing-masing dengan status, (3) referensi area terkait (maks 5, link). Ambil
data dari `getProjectDossiers()` P1 — jangan query ulang.

**Acceptance:** `/stage/{id}` stage Ongoing menampilkan strip dossier dengan
angka nyata; toggle status task dari halaman ini menulis balik ke Notion.

## E. Task P4 — Velocity & proyeksi di The Pulse  `[x]`

Di panel "Progress by area" The Pulse ATAU panel kecil baru: **velocity** =
task Done per 7 hari terakhir (dari `Action` — bila Action belum punya tanggal
selesai, pakai jumlah `Done` total ÷ umur proyek dari stage pertama; jujur pada
data, JANGAN mengarang angka). Tampilkan "≈ n tasks/week · at this pace, stage
done in ~X weeks" pada kartu Docket utama bila bisa dihitung; sembunyikan bila
tidak (lebih baik kosong daripada bohong — prinsip audit UPGRADE.md #3).

## F. PERLU AKSI USER DI NOTION (tulis persis, user eksekusi manual)

Di database **Projects [PARA]**, tambah properti (nama persis, case-sensitive):
1. `Deadline` — tipe **Date**
2. `Priority` — tipe **Select**, opsi: `P1`, `P2`, `P3`
3. `Outcome` — tipe **Text** (rich text)

Tanpa langkah ini P2 tetap aman (field undefined, UI menyembunyikannya).

## G. GUARDRAILS (tambahan atas UPGRADE.md bagian E)

1. Satu task per iterasi; commit pesan Indonesia `feat: ...` per task.
2. JANGAN memanggil `revalidatePath` pada layout (memori `notion-writeback` —
   pernah bikin bug); ikuti pola revalidate yang sudah dipakai `app/actions.ts`.
3. Agent DILARANG PATCH ke Notion saat verifikasi (selalu ditolak — memori
   `autocomplete-80-pitfall`); minta user ubah data uji manual. Saat uji di
   browser, jangan scroll/klik bagian bawah halaman referensi non-Completed.
4. Properti Notion yang belum ada TIDAK boleh bikin crash — helper get* sudah
   aman, pertahankan.
5. Komponen baru = server component kecuali butuh interaksi; interaksi status
   pakai komponen/aksi yang SUDAH ADA, jangan duplikat jalur write-back.
6. Nol warna hardcode, nol font baru; hanya token globals.css.
7. Verifikasi tiap task: `npx tsc --noEmit` bersih + preview beranda/halaman
   terkait render dengan data Notion nyata (dev server: `preview_start` "dev";
   Next 16 di mesin ini kadang mengunci satu dev server — reuse yang jalan).
8. Jangan sentuh `public/nanos-*.html` (halaman uji user, untracked).

## Log hasil (diisi per task selesai)

- **P1 (8 Jul 2026)** — Section `II·b. The Docket` di beranda (setelah Library):
  `getProjectDossiers()` di lib/data.ts (komposisi getter yang ada, nol fetch
  Notion baru) + `components/ProjectDocket.tsx` (server) + CSS `.docket-*`.
  Kartu Lead = stage Ongoing (fallback stage[0] bila tak ada — kini semua Done,
  jadi lead = Studi Literatur 4), bar progres task, StageStatusControl yang ada,
  panel prasyarat ✓/○ + 3 referensi area; ledger 5 baris sisa stage. Verifikasi:
  tsc bersih; angka task nyata (3/3, 1/1, —); 2 kolom desktop / 1 kolom ≤880px;
  token light+dim OK.
- **P2 (8 Jul 2026)** — Field opsional `deadline/priority/outcome` di tipe Stage
  + mapping `getNotionStages`. Helper baru `getOptionalDate` (getDate lama
  mengembalikan HARI INI bila kosong → deadline palsu; ini kembalikan undefined).
  Helper `daysUntil`/`deadlineLabel` di format.ts. UI: chip `D-{n}` + priority di
  eyebrow kartu & ledger (`StageChips`), kutipan "Definition of done" (Outcome),
  Hero meta-sub deadline stage ongoing. Sync script tak diubah (menserialisasi
  objek Stage apa adanya → field baru otomatis masuk snapshot). Verifikasi tanpa
  data (properti belum dibuat user): chips 0, outcome hilang, halaman identik,
  nol error, tsc bersih; chip CSS aksen terbukti via uji DOM sementara.
  **MENUNGGU USER**: tambah 3 properti di Notion (bagian F) agar chip tampil.
- **P3 (10 Jul 2026)** — StageDossier di `/stage/[id]`:
  `components/StageDossier.tsx` (server) — strip 3 kolom di atas ChapterReader:
  Tasks (progress bar + checklist dengan write-back via `setActionStatus` yang
  ada), Dependencies + Unlocks (stages yang menunjuk stage ini), References
  (maks 5 dari area); `components/DossierTaskList.tsx` (client) — checklist
  optimistik dengan `aria-pressed`; Outcome tampil sebagai kutipan miring
  "Definition of done". Page `/stage/[id]` mount StageDossier + pass unlocks
  (stages yang punya stage ini sebagai dependency). CSS `.dossier-strip*`.
  Typecheck: bersih. Verifikasi: `/stage/{id}` render tanpa error, checklist
  toggle menulis balik ke Notion, unlocks muncul pada stage dengan prereq.
- **P4 (11 Jul 2026)** — Velocity & proyeksi di Pulse + Docket:
  `PulseVelocity` interface di `lib/data.ts` + komputasi di `getPulseData()`:
  tasksPerWeek = Done total ÷ minggu umur proyek (dari `startDate` stage tertua);
  weeksToFinish = stage tersisa ÷ tasksPerWeek. Null bila data tidak cukup —
  prinsip jujur, tidak mengarang angka. Panel baru di ResearchPulse (di bawah
  heatmap, hanya muncul bila tasksPerWeek > 0); pass ke ProjectDocket via
  prop `velocity`, tampil di meta line kartu utama. CSS `.pulse-velocity*`.
  Typecheck: bersih.
