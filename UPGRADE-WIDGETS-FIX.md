# UPGRADE-WIDGETS-FIX.md — Perbaikan layout mobile + polish widget deck

> Lanjutan `UPGRADE-WIDGETS.md` (W1–W4 sudah selesai). Sesi ini fokus BUG FIX
> layout mobile (viewport bisa di-pinch, header overflow, deck gak simetris)
> + polish 2 widget (Clock model baru, Activity/Contribution grid). Kerjakan
> **satu task per iterasi**, urut F1 → F4, centang `[x]` + 1 baris Log per
> task, verifikasi mobile viewport (~375px, tanpa zoom/pinch) SEBELUM lanjut
> task berikutnya.

---

## A. Masalah terverifikasi (dari screenshot user, JANGAN riset ulang)

1. **Viewport bisa di-pinch di mobile** → hampir pasti tidak ada
   `<meta name="viewport" content="width=device-width, initial-scale=1">` di
   `app/layout.tsx`, atau ada tapi tanpa `maximum-scale=1, user-scalable=no`
   (atau elemen tertentu overflow horizontal sehingga browser mobile mengizinkan
   pinch-to-fit). Cek dua-duanya.
2. **Menu header kanan tidak terjangkau** — nav (`Work Board`, `Shelf`,
   `Research Map`, `Reading...`) melebar keluar viewport, tidak collapse ke
   hamburger/menu mobile. Perlu breakpoint responsif nyata, bukan sekadar
   font kecil.
3. **Grid Activity ("ACTIVITY — LAST TWELVE WEEKS")** kelebaran (12 minggu ×
   7 hari + label bulan + label hari) sehingga mendorong layout horizontal
   scroll / pinch. Sel juga masih `border-radius` (bulat/oval), padahal mau
   tegas kotak siku.
4. **Card kanan (Local Time / Clock)** kosong-lapang tidak proporsional
   dengan card kiri (Activity) di mobile — dua kolom grid tidak align tinggi
   dan tidak terasa presisi/simetris.
5. **Clock model** sekarang: dua kotak digital besar `23 : 08` (flip-clock
   sederhana). User minta dicoba model baru (lihat opsi di task F3).

## B. Prinsip perbaikan (berlaku semua task)

- **Mobile-first, no pinch**: setelah fix, buka di device width 360–414px —
  TIDAK ada elemen yang melebar dari viewport, TIDAK ada horizontal scroll,
  TIDAK perlu pinch untuk baca apa pun termasuk menu.
- **Simetris & presisi**: dua kolom widget row (mis. Activity vs Clock) harus
  align tinggi (`align-items: stretch` / grid row height sama), padding sisi
  kiri-kanan section konsisten dengan Masthead & Hero (pakai token spacing
  yang sudah ada, jangan angka baru sembarangan).
- **Fail-soft tetap berlaku** (guardrail H dari file induk): perubahan ini
  murni CSS/layout + 1 komponen (Clock) + 1 komponen (Calendar/Activity),
  TIDAK mengubah kontrak Notion, TIDAK mengubah `lib/notion.ts` / `lib/data.ts`
  kecuali memang perlu field baru untuk Activity (lihat F2).
- Cek tema **dim DAN light** tiap task selesai.
- `npx tsc --noEmit` bersih tiap task selesai.

---

## C. Task F1 — Viewport & header responsif (mobile no-pinch)  `[x]`

- `app/layout.tsx`: pastikan ada
  `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />`
  di `<head>` (via Next `viewport` export atau metadata API — cek konvensi
  Next version yang dipakai repo ini, jangan asal taruh tag manual kalau ada
  cara resmi `export const viewport`).
  - **Catatan aksesibilitas**: `user-scalable=no` mengunci pinch-zoom untuk
    SEMUA konten, termasuk pembaca low-vision yang butuh zoom sah. Alternatif
    lebih aman: **jangan matikan user-scalable**, cukup pastikan tidak ada
    overflow horizontal (root cause sebenarnya) — pinch normal jadi tidak
    "kepaksa" karena tidak ada elemen lebar yang mendorong layout. Diskusikan/
    pilih salah satu, tapi default: **perbaiki overflow, biarkan zoom aktif**.
- Audit elemen yang melebihi `100vw` di breakpoint ≤480px: nav header,
  `.deck-row`, grid Activity — kemungkinan besar akar masalah adalah nav
  header (item menu di satu baris tanpa wrap/collapse) MENDORONG body lebih
  lebar dari viewport, sehingga mobile browser mengizinkan pinch/scroll-x
  untuk seluruh halaman meskipun section lain sebenarnya sudah pas.
- Tambahkan breakpoint nav (`app/layout.tsx` + CSS Masthead) ≤768px atau
  ≤640px: nav item disembunyikan ke **menu hamburger** (button toggle, panel
  dropdown/off-canvas berisi semua link: Today, Library, Areas, Work Board,
  Shelf, Research Map, Reading...). Gunakan token warna/font yang sama
  (`--ink`, `--serif-body`/sans yang dipakai nav). Logo `R. Research` tetap
  kiri, hamburger kanan.
- Pastikan hamburger panel sendiri TIDAK overflow (max-width 100%, item
  full-width stack vertikal, cukup padding sentuh ≥44px tinggi per item).
- **Acceptance:** buka DevTools mobile emulation 375×667 (iPhone SE) dan
  390×844 (iPhone 12) — tidak ada horizontal scrollbar di halaman manapun,
  semua nav item terjangkau via hamburger tanpa pinch, `tsc` bersih.

## D. Task F2 — Grid Activity: 8 minggu, tanpa judul/legend, sel kotak tegas  `[x]`

- Cari komponen Activity/Contribution grid saat ini (kemungkinan
  `DeckActivity` atau bagian dari widget lain yang belum terdaftar di
  `UPGRADE-WIDGETS.md` — **cek dulu apakah ini widget ke-6 yang ditambahkan
  di luar 5 tipe awal (Background/Clock/Profile/Callout/Calendar), atau
  bagian dari komponen lain**. Jangan asumsikan lokasi file, `grep` dulu
  string "TWELVE WEEKS" / "CONTRIBUTIONS" / "ACTIVITY".
- Ubah rentang data dari **12 minggu → 8 minggu** (constant/config, mis.
  `WEEKS = 8`, bukan hardcode berulang di JSX).
- **Hapus** heading `"ACTIVITY — LAST N WEEKS"` dan counter
  `"N CONTRIBUTIONS"` dari tampilan (hapus elemen, bukan hanya
  `visibility:hidden` — biar tidak makan ruang).
- **Hapus legend** (label bulan `Apr/May/Jun/Jul` di atas grid, label hari
  `Mon/Wed/Fri` di kiri) — user minta tanpa judul dan tanpa legend sama
  sekali, grid polos.
- **Bentuk sel**: pastikan `border-radius: 0` (atau nilai sangat kecil
  ≤2px kalau demi anti-aliasing halus) — saat ini terlihat oval/bulat,
  ganti jadi kotak siku tegas.
- **Palet warna intensitas**: ganti dari hijau (default GitHub-style) ke
  skala **merah → oranye → kuning → ungu gelap**, bebas urutan/logika
  intensitas (user eksplisit bilang "bebas logika activitynya" — artinya
  tidak perlu skala kontribusi-rendah-ke-tinggi yang baku, cukup 4–5 level
  warna dari palet tsb yang enak dipandang, mapping ke count seperti biasa
  boleh tapi urutan warna bebas dipilih, bukan harus makin gelap = makin
  aktif). Definisikan sebagai token CSS baru di akhir `globals.css` mengikuti
  pola `--deck-*` yang sudah ada, cek kontras cukup di tema dim & light.
- **Acceptance:** grid tampil 8 kolom minggu, tanpa heading/legend apa pun,
  sel kotak tegas tanpa radius, warna merah/oranye/kuning/ungu-gelap, grid
  tidak overflow di 375px width, `tsc` bersih, dim & light OK.

## E. Task F3 — Model Clock baru  `[x]`

Ganti tampilan `DeckClock` dari flip-clock 2-kotak (`HH : MM` besar) ke model
baru. Ajukan 2 opsi ke user sebelum implementasi (atau pilih salah satu bila
user sudah tentukan di percakapan sebelumnya) — **jangan langsung pilih
sendiri**, karena ini murni preferensi visual:

- **Opsi A — Analog minimal**: jam analog SVG garis tipis (token `--rule`
  untuk lingkaran, `--accent` untuk jarum detik), tanpa angka, elegan ala
  editorial. Tetap hydration-safe (render kosong/statis di SSR, jarum
  bergerak setelah mount).
- **Opsi B — Digital senyap satu baris**: teks tunggal `--serif-display`
  besar `23:08` (tanpa kotak kartu terpisah, tanpa border), label kecil
  `LOCAL TIME` di atas tetap dipertahankan atau dihapus (tanya user), lebih
  menyatu ke background card daripada 2 kartu terpisah yang kaku.

Setelah dipilih, implementasi:
- Tetap `"use client"`, hydration-safe (state awal null/statis, isi di
  `useEffect`), tick 1 detik dengan cleanup interval (pola sama seperti versi
  lama, jangan regresi bug hydration).
- Hormati `config.format` (12/24) dan `config.showDay` dari kontrak Notion
  yang sudah ada (bagian B `UPGRADE-WIDGETS.md`) — jangan putus kompatibilitas
  Config existing.
- `prefers-reduced-motion`: kalau Opsi A (jarum analog), hentikan animasi
  halus jarum (loncat per detik, bukan easing kontinu) saat reduced-motion
  aktif — sudah ada pola serupa di guardrail flip-clock lama, ikuti pola itu.
- **Acceptance:** clock baru tampil benar di card kanan, proporsional secara
  visual dengan card Activity di sebelahnya (lihat task F4 untuk align
  tinggi), format 12/24 & showDay masih berfungsi, tsc bersih, dim & light OK.

## F. Task F4 — Simetri & presisi dua-kolom (Activity vs Clock card)  `[x]`

- Pastikan `.deck-row` (atau container spesifik dua card ini) pakai
  `align-items: stretch` sehingga card Activity dan card Clock **sama
  tinggi**, bukan Clock lapang kosong seperti di screenshot.
- Padding internal kedua card disamakan (token spacing existing, jangan
  angka baru kecuali benar-benar tidak ada token yang pas — kalau perlu
  token baru, tambahkan ke grup `--deck-*` yang sudah ada polanya).
- Konten Clock (yang sekarang mengambang di tengah card kosong) diposisikan
  center vertikal-horizontal secara sengaja (`display:flex; align-items:
  center; justify-content:center`) supaya terlihat presisi, bukan
  kebetulan-mepet-atas seperti versi lama.
- Cek juga border/rule antar dua card konsisten ketebalan & warna
  (`--rule`) dengan card lain di beranda (Masthead, Hero) — tidak boleh ada
  yang terasa lebih tebal/tipis sebelah.
- **Acceptance:** screenshot mobile 375px dua card ini terlihat simetris
  (tinggi sama, padding sama, konten center rapi), tsc bersih, dim & light OK.

---

## G. GUARDRAILS tambahan (atas `UPGRADE-WIDGETS.md` bagian H)

1. Task ini TIDAK mengubah kontrak database `Widgets [NaNOS]` di Notion —
   kalau Activity grid ternyata sumber datanya bukan dari Notion (mis.
   hardcoded/dummy `22 CONTRIBUTIONS`), tetap TIDAK perlu bikin DB baru;
   cukup jadikan constant lokal dulu, tanyakan ke user kalau ternyata perlu
   sumber data nyata.
2. Jangan sentuh `.deck` struktur besar dari W1–W4 kecuali baris CSS yang
   memang relevan ke bug ini (viewport, grid Activity, Clock).
3. `user-scalable=no` HANYA dipakai kalau user eksplisit setuju setelah
   dikasih tahu trade-off aksesibilitasnya (lihat catatan di F1) — default
   perbaiki root cause overflow, bukan mengunci zoom.
4. Verifikasi tiap task: `npx tsc --noEmit` + preview di breakpoint 375px
   DAN desktop biasa (jangan sampai fix mobile merusak desktop), tema dim
   DAN light.
5. Satu task per iterasi, commit per task, centang `[x]` + Log 1 baris.

## Log hasil (diisi per task selesai)

- **F1** — `export const viewport` (Next 16, zoom TIDAK dikunci — root cause overflow diperbaiki); nav collapse ke hamburger `MobileNav` di ≤768px (panel dropdown 9 link, tinggi sentuh 44px), kbd ⌘K disembunyikan di touch; verifikasi 375/390px scrollWidth == clientWidth (no h-scroll), desktop 1280px utuh, dim & light OK, tsc bersih.
- **F2** — `DeckActivity` (widget ke-6, data heatmap dari page.tsx — kontrak Notion utuh): `WEEKS = 8`, heading/counter/legend/label bulan-hari DIHAPUS dari DOM; grid 8 kolom × 7 baris (`grid-auto-flow: column`), sel 12px `border-radius: 0`, palet token baru `--deck-heat-1..4` (merah/oranye/kuning-mustard/ungu — varian terang di dim); grid ter-center, 375px no overflow, tsc bersih, dim & light OK.
- **F3** — User memilih **Opsi B (digital senyap satu baris)** + label LOCAL TIME dipertahankan; `HH:MM` tunggal `--serif-display` 44px (38/34px di ≤768/≤480) tanpa kotak/border, flip animation + keyframes dihapus (tak ada motion tersisa → guardrail reduced-motion tak dibutuhkan lagi); hydration-safe & tick 1 dtk dipertahankan, `config.format` 12/24 + `showDay` tetap berfungsi; tsc bersih, dim & light OK.
- **F4** — `.deck-row` sudah `align-items: stretch` + padding/border card sudah seragam (audit, tanpa perubahan); akar asimetri: ≤480px deck-row jadi 1 kolom (stack) → diubah `repeat(2, 1fr)` sehingga Activity|Clock berpasangan; terukur di 375px: kedua card 164×128 identik, padding 12px sama, border 1px `--rule` sama, konten center presisi (deviasi 0px dua sumbu), Callout|Calendar ikut sepasang 170px; desktop 4 card 262px seragam; tsc bersih, dim & light OK.
- **F5 (redesign ala referensi Notion user)** — `.deck-grid` 3 zona: Calendar kiri (300px) · tengah lebar (Activity 14 minggu sel fleksibel 1fr + caption italic, Weather baru di bawahnya) · kanan (Clock ANALOG SVG dial `--rule`/jarum detik `--accent` + digital kecil & Callout di bawahnya); heatmap `lib/data.ts` 84→98 hari; palet heat diganti lapisan warna theme `color-mix(--accent)` muda/sedang/gelap (+heat-4 dibalik terang di dim); `DeckWeather` Open-Meteo tanpa API key (Pontianak, current + 5 hari, fail-soft → hilang senyap); ≤1024px: Calendar|Clock sepasang, Activity+Weather full-width; verifikasi 375px no overflow (98 sel tampil), weather live 26°C, dim & light OK, tsc bersih.
