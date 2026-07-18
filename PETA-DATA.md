# PETA-DATA.md — Peta Alur Data (Notion → Landing Page)

> Diagram cara data mengalir dari Notion sampai muncul di layar. Tujuannya:
> kamu paham "yang mana jadi apa" tanpa harus baca kode.

---

## 1. Peta Besar — Dari Notion ke Layar

```
┌─────────────────────────┐
│   NOTION (sumber data)   │
│   PARA Dashboard 2       │
│                          │
│  4 database:             │
│   • Notes [PARA]         │
│   • Projects [PARA]      │
│   • Tasks [PARA]         │
│   • Areas/Resources      │
└───────────┬──────────────┘
            │  Notion API  (butuh: NOTION_TOKEN + Database ID)
            │  filter: hanya item dgn  StudiOS = ✅
            ▼
┌─────────────────────────┐
│  lib/notion.ts           │   ← "penerjemah"
│  ubah 1 halaman Notion   │      halaman Notion → objek rapi
│  jadi objek TypeScript   │      (sesuai lib/types.ts)
└───────────┬──────────────┘
            ▼
┌─────────────────────────┐
│  lib/data.ts             │   ← "pintu tunggal" data
│  getAllReferences() dll  │      (Fase 1: baca mock)
│                          │      (Fase 2: baca Notion)  ← yang kita ganti
└───────────┬──────────────┘
            ▼
┌─────────────────────────┐
│  Komponen React (UI)     │   ← TIDAK DIUBAH sama sekali
│  Hero, Library, SeriesMap│      hanya memanggil lib/data.ts
└───────────┬──────────────┘
            ▼
┌─────────────────────────┐
│  Landing page di browser │   🎉
│  (Vercel, publik)        │
└─────────────────────────┘
```

**Inti yang harus dipahami pemula:** kita hanya mengganti **satu lapisan**
(`lib/data.ts` + tambah `lib/notion.ts`). Semua UI yang sudah cantik dari
Fable 5 tetap utuh.

---

## 2. Peta Pemetaan — Database Notion → Entitas Landing Page

Ini "kamus terjemahan". Satu database Notion bisa jadi satu (atau lebih)
entitas di landing page.

```
NOTION                              LANDING PAGE
─────────────────────────────       ────────────────────────────────
Areas/Resources [PARA]        ───►  Topic      (pengelompok)
  (Type: Area/Resource)

Notes [PARA]                  ───►  Reference  (section "Perpustakaan")
  Tag = Reference / Web Clip          ↳ tampil di #library

Notes [PARA]                  ───►  Reflection (section "Catatan")
  Tag = Journal                       ↳ tampil di #discussion

Projects [PARA]               ───►  Stage      (section "Peta Riset")
  (Status: Planned/Ongoing/Done)      ↳ tampil di #series + jadi Hero

Tasks [PARA]                  ───►  Action     (checklist di halaman baca)
  (Status: To Do/Doing/Done)          ↳ tampil di #chapter
```

> Catatan: 1 database `Notes [PARA]` melahirkan 2 entitas berbeda
> (**Reference** vs **Reflection**), dibedakan lewat **Tag**-nya.

---

## 3. Peta Properti — Field Notion → Field Kode

### Notes (Tag Reference) → Reference

```
Notion property        →   lib/types.ts (Reference)
──────────────────         ─────────────────────────
Name (title)           →   title
Author (rich text)     →   author
Excerpt (rich text)    →   excerpt / description
URL                    →   url
Tags (Reference/…)     →   type
Area/Resource (rel)    →   topicIds[]
Read Status (select)   →   readStatus
Read Progress (number) →   readProgress
Order Index (number)   →   (urutan tampil)
StudiOS (checkbox)     →   FILTER: hanya true yang diambil
[isi halaman]          →   content (Markdown)
```

### Projects → Stage

```
Notion property        →   lib/types.ts (Stage)
──────────────────         ─────────────────────
Name (title)           →   title
Status                 →   status (Planned/Ongoing/Done)
Description (rich text)→   description
Area (relation)        →   topicIds[]  ← proyek bernaung di Area mana
Pos X (number)         →   posX      ← posisi node peta (per area!)
Pos Y (number)         →   posY      ← posisi node peta (per area!)
Dependencies (rel→self)→   dependencyIds[]  ← garis antar node
Order Index (number)   →   sortOrder ← berlaku PER AREA, boleh mulai 1 lagi
StudiOS (checkbox)     →   FILTER
[isi halaman]          →   content (Markdown)
```

> **Multi-area:** Peta Riset menggambar SATU KANVAS PER AREA (tab pemilih
> muncul otomatis bila ada >1 area berproyek). Karena itu `Pos X/Y` dan
> `Order Index` tidak akan saling menimpa antar area — tiap area bebas
> menomori proyeknya 1, 2, 3, … dari awal. Proyek yang relasi `Area`-nya
> kosong masuk tab "Tanpa area".

### Tasks → Action

```
Notion property        →   lib/types.ts (Action)
──────────────────         ─────────────────────
Name (title)           →   title
Status                 →   status (To Do/Doing/Done)
DueDate (date)         →   due
Project (relation)     →   targetId (nempel ke Stage mana)
StudiOS (checkbox)     →   FILTER
```

---

## 4. Peta Layar — Bagian Mana Muncul Dari Mana

```
┌────────────────────────────────────────────────┐
│  MASTHEAD    Riset · nav · [toggle tema]         │  ← statis
├────────────────────────────────────────────────┤
│  HERO                                            │
│    Judul   ← Projects yang Status = Ongoing      │
│    Aside   ← 5 Notes(Reference) terbaru          │
├────────────────────────────────────────────────┤
│  #library  PERPUSTAKAAN                          │
│    filter  ← by Read Status                      │
│    daftar  ← semua Notes(Reference) StudiOS✅    │
│            → klik → /reference/[id]               │
├────────────────────────────────────────────────┤
│  #series   PETA RISET (SVG)                      │
│    tab     ← satu tab per Area yang punya proyek │
│    node    ← Projects StudiOS✅ di area terpilih │
│    posisi  ← Pos X / Pos Y (per area)             │
│    garis   ← Dependencies                         │
│    warna   ← Status (Done/Ongoing/Planned)        │
├────────────────────────────────────────────────┤
│  #chapter  HALAMAN BACA                          │
│    isi     ← [isi halaman] Notion → Markdown     │
│    checklist ← Tasks yang Project = tahap ini    │
├────────────────────────────────────────────────┤
│  #discussion  CATATAN & REFLEKSI                 │
│    daftar  ← Notes(Journal) StudiOS✅            │
└────────────────────────────────────────────────┘
```

---

## 5. Analogi Sederhana

Bayangkan landing page seperti **etalase toko**:

- **Notion** = gudang (semua barang, termasuk yang belum siap jual).
- **Checkbox `StudiOS`** = stiker "PAJANG DI ETALASE".
- **`lib/notion.ts`** = pegawai yang ambil barang berstiker dari gudang,
  bersihkan, kasih label harga.
- **`lib/data.ts`** = pintu antara gudang dan etalase.
- **Komponen UI** = rak etalase yang sudah didesain rapi (dari Fable 5).
- **Vercel** = tokonya sendiri, yang bisa dikunjungi orang di internet.

Kamu cukup urus **gudang (Notion)** dan tempel **stiker (StudiOS)**.
Sisanya jalan sendiri.
```
