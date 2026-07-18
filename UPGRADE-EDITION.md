# UPGRADE-EDITION.md — "The Sunday Edition": koran mingguan yang menulis dirinya sendiri

> Blueprint eksekusi untuk sesi Claude berikutnya (Opus). Tujuan: halaman baru
> `/edition` — **edisi koran mingguan** yang dikompilasi otomatis dari aktivitas
> Notion 7 hari terakhir: headline utama dipilih algoritmis, kolom-kolom rubrik,
> nomor edisi, dan **stylesheet print** sehingga tiap minggu bisa disimpan
> sebagai PDF/kertas — arsip fisik perjalanan riset. Ini penggenap nama proyek:
> NaNOS = *Newspaper* and Notion OS — selama ini situs koran yang tak pernah
> terbit; halaman ini yang membuatnya TERBIT. Nol properti Notion baru.
> Kerjakan **satu task per iterasi** urut E1 → E3, centang `[x]` + 1 baris Log,
> commit per task. Patuhi GUARDRAILS.
>
> Dibuat: 8 Juli 2026 oleh Fable · Induk: `UPGRADE.md` (GUARDRAILS bagian E
> berlaku). Saudara: UPGRADE-PROJECTS / -WIDGETS / -SHELF (urutan sesuai user).

---

## A. Fakta repo terverifikasi (JANGAN riset ulang)

- Getter `lib/data.ts` yang dipakai (SEMUA sudah ada): `getAllReferences()`
  (`addedDate` ISO dari created time, `readStatus`, `readProgress`),
  `getAllStages()` (`status`, `updatedDate` ISO dari last_edited_time,
  `sortOrder`), `getActionsWithTargets()` (`due?`, `status`, target
  ter-resolve `{label, href}`), `getAllTopics()`, `getPulseData()` (heatmap
  84 hari — jangan duplikasi hitungannya, pakai ulang bila cocok).
- Komentar halaman Notion punya tanggal asli (`getNotionPageComments`), tapi
  `Reflection.createdAt` dari jurnal adalah TEKS RELATIF ("3 hari lalu") —
  TIDAK bisa dipakai untuk menyaring mingguan. Kejujuran data > kelengkapan:
  rubrik Marginalia HANYA dari komentar ber-tanggal asli, atau dihilangkan.
- `Action` TIDAK punya tanggal selesai — "tasks done minggu ini" TIDAK bisa
  dihitung akurat. Jangan mengarang: rubrik Ledger menampilkan snapshot status
  (To Do/Doing/Done) + due minggu ini, BUKAN klaim "diselesaikan minggu ini".
- Pola halaman mandiri: `app/topic/page.tsx` (`revalidate = 60`, metadata
  sendiri). Nav: `components/Masthead.tsx` baris 72–78. Footer:
  `components/Colophon.tsx` (blok Navigation, sudah ada link RSS The Wire).
- Print CSS sudah ada preseden di akhir `globals.css` (`@media print` dengan
  `break-inside: avoid`). Sitemap: `app/sitemap.ts` (tambah 1 entri statis).
- `formatDateLong/Short`, `readingMinutes`, `toRoman` di `lib/format.ts`.
- Desain: token `--ink/-2/-3 --rule --rule-soft --accent --bg/-2/-3`,
  `--serif-display` (Fraunces) / `--serif-body` (Newsreader). Masthead situs
  JANGAN diubah — edisi punya kop koran sendiri di dalam halamannya.

## B. Anatomi edisi (semua dihitung, nol input manual)

**Jendela edisi**: Senin 00:00 – Minggu 23:59 waktu server, berjalan mundur.
`weekOf(date)` → `{ isoWeek: "2026-W28", start, end, editionNo }`;
`editionNo` = jumlah minggu sejak minggu `addedDate` tertua + 1 (edisi No. 1 =
minggu pertama ada data — jujur, bukan angka karangan).

**Kop koran** (`.edition-masthead`, di dalam halaman): "**NaNOS**" besar
Fraunces, di bawahnya rule ganda (2px + 1px) khas broadsheet, baris kecil:
`The Sunday Edition · No. {editionNo} · Week {isoWeek} · {start}–{end}`.

**Headline utama (lead story) — pilih algoritmis, urutan prioritas:**
1. Stage yang `updatedDate`-nya masuk minggu ini dengan status `Done` →
   "STAGE {n} CONCLUDED: {title}" (kemenangan = berita utama).
2. Kalau tidak ada: stage Ongoing → "THE WORK CONTINUES: {title}", deck dari
   `description`, sub "±{readingMinutes} min read · {tasksDone}/{tasksTotal}
   tasks" (task dari getActionsWithTargets, targetType stage itu).
3. Kalau stages kosong: referensi terbaru minggu ini sebagai lead.
Lead memakai tipografi hero: judul ≥40px Fraunces, drop cap pada deck.

**Rubrik kolom** (grid 12 kolom gaya koran, tiap rubrik punya kepala
`border-top: 2px solid var(--ink)` + judul kecil uppercase):
- **New on the Desk** — referensi `addedDate` ∈ minggu ini, urut desc: judul +
  `(type)` + author/year + status baca; kosong → "A quiet week at the desk."
- **Movements** — stages `updatedDate` ∈ minggu ini: "Stage {n} · {title} —
  {status}".
- **The Ledger** — snapshot papan: hitungan To Do/Doing/Done + daftar task
  ber-`due` ∈ minggu ini (label target sebagai byline); due lewat & belum Done
  diberi tinta `--accent`.
- **By the Numbers** — kotak statistik 1 kolom: total refs & yang Completed,
  stages done/total, event 7 hari terakhir (subset `getPulseData().heatmap`
  7 sel terakhir — pakai ulang, jangan hitung ulang).
- **Marginalia of the Week** — HANYA bila ada komentar ber-tanggal asli minggu
  ini; kalau tidak, rubrik hilang senyap (lihat A).
- Kaki halaman: "Compiled automatically from Notion · printed {tanggal render}"
  + link kecil `/feed.xml`.

## C. Task E1 — agregasi `getEditionData()`  `[ ]`

`lib/data.ts`: `getEditionData(): Promise<EditionData>` — komposisi getter
yang ada (lihat A), TANPA fetch Notion baru. Tipe `EditionData` eksplisit:
`{ editionNo, isoWeek, start, end, lead: {kind, stage?, reference?, …},
newRefs, movements, ledger: {todo, doing, done, dueThisWeek}, numbers,
marginalia }`. Semua daftar bisa kosong tanpa error. Helper minggu (`weekOf`,
`inWeek(iso, start, end)`) taruh di `lib/format.ts`. Typecheck bersih.

## D. Task E2 — halaman `/edition` + print  `[ ]`

- `app/edition/page.tsx` (`revalidate = 60`, server component murni, metadata
  `title: "The Sunday Edition — NaNOS"`) me-render anatomi bagian B lewat
  `components/EditionFront.tsx`. CSS prefix `.edition-*` di akhir globals.css;
  grid: lead 8 kolom + By the Numbers 4; bawahnya 3 rubrik × 4 kolom; ≤880px
  bertumpuk 1 kolom. Rule vertikal antar kolom (`border-left: 1px solid
  var(--rule-soft)`) khas koran. Dua tema via token.
- **Print** (`@media print` khusus `.edition-*`): sembunyikan Masthead situs,
  Colophon, dan tombol; paksa palet cetak (bg putih/ink gelap — set eksplisit
  di blok print, satu-satunya pengecualian aturan token, beri komentar);
  `break-inside: avoid` per rubrik. Tombol `.edition-print` ("Print this
  edition") = komponen client mungil `onClick={() => window.print()}`.
- **Tautan masuk**: Masthead — tambah `<Link href="/edition"
  className="nav-key">Edition</Link>` setelah `Shelf` (atau setelah `Work
  Board` bila Shelf belum dikerjakan); Colophon blok Navigation + 1 baris;
  `app/sitemap.ts` + 1 entri (`changeFrequency: "weekly"`, priority 0.8).
- **Acceptance:** `/edition` render dengan data Notion nyata — lead terpilih
  benar sesuai prioritas B; minggu sepi tetap terbit dengan rubrik kosong yang
  anggun; Ctrl+P menghasilkan 1–2 halaman broadsheet bersih; typecheck bersih.

## E. Task E3 — polish  `[ ]`

- Command palette: entri "The Sunday Edition".
- `The Pulse` (beranda): tautan kecil di kaki panel heatmap — "Read this
  week's edition →" (1 baris, jangan rombak Pulse).
- RSS `app/feed.xml/route.ts`: JANGAN diubah (edisi bukan item feed — ia
  kompilasi, bukan konten baru; tulis komentar keputusan ini di EditionFront).
- Aksesibilitas: heading berjenjang h1 (kop) → h2 (lead) → h3 (rubrik);
  `aria-label` pada tombol print.

## F. PERLU AKSI USER DI NOTION

**Tidak ada.** Nol properti, nol database, nol env baru — edisi dikompilasi
sepenuhnya dari tanggal & status yang sudah ada. (Satu-satunya saran opsional:
rajin memperbarui status Task/Stage di Notion supaya korannya ramai.)

## G. GUARDRAILS (tambahan atas UPGRADE.md bagian E)

1. **Kejujuran editorial**: tidak ada angka yang tidak bisa dihitung dari data
   (lihat A soal task-selesai & jurnal relatif). Rubrik tanpa data → kalimat
   tenang atau hilang, BUKAN angka palsu. Ini prinsip audit UPGRADE.md #3.
2. Satu-satunya komponen client = tombol print. Sisanya server murni.
3. Agent dilarang PATCH Notion saat verifikasi; jangan scroll/klik bawah
   halaman referensi non-Completed (memori `autocomplete-80-pitfall`).
4. Jangan `revalidatePath` layout; jangan `next/image` untuk URL Notion;
   nol font baru; warna hanya token (kecuali blok print, lihat D).
5. Satu task per iterasi; verifikasi: `npx tsc --noEmit` + preview `/edition`
   dim & light + uji print-preview. Dev server "dev", reuse yang jalan.
6. Jangan sentuh `public/nanos-*.html`.

## Log hasil (diisi per task selesai)

- [x] E1: getEditionData() — commit c3a8f53
- [x] E2: /edition page + print CSS + nav links — commit a1f8ad5
- [x] E3: polish (command palette, Pulse link, a11y) — commit 1722c1a
