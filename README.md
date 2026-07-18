# Riset — Dasbor Riset Pribadi (PARA)

Landing page Next.js (App Router, TypeScript) untuk memvisualisasikan data riset PKM
dari Notion PARA Dashboard. Desain diporting utuh dari template "Forge" (Fraunces,
Newsreader, JetBrains Mono, paper grain, tema dim/light).

## Menjalankan

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # produksi
```

## Struktur

| Path | Isi |
| --- | --- |
| `app/globals.css` | CSS Forge disalin utuh + blok kecil "Adaptasi Next.js" (penambahan saja) |
| `app/page.tsx` | Home: Hero, Perpustakaan, Peta Riset, Baca, Catatan & Refleksi |
| `app/reference/[id]/` | Detail Reference (halaman baca) |
| `app/stage/[id]/` | Detail Stage (halaman baca) |
| `lib/types.ts` | Tipe 5 entitas + komentar pemetaan ke database PARA Notion |
| `lib/mock-data.ts` | Mock data: 3 Topics, 5 References, 5 Stages, 8 Actions, 4 Reflections |
| `lib/data.ts` | **Lapisan data** — titik tukar ke Notion API |
| `lib/markdown.ts` | Render Markdown (marked) → markup khas Forge + TOC |
| `components/` | Masthead, Hero, LibrarySection, SeriesMap, ChapterReader, Marginalia, dst. |

## Integrasi Notion (untuk pengembang backend)

Semua komponen UI membaca data HANYA lewat fungsi async di `lib/data.ts`
(`getAllTopics`, `getAllReferences`, `getReference`, `getAllStages`, `getStage`,
`getOngoingStage`, `getActionsFor`, `getReflectionsFor`, dll.).

Untuk menyambungkan Notion: ganti isi fungsi-fungsi itu dengan panggilan Notion API
dan petakan properti database sesuai komentar di `lib/types.ts`:

- Topic ⇄ `Areas/Resources [PARA]` (Type: Area/Resource)
- Reference ⇄ `Notes [PARA]` (Tags: Reference/Web Clip; relasi `Area/Resource`)
- Stage ⇄ `Projects [PARA]` (Status: Planned/Ongoing/Done)
- Action ⇄ `Tasks [PARA]` (Status: To Do/Doing/Done; relasi `Project` maks 1)
- Reflection ⇄ `Notes [PARA]` (Tags: Journal)

Catatan: `posX`/`posY`/`sortOrder`/`dependencyIds` untuk Peta Riset belum ada di
database Notion — tambahkan sebagai properti Number/Relation di `Projects [PARA]`,
atau simpan sebagai konfigurasi statis di sisi frontend.

## Deploy ke Vercel

```bash
npx vercel        # dari folder ini, ikuti prompt login
npx vercel --prod
```

Atau: push repo ke GitHub → import di vercel.com → root directory arahkan ke
`projects/Zai PARA PKM/pkm-riset`. Tidak ada environment variable yang dibutuhkan
selama masih memakai mock data.
