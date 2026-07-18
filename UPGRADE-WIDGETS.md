# UPGRADE-WIDGETS.md — "The Deck": strip widget Notion-driven di bawah header

> Blueprint eksekusi untuk sesi Claude berikutnya (Opus). Tujuan: di beranda,
> ANTARA header (Masthead) dan Hero "Studi Literatur", tambahkan **strip widget
> ala dashboard Notion aesthetic** (referensi visual user: background ilustrasi
> wide interaktif + flip clock + foto profil + callout kutipan + kalender
> kotak). SEMUA isinya dikendalikan dari database Notion baru sehingga user
> bisa gonta-ganti preferensi tanpa menyentuh kode. Kerjakan **satu task per
> iterasi** urut W1 → W4, centang `[x]` + 1 baris Log, commit per task.
>
> Dibuat: 7 Juli 2026 oleh Fable · Induk: `UPGRADE.md` (GUARDRAILS bagian E
> berlaku) + `UPGRADE-PROJECTS.md` (kerjakan file ini duluan bila user minta).

---

## A. Fakta repo terverifikasi (JANGAN riset ulang)

- **Beranda** `app/page.tsx`: `<main>` diawali `<Hero …/>`. Deck disisipkan
  SEBELUM Hero. Masthead/Colophon ada di `app/layout.tsx` — JANGAN diubah.
- **Pola Notion** `lib/notion.ts`: `queryDatabase(dbId, filter)` + helper aman
  `getTitle/getRichText/getSelect/getNumber/getCheckbox/getUrl/getDate` (baris
  37–91); env DB: `NOTION_TOKEN`, `NOTION_DB_AREAS/NOTES/PROJECTS/TASKS`.
  `fetchPageMarkdown(pageId)` (baris 216) menarik body halaman sebagai markdown.
- **Embed HTML interaktif SUDAH ADA** di `lib/markdown.ts` (baris 85–120):
  fenced block ```` ```html ```` → `<figure class="code-figure html-embed">` +
  `<iframe class="embed-frame" sandbox="allow-scripts" srcdoc=…>` +
  `EMBED_HEIGHT_SCRIPT` (lapor tinggi via postMessage) + tab Preview/Code via
  `components/CodeBlockEnhancer.tsx`. **Pakai ulang mekanisme ini** (ekspor
  helper dari markdown.ts bila perlu), jangan tulis pipeline baru.
- **Data layer**: semua getter lewat `lib/data.ts`; fallback fail-soft wajib.
  `getActionsWithTargets()` menyediakan task ber-`due` (untuk titik kalender).
- **Desain**: token `--ink/-2/-3 --rule --rule-soft --accent --bg/-2/-3`,
  `--serif-display/--serif-body`; ISR `revalidate = 60` di tiap page.
- URL file Notion (foto/icon) kedaluwarsa ±1 jam → aman karena ISR 60 dtk
  me-render ulang; pakai `<img>` biasa, JANGAN `next/image` untuk URL Notion.

## B. Kontrak database Notion — `Widgets [NaNOS]`

Satu baris = satu widget. Properti (nama persis, case-sensitive):

| Properti | Tipe | Makna |
|---|---|---|
| `Name` | Title | label bebas (mis. "Jam utama") |
| `Type` | Select: `Background` `Clock` `Profile` `Callout` `Calendar` | jenis widget |
| `Enabled` | Checkbox | mati/hidup tanpa hapus baris |
| `Order` | Number | urutan kiri→kanan di baris widget |
| `Content` | Text | Callout: isi kutipan · Profile: nama/tagline (baris 1/2) |
| `URL` | URL | Profile: URL foto (boleh kosong → pakai icon halaman) |
| `Config` | Text | opsi `key=value` per baris, lihat tabel di bawah |

**Body halaman** baris `Background`: satu fenced code block ```` ```html ````
berisi HTML interaktif wide (canvas/animasi/apa pun) — persis fitur embed yang
user sebut "powerful". Diambil via `fetchPageMarkdown`, di-render sandbox.

**Config yang didukung** (parser: split baris, split `=` pertama, trim; kunci
tak dikenal diabaikan — jangan crash):
- Clock: `format=12|24` (default 24), `showDay=true|false`, `label=…`
- Background: `height=220` (px, default 200; di mobile clamp 140)
- Calendar: `startMonday=true|false` (default true), `showDots=true|false`
  (default true — titik `--accent` pada hari yang punya Task due, dari
  `getActionsWithTargets`, hanya bulan berjalan)
- Callout: `icon=🍀` (emoji tunggal, default 💡)

## C. Task W1 — data layer + section kosong fail-soft  `[x]`

- `lib/types.ts`: `interface Widget { id; name; type: WidgetType; enabled;
  order; content; url?; config: Record<string,string>; html?: string }`.
- `lib/notion.ts`: `const DB_WIDGETS = process.env.NOTION_DB_WIDGETS;` +
  `getNotionWidgets()`: bila `!DB_WIDGETS` → `return []` (bukan throw). Query
  tanpa filter checkbox StudiOS (DB ini milik situs). Untuk baris Background
  ber-`Enabled`, tarik `fetchPageMarkdown(page.id)` lalu ekstrak fenced block
  html pertama (regex ```` /```html\n([\s\S]*?)``` / ````) → `html`.
- `lib/data.ts`: `getWidgets()` — live-first, catch → `[]`; sort by `order`;
  filter `enabled`. TANPA entri snapshot (widget kosmetik, boleh hilang saat
  Notion down — beranda tetap utuh).
- `app/page.tsx`: `getWidgets()` masuk `Promise.all` yang ada; render
  `<WidgetDeck widgets={widgets} …/>` SEBELUM `<Hero/>`; bila array kosong,
  komponen mengembalikan `null` (beranda tampil persis seperti sekarang).
- **Acceptance:** tanpa env `NOTION_DB_WIDGETS`, beranda identik & typecheck
  bersih; dengan env terisi, log server tidak error.

## D. Task W2 — komponen `WidgetDeck` + 5 widget  `[x]`

`components/WidgetDeck.tsx` (server) + anak-anaknya. Struktur section
(id `#deck`, class `.deck`, full-bleed tanpa `.section-head` — ini strip
personal, bukan rubrik koran):

1. **`DeckBackground`** — iframe `sandbox="allow-scripts"` `srcdoc={html +
   EMBED_HEIGHT_SCRIPT-less}`, tinggi fix dari `config.height`, lebar 100%,
   `pointer-events: auto` (interaktif), `loading="lazy"`. Ekspor util
   `escapeHtml` dari markdown.ts bila perlu — jangan duplikat.
2. **`DeckClock`** — client component (`"use client"`). Hydration-safe: state
   `null` saat SSR, isi jam setelah `useEffect` mount, tick `setInterval` 1 dtk
   (cleanup!). Tampilan flip-clock 2 kartu (HH · MM) gaya screenshot user:
   kotak `--bg-3`, angka besar `--serif-display`, `AM/PM` + nama hari kecil di
   bawah bila `showDay`. CSS murni token, tanpa lib.
3. **`DeckProfile`** — foto dari `url` (fallback: icon/cover halaman widget →
   ambil `page.icon`/`page.cover` di getNotionWidgets), bingkai tipis
   `--rule`, `content` baris 1 = nama (display serif), baris 2 = tagline (em).
4. **`DeckCallout`** — kotak ber-border-left `3px solid --accent`, emoji
   `config.icon`, isi `content` italic — nuansa kutipan koran.
5. **`DeckCalendar`** — server component: grid 7×(4–6) bulan berjalan, header
   inisial hari, hari ini di-highlight blok `--accent` teks `--bg`, titik due
   dari `getActionsWithTargets` (prop dilempar dari page.tsx, JANGAN fetch di
   komponen). `aria-label` tanggal lengkap per sel.

**Layout `.deck`:** background full-width di atas; di bawahnya `.deck-row`
grid `auto-fit minmax(180px,1fr)` gap 20px, urut `order` Notion (Background
selalu di atas, sisanya di row). ≤880px: grid 2 kolom; ≤560px: 1 kolom, clock
& kalender tetap proporsional. Border bawah `1px solid --rule` penutup strip.
CSS prefix `.deck-*` di akhir `globals.css`, dua tema via token (WAJIB cek dim
& light).

**Acceptance:** semua 5 tipe render dari data Notion nyata; matikan `Enabled`
sebuah baris di Notion → hilang ≤60 dtk; background HTML interaktif bisa
diklik; tidak ada error hydration di console.

## E. Task W3 — polish & guard  `[x]`

- Jam: hormati `format=12` (tampilkan AM/PM) vs 24; zona waktu = browser user
  (client-side, memang diinginkan).
- `prefers-reduced-motion`: hentikan animasi flip (cukup angka berganti).
- Widget `Type` tak dikenal / html kosong → skip senyap (jangan crash).
- Print (`@media print`): sembunyikan `.deck` seluruhnya.
- Sinkronkan `scripts/sync-notion.mts` TIDAK perlu (widget tanpa snapshot) —
  tulis komentar di getWidgets menjelaskan keputusan ini.

## F. Task W4 — dokumentasi user  `[x]`

Tulis `docs/WIDGETS.md` ringkas: cara menambah/mengubah widget dari Notion
(tabel properti di bagian B, contoh Config per tipe, contoh blok ```html
background), plus troubleshooting "widget tidak muncul" (Enabled? integrasi
ter-connect? env terisi? tunggu 60 dtk).

## G. PERLU AKSI USER DI NOTION (manual, agent DILARANG membuat DB/schema)

1. Buat database baru **`Widgets [NaNOS]`** (inline atau full page) dengan
   properti persis seperti tabel bagian B.
2. **Connections** → hubungkan integrasi Notion yang sama dengan situs
   (integrasi yang dipakai `NOTION_TOKEN`).
3. Salin database ID (32 hex dari URL) → tambah `NOTION_DB_WIDGETS=<id>` di
   `.env.local` DAN di Environment Variables Vercel, lalu redeploy.
4. Isi baris awal yang disarankan:
   - `Background` · Enabled ✓ · Order 0 · body: blok ```html animasi wide
   - `Clock` · Order 1 · Config: `format=12` + `showDay=true`
   - `Profile` · Order 2 · URL foto · Content: `Bariandono\npeneliti PKM`
   - `Callout` · Order 3 · Config `icon=🍀` · Content: kutipan favorit
   - `Calendar` · Order 4 · Config `startMonday=true`

## H. GUARDRAILS (tambahan atas UPGRADE.md bagian E)

1. Fail-soft total: env kosong / DB belum dibuat / fetch gagal → beranda tampil
   TANPA deck, nol error. Ini kriteria rilis nomor satu.
2. iframe background: `sandbox="allow-scripts"` SAJA (tanpa
   `allow-same-origin`) — HTML user tetap terisolasi dari sesi situs.
3. Clock wajib hydration-safe (render kosong di SSR, isi di mount) — Next 16
   ketat soal mismatch.
4. Jangan `next/image` untuk URL file Notion (kedaluwarsa ±1 jam).
5. Agent dilarang PATCH/membuat schema di Notion (memori
   `autocomplete-80-pitfall`) — semua setup DB oleh user (bagian G).
6. Jangan `revalidatePath` layout (memori `notion-writeback`).
7. Satu task per iterasi; verifikasi tiap task: `npx tsc --noEmit` + preview
   beranda (dev server "dev"; reuse yang sudah jalan) di tema dim DAN light.
8. Jangan sentuh `public/nanos-*.html`; tapi boleh menyarankan user memakai
   isinya sebagai blok ```html pertama untuk widget Background.

## Log hasil (diisi per task selesai)

- **W1 (8 Jul 2026)** — Data layer + fail-soft. Tipe `Widget`/`WidgetType`
  (types.ts). notion.ts: `DB_WIDGETS` env + `getNotionWidgets()` (tanpa env →
  []; parser `parseWidgetConfig`, `extractFirstHtmlBlock` untuk Background,
  `getPageIconUrl` fallback Profile). data.ts: `getWidgets()` (filter enabled,
  sort order, catch→[]; TANPA snapshot — kosmetik). page.tsx: masuk Promise.all
  + `<WidgetDeck>` sebelum Hero. `components/WidgetDeck.tsx` stub: null saat
  kosong (W2 isi 5 widget). Verifikasi (env belum diisi): #deck TIDAK muncul,
  Hero utuh, nol error console/server, tsc bersih. Berikutnya W2 (UI 5 widget).
  **MENUNGGU USER (bila mau lihat deck sebelum W2)**: buat DB Widgets [NaNOS] +
  env NOTION_DB_WIDGETS (bagian G) — tapi lebih baik tunggu W2 agar tampilannya
  penuh, bukan placeholder.
- **W2 (8 Jul 2026)** — 5 komponen widget: DeckBackground (iframe sandbox
  allow-scripts, tinggi tetap config.height, srcDoc auto-escape React),
  DeckClock (client, hydration-safe: SSR kosong→mount, tick 1dtk, format 12/24
  + showDay + label), DeckProfile (foto url→fallback iconUrl/inisial), DeckCallout
  (icon+kutipan italic), DeckCalendar (server, bulan berjalan, hari ini accent,
  titik due dari dueDates page.tsx). WidgetDeck orkestrasi (Background full-width
  + .deck-row). CSS .deck-* dua tema, print hidden, reduced-motion. page.tsx
  kirim dueDates. Verifikasi via halaman uji mock (dihapus): 5 tipe render,
  background canvas interaktif, jam live 09:11 AM WED, kalender today=8 + due
  10/13, nol error hydration, light+dim OK via computed style, tsc bersih.
  BUTUH USER (bagian G) untuk deck tampil dari Notion nyata.
- **W3 (8 Jul 2026)** — Polish. Animasi flip jam (`.deck-clock-flip` keyed by
  digit → keyframe `deck-flip`, dimatikan `prefers-reduced-motion`). Item lain
  sudah dari W2: format 12/24, skip senyap tipe tak dikenal & html kosong, print
  hidden, komentar sync di getWidgets. Verifikasi via mock (dihapus): flipAnim
  = deck-flip, tipe "Sprocket" & Background kosong di-skip (rowChildren=1), nol
  error, tsc bersih.
- **W4 (8 Jul 2026)** — `docs/WIDGETS.md`: panduan user (ID) lengkap — bikin DB
  Widgets [NaNOS] + tabel properti, connect integrasi + env NOTION_DB_WIDGETS,
  Config per tipe (Clock/Profile/Callout/Calendar), contoh blok ```html
  Background, dan troubleshooting "widget tak muncul". BLUEPRINT WIDGETS SELESAI
  (W1·W2·W3·W4). Deck akan tampil begitu user menyiapkan Notion (bagian G/docs).
