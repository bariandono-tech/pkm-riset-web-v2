# PANDUAN-NOTION.md — Struktur Input & Setup

> Bagaimana cara mengisi Notion supaya muncul di landing page, dan cara
> menyambungkan akses. Baca berpasangan dengan **PETA-DATA.md** (diagram).

---

## §1 — Konsep Inti: "Saklar StudiOS"

Landing page **TIDAK** menampilkan semua isi Notion-mu. Notion-mu penuh
(tugas, catatan, proyek pribadi). Yang tampil di landing page **hanya** item
yang kamu **centang** pada checkbox **`StudiOS`**.

```
Notion (ratusan item)
        │
        │  filter: StudiOS = ✅ saja
        ▼
Landing page (hanya item terpilih)
```

Ini yang kamu lihat di screenshot: catatan *"Ringkasan Sistematika Bab I–III"*
punya `StudiOS ☑` dicentang → berarti item itu **akan tampil**.
Area *"Metodologi Penelitian"* juga punya `StudiOS ☑` → tampil sebagai Topik.

**Aturan emas:** Mau sesuatu muncul di landing page? **Centang `StudiOS`.**
Mau sembunyikan? Hilangkan centangnya. Tidak perlu hapus datanya.

---

## §2 — Properti yang Harus Ada di Tiap Database

Landing page butuh beberapa informasi tambahan yang belum tentu ada di
Notion PARA standar. Tambahkan properti berikut (Notion: buka database →
`+` di kanan kolom → New property).

### 2.1 `Notes [PARA]` → dipakai sebagai **Reference** (referensi/literatur)

Item Notes yang tampil sebagai referensi = **Tag `Reference` atau `Web Clip`** + **`StudiOS ✅`**.

| Properti          | Tipe        | Sudah ada? | Fungsi di landing page                          |
|-------------------|-------------|------------|-------------------------------------------------|
| Name              | Title       | ✅ ada      | Judul referensi                                 |
| Tags              | Multi-select| ✅ ada      | `Reference`/`Web Clip` → jadi referensi         |
| URL               | URL         | ✅ ada      | Tautan sumber                                   |
| Area/Resource     | Relation    | ✅ ada      | → topik (Library dikelompokkan per topik)       |
| **StudiOS**       | Checkbox    | ✅ ada      | **Saklar tayang**                               |
| **Order Index**   | Number      | ✅ ada      | Urutan tampil                                   |
| **Read Status**   | Select      | ➕ tambah   | `Unread` / `In Progress` / `Completed`          |
| **Read Progress** | Number      | ➕ tambah   | 0–100 (persen dibaca, untuk progress bar)       |
| **Author**        | Rich text   | ➕ tambah   | Nama penulis (mis. "Moleong")                   |
| **Excerpt**       | Rich text   | ➕ tambah   | Deskripsi singkat 1–2 kalimat                   |

### 2.2 `Projects [PARA]` → dipakai sebagai **Stage** (tahapan riset / peta)

Item Projects dengan `StudiOS ✅` = 1 node di "Peta Riset".

| Properti          | Tipe        | Sudah ada? | Fungsi di landing page                          |
|-------------------|-------------|------------|-------------------------------------------------|
| Name              | Title       | ✅ ada      | Judul tahap (mis. "Metodologi")                 |
| Status            | Status      | ✅ ada      | `Planned`/`Ongoing`/`Done` → warna node & hero  |
| Area              | Relation    | ✅ ada      | → topik tahap ini                               |
| **StudiOS**       | Checkbox    | ✅ ada      | **Saklar tayang**                               |
| **Order Index**   | Number      | ✅ ada      | Urutan di daftar tahap (`sortOrder`)            |
| **Pos X**         | Number      | ➕ tambah   | Posisi horizontal node di peta SVG (0–720)      |
| **Pos Y**         | Number      | ➕ tambah   | Posisi vertikal node di peta SVG (0–480)        |
| **Dependencies**  | Relation → dirinya | ➕ tambah | Tahap prasyarat (garis solid antar node)  |
| **Description**   | Rich text   | ➕ tambah   | Deskripsi tahap (muncul di hero)                |

### 2.3 `Tasks [PARA]` → dipakai sebagai **Action** (checklist aksi)

Task dengan `StudiOS ✅` = 1 item checklist di halaman baca.

| Properti     | Tipe     | Sudah ada? | Fungsi di landing page                    |
|--------------|----------|------------|-------------------------------------------|
| Name         | Title    | ✅ ada      | Isi checklist                             |
| Status       | Status   | ✅ ada      | `To Do`/`Doing`/`Done` → status centang   |
| DueDate      | Date     | ✅ ada      | Tenggat (opsional)                        |
| Project      | Relation | ✅ ada      | → tahap mana checklist ini menempel       |
| **StudiOS**  | Checkbox | ✅ ada      | **Saklar tayang**                         |

### 2.4 `Areas/Resources [PARA]` → dipakai sebagai **Topic**

Digunakan untuk mengelompokkan referensi & tahap. Cukup pakai yang sudah ada:

| Properti     | Tipe     | Fungsi di landing page             |
|--------------|----------|------------------------------------|
| Name         | Title    | Nama topik                         |
| Type         | Status   | `Area` / `Resource`                |
| Description  | Rich text| Deskripsi topik (kamu sudah punya) |
| **StudiOS**  | Checkbox | Saklar tayang                      |

### 2.5 Reflection (Catatan/Marginalia) — Opsional

Landing page punya section "Catatan & Refleksi". Sumbernya = `Notes [PARA]`
dengan **Tag `Journal`** + `StudiOS ✅`, direlasikan ke Project/Note tertentu.
Kalau belum mau ribet, biarkan kosong dulu — section-nya akan sekadar kosong,
tidak error.

---

## §3 — Isi Konten (Body) Halaman Notion

Bagian **isi tulisan panjang** (yang tampil di halaman baca `/reference/[id]`
dan `/stage/[id]`) diambil dari **isi halaman Notion itu sendiri** — bukan dari
properti. Jadi:

1. Buka halaman Notion (mis. catatan "Metodologi").
2. Tulis isinya seperti biasa: **heading**, paragraf, **quote**, bullet, gambar.
3. Nanti kode `lib/notion.ts` mengubah blok-blok itu → Markdown → HTML di landing page.

_Parser blok→Markdown sudah ada contohnya di `projects/studios/app/scripts/notionParser.js`
(mendukung heading, quote, tabel, gambar, embed) — kita pakai ulang polanya._

---

## §4 — Cara Isi Pos X / Pos Y (Posisi Node Peta Riset)

Peta riset (Series Map) adalah kanvas SVG berukuran **720 × 480**. Tiap tahap
adalah 1 titik. `Pos X` = kiri↔kanan (0–720), `Pos Y` = atas↔bawah (0–480).

Contoh susunan zig-zag yang rapi (nilai dari mock data sekarang, tinggal tiru):

| Tahap             | Pos X | Pos Y |
|-------------------|-------|-------|
| Studi Literatur   | 360   | 50    |
| Metodologi        | 180   | 160   |
| Pengumpulan Data  | 520   | 220   |
| Analisis          | 360   | 330   |
| Penulisan         | 180   | 420   |

Tips: mulai dari nilai ini, jalankan `npm run dev`, lihat hasilnya, geser
angka sedikit-sedikit sampai enak dilihat.

---

## §5 — Membuat Notion Integration & Ambil Token (Task 2.4)

1. Buka https://www.notion.so/my-integrations
2. Klik **New integration**.
3. Beri nama (mis. `PKM Riset Landing`), pilih workspace-mu, submit.
4. Di halaman integration, bagian **Internal Integration Secret**, klik
   **Show** → **Copy**. Ini `NOTION_TOKEN`-mu (bentuknya `secret_xxxxx` atau `ntn_xxxxx`).
5. Simpan sementara di tempat aman (nanti masuk `.env.local`).

## §5b — Share Database ke Integration (Task 2.5) — WAJIB

Token saja belum cukup. Tiap database harus "diundang":

1. Buka database (mis. `Notes [PARA]`) sebagai full page.
2. Klik `•••` (pojok kanan atas) → **Connections** (atau "+ Add connections").
3. Pilih integration `PKM Riset Landing` yang tadi kamu buat.
4. **Ulangi untuk keempat database**: Notes, Projects, Tasks, Areas/Resources.

> Kalau lupa langkah ini, kode akan error `object_not_found` saat query.

---

## §6 — Ambil Database ID (Task 2.6)

Tiap database punya ID unik di URL-nya.

1. Buka database sebagai full page.
2. Lihat URL browser, bentuknya:
   ```
   https://www.notion.so/workspace/8a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d?v=...
                                    └──────────── ini Database ID ─────────┘
   ```
3. Ambil bagian **32 karakter** sebelum `?v=`. Itu Database ID.
4. Catat keempatnya:
   - `NOTION_DB_NOTES` (Notes [PARA] → References + Reflections)
   - `NOTION_DB_PROJECTS` (Projects [PARA] → Stages)
   - `NOTION_DB_TASKS` (Tasks [PARA] → Actions)
   - `NOTION_DB_AREAS` (Areas/Resources [PARA] → Topics)

---

## §7 — Contoh isi `.env.local` (Task 3.1)

Buat file bernama `.env.local` di dalam folder `pkm-riset/`, isinya:

```
NOTION_TOKEN=secret_xxxxxxxxxxxxxxxxxxxxxxxxxxxx
NOTION_DB_NOTES=8a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d
NOTION_DB_PROJECTS=1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d
NOTION_DB_TASKS=2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d
NOTION_DB_AREAS=3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d
```

> File ini RAHASIA. Sudah otomatis diabaikan git (lihat `.gitignore` baris
> `.env*`). Jangan pernah tempel token ini ke chat publik atau commit.

---

## §8 — Checklist "Sudah Siap Fase 3?"

Sebelum minta aku tulis `lib/notion.ts`, pastikan:

- [ ] Semua item yang mau tampil sudah dicentang `StudiOS ✅`
- [ ] Properti tambahan (§2) sudah dibuat & diisi
- [ ] Pos X / Pos Y tiap tahap sudah diisi
- [ ] `NOTION_TOKEN` sudah dikantongi
- [ ] Keempat database sudah di-**Connections** ke integration
- [ ] Keempat Database ID sudah dicatat

Kalau semua ✅, bilang ke aku: **"lanjut Fase 3"**.
