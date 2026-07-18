# The Deck — Panduan Widget (untuk diisi dari Notion)

**The Deck** adalah strip widget di bawah header beranda: background HTML
interaktif, jam, foto profil, callout kutipan, dan kalender. Semuanya diatur
dari satu database Notion — ubah di Notion, muncul di situs ≤60 detik, tanpa
menyentuh kode.

Kalau database belum dibuat / env belum diisi, beranda tampil seperti biasa
tanpa deck (tidak error). Jadi aman disiapkan kapan saja.

---

## 1. Buat database `Widgets [NaNOS]`

Buat database baru di Notion (inline atau full page), lalu buat properti berikut
— **nama persis, huruf besar-kecil sama** (spasi ekstra ditoleransi, tapi lebih
baik rapi):

| Properti | Tipe | Isinya |
|---|---|---|
| `Name` | Title | label bebas, mis. "Jam utama" |
| `Type` | Select | salah satu: `Background` `Clock` `Profile` `Callout` `Calendar` |
| `Enabled` | Checkbox | centang = tampil; kosong = sembunyi (tanpa hapus baris) |
| `Order` | Number | urutan kiri→kanan (0, 1, 2, …) |
| `Content` | Text | isi teks (lihat per tipe) |
| `URL` | URL | Profile: link foto |
| `Config` | Text | opsi `kunci=nilai`, satu per baris (lihat di bawah) |

Satu baris = satu widget.

## 2. Hubungkan integrasi + isi env

1. Di database itu: menu `•••` → **Connections** → pilih integrasi Notion yang
   sama dengan yang dipakai situs (yang tokennya di `NOTION_TOKEN`).
2. Salin **Database ID**: dari URL Notion database, ambil 32 karakter hex
   (bagian sebelum `?v=`). Contoh URL
   `notion.so/workspace/`**`20f1a2b3c4d5e6f78901234567890abc`**`?v=...`.
3. Tambahkan ke `.env.local` (untuk dev) **dan** Environment Variables di Vercel
   (untuk produksi), lalu redeploy:
   ```
   NOTION_DB_WIDGETS=20f1a2b3c4d5e6f78901234567890abc
   ```

## 3. Isi per tipe widget

### Clock — jam
- `Type` = `Clock`
- `Config` (satu opsi per baris):
  ```
  format=12
  showDay=true
  label=Local time
  ```
  - `format` = `12` (pakai AM/PM) atau `24` (default). 
  - `showDay=true` menampilkan nama hari.
  - `label` teks kecil di atas jam (opsional).

### Profile — foto + nama
- `Type` = `Profile`
- **Foto** (opsional) — dua cara mudah:
  1. Tempel link gambar langsung ke kolom `URL` (link yang berakhir .jpg/.png;
     dari web: klik kanan gambar → *Copy image address*), **atau**
  2. Beri **Page Icon** (gambar) atau **Page Cover** pada baris itu di Notion —
     otomatis dipakai sebagai foto, tanpa perlu link.
  3. Kalau dikosongkan → tampil inisial nama (mis. "B"). Aman.
- **Nama & tagline** di kolom `Content` — cukup satu baris pakai pemisah `|`:
  ```
  Bariandono | peneliti PKM
  ```
  (Boleh juga dua baris pakai Shift+Enter, tapi `|` paling gampang.)

### Callout — kutipan
- `Type` = `Callout`
- `Config`: `icon=🍀` (emoji tunggal, default 💡)
- `Content` = teks kutipan.

### Calendar — kalender bulan berjalan
- `Type` = `Calendar`
- `Config` (opsional):
  ```
  startMonday=true
  showDots=true
  ```
  - `startMonday` = mulai Senin (default) atau `false` untuk mulai Minggu.
  - `showDots` = titik merah pada hari yang punya **tugas jatuh tempo** (dari
    Work Board / database Tasks). `false` untuk mematikannya.

### Background — HTML interaktif wide
- `Type` = `Background`, `Enabled` ✓
- `Config`: `height=200` (tinggi px; default 200)
- **Isi HTML di body halaman** widget itu (bukan di properti): buka halaman
  baris tersebut, lalu tempel **satu blok kode berbahasa `html`**. Di Notion:
  ketik `/code`, pilih Code, set bahasa ke **HTML**, tempel HTML-mu.
  ````
  ```html
  <canvas id="c"></canvas>
  <script> /* animasi apa pun */ </script>
  ```
  ````
  - Boleh canvas, animasi CSS, SVG, apa pun. Berjalan terisolasi
    (`sandbox="allow-scripts"`) — aman.
  - Bisa pakai isi file uji `public/nanos-butterfly.html` sebagai HTML pertama.
  - Catatan: gambar dari internet mungkin lambat/terblokir di preview; animasi
    murni CSS/canvas paling mulus.

## 4. Kalau widget tidak muncul — cek ini

1. **`Enabled` dicentang?** Baris tanpa centang sengaja disembunyikan.
2. **Integrasi ter-connect?** Database `•••` → Connections → integrasi situs
   harus ada. Tanpa ini, Notion menolak akses dan deck kosong.
3. **Env terisi & benar?** `NOTION_DB_WIDGETS` harus 32 hex ID database yang
   benar, di `.env.local` (dev) dan Vercel (produksi). Setelah ubah env di
   Vercel, **redeploy**.
4. **Tunggu ≤60 detik.** Situs me-refresh data Notion tiap 60 detik (ISR).
5. **`Type` salah eja?** Harus persis `Background`/`Clock`/`Profile`/`Callout`/
   `Calendar`. Tipe lain diabaikan.
6. **Background tak tampil?** Pastikan ada blok ```` ```html ```` di body
   halaman dan `Enabled` dicentang.

---

*Teknis: data ditarik `getNotionWidgets()` (`lib/notion.ts`) → `getWidgets()`
(`lib/data.ts`, tanpa snapshot — widget kosmetik) → `WidgetDeck`
(`components/WidgetDeck.tsx`). Nama properti dicocokkan toleran spasi/kapital.*
