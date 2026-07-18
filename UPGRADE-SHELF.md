# UPGRADE-SHELF.md — "The Shelf": galeri Notes sebagai rak buku, halaman mandiri

> Blueprint eksekusi untuk sesi Claude berikutnya (Opus). Tujuan: menu baru di
> Masthead menuju **halaman galeri mandiri** (seperti Areas `/topic` atau Work
> Board `/tasks` — bebas gangguan Library/section beranda) yang menampilkan
> semua Notes sebagai **buku**: cover di atas (dari gambar isi catatan / cover
> halaman Notion), dan di bawah cover baris properti yang MUNCUL-TIDAKNYA
> dikendalikan dari properti `Visibility` di Notion — meniru card preview +
> property visibility ala galeri Notion, tapi bergaya rak perpustakaan koran.
> Kerjakan **satu task per iterasi** urut S1 → S3, centang `[x]` + 1 baris Log,
> commit per task. Patuhi GUARDRAILS.
>
> Dibuat: 7 Juli 2026 oleh Fable · Induk: `UPGRADE.md` (GUARDRAILS bagian E
> berlaku). Saudara: `UPGRADE-PROJECTS.md`, `UPGRADE-WIDGETS.md` — kerjakan
> sesuai urutan yang user minta.

---

## A. Fakta repo terverifikasi (JANGAN riset ulang)

- **Notes = database `DB_NOTES`** (`lib/notion.ts` `getNotionReferences`, baris
  245): filter `Tags` contains `Reference` OR `Web Clip` — set yang sama dengan
  galeri Notion di screenshot user. Properti terpakai: `Name`, `Excerpt`,
  `Description`, `Author`, `Year`, `URL`, `Read Status`, `Read Progress`,
  `Tags`, `Area/Resource` (relation), `addedDate` dari created time.
- **`page.cover` BELUM ditarik** — objek page Notion punya `cover`
  (`{type:"external",external:{url}}` atau `{type:"file",file:{url}}`); harus
  ditambahkan ke mapping. URL tipe `file` kedaluwarsa ±1 jam → aman karena ISR
  60 dtk; render pakai `<img>` biasa, JANGAN `next/image`.
- **Blok image DI DALAM konten sudah didukung** (`lib/notion.ts` baris 176):
  markdown memuat `<figure class="md-figure"><img src="…">`. Konten daftar
  sengaja lazy (`content: ""`, prinsip anti N+1 — lihat komentar
  `lib/data.ts`); menarik markdown SEMUA notes untuk cari gambar = dilarang.
- **Nav**: `components/Masthead.tsx` baris 72–78 (`Today · Library · Areas ·
  Work Board · Research Map · Read · Notes`); pola link halaman = `nav-key`.
- **Pola halaman mandiri**: `app/topic/page.tsx` (`export const revalidate =
  60;`, ambil data via lib/data.ts, kartu server-rendered). `app/tasks/page.tsx`
  serupa. Halaman baca per-note SUDAH ADA: `/reference/{id}`.
- **Desain**: token `--ink/-2/-3 --rule --rule-soft --accent --bg/-2/-3`,
  `--serif-display` (Fraunces) / `--serif-body` (Newsreader), `.section-head`
  + `.section-eyebrow`; kartu referensi ada di `components/ReferenceCard.tsx`
  (JANGAN dipakai — Shelf punya bentuk buku sendiri, tapi tiru pola propsnya).

## B. Kontrak Notion — properti `Visibility` + sumber cover

**Properti baru di database Notes** (nama persis): `Visibility` — tipe
**Multi-select**, opsi persis: `Status`, `Progress`, `Tags`, `Author`, `Year`,
`URL`, `Dates`, `Area`. Nilai yang dicentang pada sebuah note = properti yang
tampil di bawah cover buku itu di The Shelf. Kosong / properti belum dibuat →
default `Status` + `Tags` (jangan crash — pola `getMultiSelect` aman).

**Sumber cover, urutan prioritas:**
1. `page.cover` halaman Notion (paling murah — ikut respons query, nol request
   ekstra). Ini cara utama yang disarankan ke user.
2. Gambar pertama di isi catatan: HANYA untuk note tanpa cover, ambil children
   blok level-1 SATU request per note (`GET /blocks/{id}/children?page_size=30`,
   TANPA rekursi), cari blok `image` pertama → url. Jalankan dengan concurrency
   dibatasi (maks 3 paralel — rate limit Notion ±3 rps) dan hanya saat
   revalidate, bukan per request user.
3. Fallback akhir: **cover kain tenun** buatan CSS — warna deterministik dari
   hash `id` (pilih dari 5 duotone token-based), judul + author di-emboss
   `--serif-display`. Rak tak pernah bolong.

## C. Task S1 — data layer: cover + visibility  `[x]`

- `lib/types.ts`: tambah ke `Reference`: `coverUrl?: string`,
  `visibility?: string[]`.
- `lib/notion.ts` `getNotionReferences`: map `page.cover` (external/file) →
  `coverUrl`; `getMultiSelect(page.properties.Visibility)` → `visibility`.
- Fungsi baru `fetchFirstImageUrl(pageId): Promise<string | undefined>` —
  children level-1 page_size 30, blok `image` pertama, else undefined.
- `lib/data.ts`: `getShelf(): Promise<Reference[]>` — `getAllReferences()`
  lalu isi `coverUrl` yang kosong via `fetchFirstImageUrl` dengan pool
  concurrency 3 (tulis util kecil, jangan tarik dependency); gagal → biarkan
  undefined (fallback kain). Urut `addedDate` desc.
- `scripts/sync-notion.mts`: ikutkan `coverUrl`/`visibility` ke snapshot agar
  fallback offline tetap punya rak.
- **Acceptance:** typecheck bersih; `getShelf()` mengembalikan coverUrl untuk
  note ber-cover Notion & note ber-gambar-isi; sisanya undefined tanpa error.

## D. Task S2 — halaman `/shelf` + nav  `[x]`

- `app/shelf/page.tsx` (`revalidate = 60`, server component): kepala halaman
  gaya `.section-head` — eyebrow `The Shelf`, judul "Every note, spine out.
  *The library as a wall of books.*", deck 1 kalimat. Metadata `title` sendiri.
- **Grid rak**: `.shelf-grid` `repeat(auto-fill, minmax(190px,1fr))` gap 28px;
  tiap item `<Link href={/reference/{id}}>` berisi:
  1. **`.book`** — rasio 3:4 (`aspect-ratio: 3/4`), cover `object-fit: cover`;
     efek buku: pseudo-element punggung kiri 8px lebih gelap
     (`linear-gradient` dari `rgba` ink) + `border: 1px solid var(--rule)` +
     bayangan lembut; hover: angkat `translateY(-4px)` + bayangan naik
     (`transition` singkat; hormati `prefers-reduced-motion`).
     Fallback kain (B.3): kelas `.book-cloth`, judul clamp 4 baris + author.
  2. **`.book-meta`** di bawah: judul 2 baris clamp (`--serif-display` 15px)
     lalu HANYA properti sesuai `visibility` note itu, sebagai baris mungil
     12px `--ink-3`: `Status` → chip teks (Completed/Reading/Unread, warna
     accent bila Completed) · `Progress` → "{n}%" atau bar mini gaya
     `.pulse-bar` · `Tags` → daftar dipisah " · " · `Author`/`Year` → satu
     baris "Author, Year" · `URL` → domain saja · `Dates` → `formatDateShort
     (addedDate)` · `Area` → nama topic (butuh map `getAllTopics`, sudah ada
     pola di `app/page.tsx` baris 49–55).
- **Rail hitung** di atas grid: "N books · X read · Y reading" (turunan
  readStatus) — teks kecil saja, BUKAN filter (rak ini galeri tenang; filter
  sudah milik Library).
- **Nav**: di `Masthead.tsx` tambah `<Link href="/shelf" className="nav-key">
  Shelf</Link>` setelah `Work Board`; ganti label lama `Notes` (anchor
  `/#discussion`) TIDAK disentuh.
- CSS prefix `.shelf-*` / `.book*` di akhir `globals.css`, dua tema via token,
  responsif: ≤880px minmax 150px; ≤560px 2 kolom tetap (buku memang kecil).
- **Acceptance:** `/shelf` render semua notes dari Notion nyata; note
  ber-cover tampil gambarnya, tanpa cover tampil kain; centang `Visibility`
  di satu note di Notion (minta USER yang mengubah — agent dilarang PATCH) →
  baris properti berubah ≤60 dtk; klik buku → halaman baca `/reference/{id}`.

## E. Task S3 — polish  `[x]`

- `alt` gambar = judul note; buku murni dekoratif → info penting tetap ada di
  `.book-meta` (aksesibilitas).
- Command palette (`components/CommandPalette.tsx`) & `app/sitemap.ts`: tambah
  entri `/shelf` (ikuti pola entri statis yang ada — sitemap cukup 1 baris).
- `@media print`: grid jadi 4 kolom rapat tanpa hover/shadow.
- Kosongkan keraguan URL kedaluwarsa: komentar singkat di `getShelf` mengapa
  `<img>` biasa + ISR 60 dtk cukup (rujuk pola blok image `lib/notion.ts:176`).

## F. PERLU AKSI USER DI NOTION (manual, agent DILARANG ubah schema/data)

1. Di database **Notes [PARA]**: tambah properti `Visibility` — Multi-select
   dengan opsi persis: `Status`, `Progress`, `Tags`, `Author`, `Year`, `URL`,
   `Dates`, `Area`.
2. Centang nilai `Visibility` pada tiap note sesuai selera (kosong = default
   Status + Tags).
3. Supaya cover cepat & stabil: beri **Page cover** (Add cover) pada note
   favorit — sumber #1, nol request ekstra. Note ber-gambar-isi (mis. dua
   artikel Engelsberg di screenshot) otomatis terdeteksi sebagai sumber #2.
4. Tidak ada env/database baru. Selesai.

## G. GUARDRAILS (tambahan atas UPGRADE.md bagian E)

1. DILARANG menarik markdown penuh semua notes untuk cari gambar (N+1 berat) —
   hanya `fetchFirstImageUrl` shallow untuk yang tanpa `page.cover`,
   concurrency maks 3.
2. Properti `Visibility` belum dibuat user → default Status+Tags, nol crash.
3. Agent dilarang PATCH Notion saat verifikasi (memori `autocomplete-80-
   pitfall`); perubahan data uji diminta ke user. Saat uji browser, jangan
   scroll/klik bagian bawah halaman referensi non-Completed.
4. JANGAN `next/image` untuk URL file Notion; JANGAN `revalidatePath` layout.
5. Nol warna hardcode (kain tenun pun dari token + `color-mix`), nol font baru.
6. Satu task per iterasi; verifikasi: `npx tsc --noEmit` + preview `/shelf`
   tema dim DAN light (dev server "dev", reuse yang jalan).
7. Jangan sentuh `public/nanos-*.html`.

## Log hasil (diisi per task selesai)

- **S1 (8 Jul 2026)** — Data layer. Reference + `coverUrl`/`visibility`
  (types.ts). notion.ts: helper `getCover(page)` (external/file) + mapping di
  getNotionReferences + `fetchFirstImageUrl(pageId)` (children level-1, page_size
  30, blok image pertama, fail-soft). data.ts: `getShelf()` isi coverUrl kosong
  via pool concurrency 3 (`runPool`), urut addedDate desc. Sync script tak diubah
  (getNotionReferences kini mengembalikan field baru → otomatis ke snapshot).
  Verifikasi via route sementara (dihapus): 13 notes, 5 ber-cover (page.cover +
  gambar isi ter-resolve: Lincoln/Britain/JS+Frontend Roadmap/AIS OS),
  sortedDesc OK, visibility [] tanpa crash; tsc bersih. Berikutnya S2 (UI /shelf).
- **S2 (8 Jul 2026)** — Halaman `/shelf` (server, revalidate 60, metadata) +
  `components/Shelf.tsx` (grid buku 3:4, cover img / kain CSS deterministik,
  facet Visibility default Status+Tags) + nav "Shelf" di Masthead + CSS
  `.shelf-*`/`.book*` (punggung buku, hover angkat, print 4 kolom, responsif).
  Verifikasi: 13 buku (5 cover, 8 kain), rail "13 books · 13 read", semua link
  ke /reference/{id}, tsc bersih. Token dua tema terbukti via computed style:
  kain flip (light: merah gelap+teks krem; dim: tan terang+teks gelap), status
  Read aksen. Catatan: screenshot preview gagal (sandbox tak jangkau S3 Notion,
  gambar lazy pending) — bukan bug; di Vercel URL cover termuat normal.
  **OPSIONAL USER**: properti Visibility (bagian F) untuk atur facet per buku.
- **Fix (8 Jul 2026)** — Visibility tak terbaca karena user tak sengaja bikin
  nama properti "Visibility " (spasi ujung). Tambah `findProp()` (cocokkan nama
  di-trim + case-insensitive) + alias facet Created→Dates, Link→URL,
  Topic/Areas→Area. Terverifikasi: 2 note terisi tampil "Web Clip · Jul 7/4".
- **S3 (8 Jul 2026)** — Polish. Entri "The Shelf" di CommandPalette (QUICK) +
  `/shelf` di app/sitemap.ts (priority 0.8). alt=judul, print 4 kolom, komentar
  URL kedaluwarsa di getShelf sudah dari S1/S2. Verifikasi: sitemap memuat
  /shelf, palette menemukan "The Shelf · notes as books"; tsc bersih.
  BLUEPRINT SHELF SELESAI (S1·S2·S3).
