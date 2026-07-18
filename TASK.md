# TASK.md — Peta Jalan PKM Riset sampai Selesai

> Untuk pemula. Kerjakan **berurutan dari atas ke bawah**. Setiap task punya
> tanda ketergantungan. Jangan loncat ke task yang "🔒 terkunci" sebelum
> prasyaratnya ✅ selesai.
>
> **Status sekarang:** Fase 1 (frontend + mock data oleh Fable 5) **SUDAH SELESAI**.
> Build sukses, semua halaman render. Kita mulai dari Fase 2.

---

## Legenda

- `[ ]` = belum dikerjakan · `[x]` = selesai
- **▶️ SEQUENTIAL** = harus dikerjakan urut, satu per satu (hasilnya dipakai task berikutnya)
- **⚡ PARALEL** = boleh dikerjakan kapan saja / bersamaan (tidak saling menunggu)
- **🔒 depends on:** = terkunci sampai task yang disebut selesai

---

## FASE 0 — Persiapan Akun & Alat (sekali saja) ⚡ PARALEL

Ini semua bisa kamu urus kapan saja, tidak saling bergantung. Selesaikan
dulu supaya Fase 2 lancar.

- [ ] **0.1** Punya akun **Notion** dengan PARA Dashboard 2 (sudah ✅ — punyamu).
- [ ] **0.2** Buat akun **GitHub** (gratis) → https://github.com/signup
      _Fungsi: tempat menyimpan kode online + jembatan ke Vercel._
- [ ] **0.3** Buat akun **Vercel** (gratis) → https://vercel.com/signup
      → pilih **"Continue with GitHub"** (biar langsung tersambung).
      _Fungsi: server yang menayangkan landing page-mu ke internet._
- [ ] **0.4** Install **Git** di komputer (kalau belum) → https://git-scm.com/download/win
      _Cek sudah terinstall: buka terminal, ketik `git --version`._

---

## FASE 1 — Frontend + Mock Data ✅ SELESAI (oleh Fable 5)

Tidak ada yang perlu dikerjakan. Ini catatan bahwa fondasinya sudah beres:

- [x] Struktur project Next.js + komponen UI (Forge)
- [x] `lib/types.ts` — 5 entitas (Topic, Reference, Stage, Action, Reflection)
- [x] `lib/data.ts` — lapisan data (fungsi async, siap di-swap ke Notion)
- [x] `lib/mock-data.ts` — data dummy realistis (riset PKM)
- [x] Routing: `/`, `/reference/[id]`, `/stage/[id]`
- [x] `next build` sukses, TypeScript lolos

**Kunci arsitektur:** semua komponen UI **hanya** memanggil fungsi dari
`lib/data.ts`. Jadi saat Fase 2 kita ganti isi fungsi itu dari "baca mock"
jadi "baca Notion", **tidak ada satu komponen pun yang perlu diubah.**

---

## FASE 2 — Siapkan Notion sebagai Sumber Data ▶️ SEQUENTIAL

> Baca dulu: **PANDUAN-NOTION.md** (struktur input) dan **PETA-DATA.md** (peta relasi).
> Fase ini soal MENYIAPKAN DATA di Notion, belum ngoding.

- [x] **2.1** Tambah properti baru ke database Notion sesuai **PANDUAN-NOTION.md §2**.
      Minimal yang wajib: `StudiOS` (checkbox), `Order Index` (number).
      Lainnya (Read Status, Read Progress, Pos X/Y) menyusul di 2.3.
      **🔒 depends on:** membaca PANDUAN-NOTION.md

- [x] **2.2** Centang checkbox **`StudiOS = ✅`** pada setiap item yang mau
      tampil di landing page. Yang tidak dicentang = tidak tampil.
      _Ini "saklar tayang"-mu. Contoh dari screenshot-mu: catatan_
      _"Ringkasan Sistematika Bab I–III" sudah dicentang StudiOS._
      **🔒 depends on:** 2.1

- [x] **2.3** Isi properti pelengkap pada item yang sudah dicentang:
      Read Status, Read Progress, Order Index, Pos X/Pos Y (untuk peta riset).
      Panduan angka posisi ada di **PANDUAN-NOTION.md §4**.
      **🔒 depends on:** 2.2

- [x] **2.4** Buat **Notion Integration** & ambil token.
      Langkah detail di **PANDUAN-NOTION.md §5**. Hasilnya: `NOTION_TOKEN`
      (kode rahasia `secret_xxx`).
      **⚡ PARALEL** — bisa dikerjakan sambil 2.1–2.3.

- [x] **2.5** **Share** tiap database PARA ke Integration itu (klik `•••` →
      Connections → pilih integration-mu). Tanpa langkah ini, token tidak
      bisa membaca database.
      **🔒 depends on:** 2.4

- [x] **2.6** Catat **Database ID** tiap database (4 database PARA).
      Cara ambil ID di **PANDUAN-NOTION.md §6**.
      **🔒 depends on:** 2.5

---

## FASE 3 — Sambungkan Kode ke Notion ▶️ SEQUENTIAL

> Ini bagian ngoding. **Kamu tidak harus nulis sendiri** — minta aku (AI)
> yang tulis, kamu tinggal review & jalankan. Task di sini urut ketat.

- [x] **3.1** Buat file `.env.local` di folder `pkm-riset/` berisi
      `NOTION_TOKEN` dan semua Database ID.
      _File ini RAHASIA — sudah otomatis di-ignore git (aman)._
      **🔒 depends on:** 2.4, 2.6

- [x] **3.2** Install library Notion:
      ```
      npm install @notionhq/client
      ```
      **🔒 depends on:** 3.1

- [x] **3.3** Buat `lib/notion.ts` — berisi:
      (a) koneksi ke Notion, (b) fungsi "transform" yang mengubah 1 halaman
      Notion → objek Reference/Stage/dll sesuai `lib/types.ts`.
      _Pola extractor sudah ada contohnya di `projects/studios/app/scripts/sync.js`._
      **🔒 depends on:** 3.2

- [x] **3.4** Ganti isi fungsi di `lib/data.ts` satu per satu:
      dari `return mock` → `return hasil query Notion` (lewat `lib/notion.ts`).
      **Filter wajib di setiap query: hanya ambil item dengan `StudiOS = true`.**
      **🔒 depends on:** 3.3

- [x] **3.5** Uji lokal: `npm run dev` → buka http://localhost:3000.
      Pastikan data yang muncul adalah data **asli dari Notion**, bukan mock.
      **🔒 depends on:** 3.4

- [x] **3.6** Tambah **ISR** (auto-refresh): tulis `export const revalidate = 60;`
      di tiap `page.tsx`. Artinya halaman menyegarkan data dari Notion tiap 60 detik.
      **🔒 depends on:** 3.5

---

## FASE 4 — Deploy ke Internet ▶️ SEQUENTIAL

- [ ] **4.1** Commit & push project ke GitHub (aku bantu perintahnya).
      **🔒 depends on:** Fase 3 selesai (atau bisa deploy versi mock dulu di §4-alt)

- [ ] **4.2** Di Vercel: **Add New Project** → pilih repo GitHub-mu → Import.
      **🔒 depends on:** 4.1

- [ ] **4.3** Di Vercel, isi **Environment Variables**: salin isi `.env.local`
      (NOTION_TOKEN + Database IDs) ke Settings → Environment Variables.
      _Wajib — server Vercel tidak punya file `.env.local`-mu._
      **🔒 depends on:** 4.2

- [ ] **4.4** Klik **Deploy**. Tunggu ±2 menit. Dapat URL publik
      (`https://pkm-riset-xxx.vercel.app`).
      **🔒 depends on:** 4.3

- [ ] **4.5** Buka URL publik, cek semua berfungsi. Selesai. 🎉
      **🔒 depends on:** 4.4

### §4-alt — Deploy versi MOCK dulu (opsional, disarankan untuk pemula)

Kalau mau lihat hasil online **sebelum** repot dengan Notion, kamu boleh
deploy versi mock (Fase 1) lebih dulu: lakukan 4.1 → 4.2 → 4.4 (skip 4.3).
Nanti setelah Fase 3 selesai, tinggal push ulang → Vercel deploy otomatis.

---

## FASE 5 — Perawatan Rutin ⚡ PARALEL (setelah live)

- [ ] **5.1** Update riset = cukup edit di **Notion**. Landing page ikut berubah
      sendiri (karena ISR 60 detik). **Tidak perlu ngoding lagi.**
- [ ] **5.2** Mau item baru tampil? Centang `StudiOS ✅` di Notion. Selesai.
- [ ] **5.3** Mau ubah tampilan/fitur? Baru sentuh kode + push ke GitHub
      (Vercel auto-deploy tiap push).

---

## Ringkasan Jalur Kritis (Critical Path)

Urutan yang TIDAK BISA diloncati:

```
0.2 GitHub ─┐
0.3 Vercel ─┤
            ▼
2.1 → 2.2 → 2.3        (siapkan data Notion)
2.4 → 2.5 → 2.6        (siapkan akses Notion)  ← 2.4 bisa paralel dgn 2.1
            ▼
3.1 → 3.2 → 3.3 → 3.4 → 3.5 → 3.6   (ngoding koneksi — urut ketat)
            ▼
4.1 → 4.2 → 4.3 → 4.4 → 4.5          (deploy — urut ketat)
```

**Estimasi waktu pemula:**
- Fase 0: 30 menit
- Fase 2: 1–2 jam (paling banyak isi-isi data di Notion)
- Fase 3: 1 jam (kalau aku yang tulis kodenya, kamu tinggal review)
- Fase 4: 30 menit

---

## Kapan panggil aku (AI)

- **Fase 3 seluruhnya** → bilang: *"lanjut Fase 3, tulis lib/notion.ts nya"*.
  Aku butuh kamu sudah selesai sampai 2.6 (punya token + database ID).
- **Kalau error** → tempel pesan error-nya, aku bantu baca.
- **Fase 4** → bilang *"bantu deploy"*, aku kasih perintah git satu-satu.
