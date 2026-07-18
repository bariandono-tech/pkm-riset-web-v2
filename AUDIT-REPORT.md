# AUDIT-REPORT — PKM Riset Web (Full-Site UX/UI Audit)

> **Tanggal:** 11 Jul 2026 · **Auditor:** loop audit (mode audit-only, tanpa edit source) ·
> **Basis kode:** master @ `8a7299f` (setelah seri F1–F5d di-commit) · **Ledger:**
> [AUDIT-LEDGER.md](AUDIT-LEDGER.md) (bukti & Finding Format lengkap per temuan)
>
> Cakupan: 13 kategori (A–M), **28 temuan aktif** (2 High · 14 Medium · 10 Low · 2 needs-confirmation;
> 1 temuan D.2 gugur/di-superseded oleh MobileNav F1). Detail bukti tiap temuan ada di ledger;
> laporan ini adalah digest + peta prioritas.

---

## 1. Executive Summary

pkm-riset-web adalah dashboard riset pribadi yang, pada tingkat komponen dan estetika, **sudah
sangat matang** — sistem "Forge" konsisten (disiplin token font mutlak, semantik warna bersih,
kontras dim/light sudah diaudit-eksak WCAG dan LOLOS), empty-state per-section informatif, dan
reduced-motion tercakup catch-all global. Sebuah polish pass sebelumnya (P1–P3, 18 target) menutup
banyak isu tingkat-CSS dengan rapi, dan re-verifikasi audit ini mengonfirmasi klaim-klaim itu
sahih. Bar "publication-grade" nyaris tercapai di permukaan yang terlihat.

Namun audit menemukan bahwa **kerapuhan justru bersembunyi di lapisan yang tak terlihat saat semua
berjalan normal**: jaring pengaman snapshot KOSONG (A.1) sementara beranda akan CRASH bila stage
nol (H.1) — dua cacat yang saling memperkuat dan langsung menegasikan Tujuan PRD #5 ("jalan walau
Notion down"). Tidak ada satu pun error/404/loading boundary (H.2), tidak ada onboarding (J.1),
dan `generateMetadata` absen total sehingga setiap halaman berbagi judul yang sama (L.2). Untuk
use-case yang dinyatakan — kerja riset — fitur bernilai tertinggi (ekspor sitasi) tidak ada dan
tahun referensi masih hardcoded "2024" (A.2/M.2), membuat sitasi manual pun salah.

Ada juga hutang struktural yang tenang: tak ada skala spacing (C.1), breakpoint terfragmentasi
lintas-generasi (D.1), ScrollReveal yang efektif no-op (F.1), RelationGraph tanpa cap kepadatan
(I.1), dan terminologi Stage/Project/"research flow" yang dipakai bergantian untuk satu entitas
(G.1). Dokumentasi (PRD) juga sudah drift dari kode: 34 komponen aktual vs 29 tertulis, dan
SeriesMap ternyata SVG mentah, bukan React Flow (A.4/K).

**Verdict:** situs terlihat 4.5/5 tapi ketahanannya 2.5/5. Prioritas #1 bukan estetika melainkan
**resilience & first-run** (A.1+H.1+H.2+J.1) dan **kesiapan riset PKM** (A.2+M.2) — semuanya
effort kecil-menengah dengan dampak besar.

> ⚠️ Catatan integritas: audit ini sempat berjalan di atas working tree yang dimodifikasi proses
> lain (seri F). Temuan A–D dibuat sebelum seri F lalu direkonsiliasi (D.2 gugur; C/A tetap valid).
> Rincian di blok HAZARD/RESOLUSI ledger. Temuan bertanda `[static review only]` belum diverifikasi
> render karena snapshot kosong (A.1) membuat dev server tak berdata.

---

## 2. Category Scorecard (1–5)

| Kat | Kategori | Skor | Justifikasi satu-baris |
|-----|----------|:----:|------------------------|
| A | PRD Compliance & Gap | **3** | Rute/actions/ISR persis PRD; tapi snapshot kosong + drift dok (versi, hitung komponen, SeriesMap) |
| B | Information Architecture | **3.5** | Anchor valid, ⌘K kuat, tak ada yatim; nav campur route/anchor & reader→topic buntu |
| C | Visual Design System | **4** | Disiplin font & semantik warna sangat baik; kurang spacing scale, 1 token mati, drop-cap drift |
| D | Responsive & Mobile | **3.5** | Hamburger F1 & grid collapse baik; breakpoint terfragmentasi (880/900/768/720) |
| E | Accessibility (AA) | **4** | Kontras LOLOS (diaudit-eksak), reduced-motion & ARIA baik; sage/gold-teks light gagal, focus F1 kurang |
| F | Interaction & Motion | **3** | Motion disengaja & reduced-motion aman; tapi ScrollReveal efektif MATI (no-op) |
| G | Microcopy (ID/EN) | **3.5** | Chrome Inggris konsisten, tanpa lorem; Stage/Project/flow tak seragam |
| H | Empty/Error/Edge | **2.5** | Empty-state DATA unggul; tapi CRASH saat kosong total + nol error/404 boundary |
| I | Dataviz Clarity | **3.5** | SeriesMap unggul (tab+legenda); RelationGraph tanpa cap → skala ke tak-terbaca |
| J | Onboarding | **2.5** | Tujuan tersurat; nol first-run, cold-start crash/kosong, pengetahuan implisit |
| K | Performance | **4** | Font split & React Flow route-split sahih; biaya klien deck kecil, lang mismatch |
| L | Cross-Page Coherence | **3** | ChapterReader koheren by construction; tapi duplikasi stage + nol per-page metadata |
| M | Print/Export/Sharing | **3** | Print CSS global kuat; afordance hanya di edition, nol ekspor sitasi |

**Rata-rata: ~3.3/5** — solid, dengan dua lembah jelas (H, J = ketahanan & first-run).

---

## 3. Top 10 Findings (peringkat Impact/Effort)

| # | ID | Temuan | Sev | Impact | Effort |
|---|----|--------|-----|--------|--------|
| 1 | **A.1** | Snapshot safety-net kosong → fallback non-fungsional | High | High | XS |
| 2 | **H.1** | Beranda crash saat `stages` kosong (`currentBase.id`) | High | High | S |
| 3 | **A.2** | Tahun referensi hardcoded 2024 (memblok sitasi benar) | Medium | Medium | S |
| 4 | **H.2** | Nol error/404/loading boundary → layar Next.js mentah | Medium | Medium | S–M |
| 5 | **L.2** | Nol `generateMetadata` → title/meta identik sesitus | Medium | Medium | S–M |
| 6 | **E.1** | `sage`(4.38) & `gold`(3.33) sbg teks light gagal AA | Medium | Medium | S |
| 7 | **M.2** | Nol ekspor sitasi — fitur inti riset PKM absen | Medium | High* | M |
| 8 | **J.1** | Nol onboarding; cold-start crash/kosong tanpa panduan | Medium | Medium | S–M |
| 9 | **F.1** | ScrollReveal no-op (.reveal+.reveal-in bersamaan) | Medium | Medium | S |
| 10 | **I.1** | RelationGraph tanpa cap → label mengecil tak terbaca | Medium | Medium | M |

\* M.2 impact High khusus use-case riset PKM. Lihat §4 untuk urutan eksekusi (A.2 mendahului M.2).

---

## 4. Full Findings Appendix (digest per kategori)

> Format lengkap (Location · PRD alignment · Evidence · Why · Recommendation · Effort · Impact) ada
> di [AUDIT-LEDGER.md](AUDIT-LEDGER.md). Di bawah ringkasan padat tiap temuan.

**A — PRD Compliance**
- **A.1** (High/XS) Snapshot 144 byte semua `[]` → fallback tak menangkap apa pun. Fix: `npm run sync` + commit + otomasi CI. **✅ RESOLVED 11 Jul 2026** — snapshot terisi via auto-sync; plus guard baru di sync script (tolak tulis hasil semua-kosong, insiden 10:14 UTC) — detail di ledger.
- **A.2** (Medium/S) `year:2024` hardcode di notion.ts:303. Fix: properti Year Notion + fallback dari addedDate.
- **A.3** (Low/XS) package.json 0.1.0 vs PRD 0.2.0. Fix: bump.
- **A.4** (Low/XS) PRD "29 komponen (16/13)"; aktual **34 (16 server/18 client)**; SeriesMap disebut React Flow padahal SVG. Fix: koreksi §5/§14.

**B — Information Architecture**
- **B.1** (Medium/S) Nav campur 5 route + 4 anchor beranda tanpa pembeda visual. Fix: grup/separator atau sembunyikan anchor di luar `/`.
- **B.2** (Low/XS) Masthead↔Colophon nav tak sinkron; RSS hanya di footer. Fix: selaraskan / rename "Highlights".
- **B.3** (Medium/S) Reader menampilkan Area induk sbg teks non-klik → navigasi ke atas buntu. Fix: eyebrow jadi Link ke /topic.
- **B.4** (needs-conf/M) Beranda mega-scroll menanam reader stage penuh. Verifikasi render; pertimbangkan teaser (lihat L.1).

**C — Visual Design System**
- **C.1** (Medium/M–L) Nol spacing scale — semua px manual. Fix: token `--space-*` 8px.
- **C.2** (Low/XS) Token `--rust-green` mati (0 pemakaian). Fix: hapus.
- **C.3** (Low/XS) Drop-cap reader vs edition beda padding 8/10px. Fix: class `.drop-cap` bersama.

**D — Responsive & Mobile**
- **D.1** (Medium/M) Breakpoint terfragmentasi 480/560/640/720/768/880/900/1024; 880vs900 & 720vs768 reflow bertahap. Fix: konsolidasi 3–4 kanonik.
- **D.2** ~~(Medium)~~ **USANG** — MobileNav F1 (hamburger ≤768px) menyelesaikan overflow nav mobile.
- **D.3** (needs-conf/S) Nol penegakan target sentuh 44px (mono kecil). Sebagian ditutup F1 (panel 44px). Fix: `@media (pointer:coarse)` min-height.

**E — Accessibility**
- **E.1** (Medium/S) `sage`(4.38:1) & `gold`(3.33:1) sbg TEKS light gagal AA (dim aman). Fix: gelapkan varian light / token teks terpisah.
- **E.2** (Low/XS) `.nav-burger` & panel F1 tanpa focus-visible berbrand (dapat UA default). Fix: tambah outline accent.

**F — Interaction & Motion**
- **F.1** (Medium/S) ScrollReveal no-op — `.reveal`+`.reveal-in` satu tick → transisi tak main. Fix: tunda reveal-in ke observer, ATAU hapus dead code.

**G — Microcopy**
- **G.1** (Medium/S) Stage/Project/"research flow" untuk satu entitas. Fix: satu istilah (disarankan "Stage").
- **G.2** (Low/S) Sintaks quick-capture ID (besok/#proyek) tak disuratkan di UI. Fix: hint di panel palette.

**H — Empty/Error/Edge**
- **H.1** (High/S) Beranda crash `getStage(currentBase.id)` saat stages `[]`. Fix: guard + empty-state (rangkap onboarding J.1).
- **H.2** (Medium/S–M) Nol error/not-found/loading boundary. Fix: not-found.tsx + error.tsx berbrand.

**I — Dataviz**
- **I.1** (Medium/M) RelationGraph render semua node + tiap task, tanpa cap → fitView mengecilkan label. Fix: task opsional/ringkas, label kolom.

**J — Onboarding**
- **J.1** (Medium/S–M) Nol first-run; cold=crash/kosong tanpa panduan hubungkan Notion. Fix: empty-state onboarding + /about ringkas.
- **J.2** (Low/S) Pengetahuan implisit (edition week, sumber checklist, kolom graf, capture) tak disuratkan. Fix: micro-hint kontekstual.

**K — Performance**
- **K.1** (Low/S) Biaya klien deck baru: DeckClock tick 1s + DeckWeather fetch berkala. Fix: pause saat tab hidden, proksi apiUrl.
- **K.2** (Low/XS) `lang="id"` tapi konten Inggris (WCAG 3.1.1). Fix: `lang="en"`.

**L — Cross-Page Coherence**
- **L.1** (Medium/M) Konten stage duplikat `/`↔`/stage/[id]`, afordance beda, tanpa canonical. Fix: teaser beranda / canonical.
- **L.2** (Medium/S–M) Nol `generateMetadata` → title identik sesitus. Fix: generateMetadata per rute + canonical.
- **L.3** (Low/XS) Byline stage hardcode "Bariandono" vs reference dinamis. Fix: seragamkan sumber.

**M — Print/Export/Sharing**
- **M.1** (Medium/S) Print hanya di /edition; reader tanpa tombol + TOC tak di-hide print. Fix: tombol print reader + sembunyikan `.chapter-toc` di print.
- **M.2** (Medium/M) Nol ekspor sitasi referensi; diperparah A.2. Fix: "Salin sitasi APA" (setelah A.2).

---

## 5. Prioritized Roadmap

### 🟢 Quick Wins — High/Med impact · effort XS–S (KERJAKAN DULU)
1. **A.1** isi snapshot (`npm run sync` + commit) — XS, mematikan risiko dasbor kosong.
2. **H.1** guard `!currentBase` + empty-state beranda — S, menutup crash cold-start.
3. **A.2** year dari properti Notion — S, prasyarat sitasi benar.
4. **E.1** gelapkan sage/gold light — S, lolos AA.
5. **F.1** perbaiki/buang ScrollReveal — S.
6. **K.2** `lang="en"` — XS. **A.3** bump versi — XS. **C.2** hapus token mati — XS. **C.3** drop-cap bersama — XS.
7. **B.3** eyebrow reader → Link topic — S. **E.2** focus-visible F1 — XS. **B.2** selaraskan footer nav — XS.

### 🔵 Strategic — High/Med impact · effort M–L (JADWALKAN)
1. **H.2** error/404/loading boundary berbrand — S–M.
2. **L.2** `generateMetadata` + canonical per rute — S–M.
3. **J.1** onboarding empty-state (+ /about) — S–M.
4. **M.2** ekspor sitasi APA (butuh A.2) — M. **M.1** tombol print reader — S.
5. **L.1 + B.4** ubah reader beranda jadi teaser (selesaikan duplikasi + mega-scroll) — M.
6. **I.1** cap/ringkas RelationGraph — M.
7. **C.1** skala spacing token — M–L. **D.1** konsolidasi breakpoint — M.

### 🟡 Fill-ins — Low impact · Low effort (SAMBIL LALU)
A.4 koreksi PRD · G.2 hint capture · J.2 micro-hint · L.3 byline · K.1 pause clock/proksi weather · D.3 target sentuh.

### 🔴 Reconsider — (Low impact / High effort)
Tidak ada temuan yang murni low-impact/high-effort. C.1 (spacing scale) satu-satunya yang effort-nya
besar, tapi impact-nya Medium (bukan low) → tetap di Strategic, bukan di-skip. **Rekomendasi: tak
ada yang perlu dibuang; semua temuan layak, tinggal urutan.**

---

## 6. Handoff Note — baris siap-tempel ke POLISH-LEDGER.md

> Sintaks cocok dengan misi implementasi ("Full-Site Visual & UX Polish"). Salin ke POLISH-LEDGER.md.

```
## 🔴 Quick Wins (High/Med impact · XS–S)
- [todo] P8.1 Isi snapshot.json via npm run sync + commit (A.1) — matikan risiko dasbor kosong
- [todo] P8.2 Guard beranda saat stages kosong + empty-state (H.1) — hentikan crash cold-start
- [todo] P8.3 Year referensi dari properti Notion, fallback addedDate (A.2)
- [todo] P8.4 Gelapkan --sage/--gold varian light agar lolos AA sbg teks (E.1)
- [todo] P8.5 Perbaiki ScrollReveal (tunda .reveal-in ke observer) atau hapus dead code (F.1)
- [todo] P8.6 lang="en" di html (K.2) + bump versi 0.2.0 (A.3) + hapus token --rust-green (C.2)
- [todo] P8.7 Drop-cap class bersama reader/edition (C.3); eyebrow reader → Link /topic (B.3)
- [todo] P8.8 focus-visible berbrand utk .nav-burger & panel (E.2); selaraskan footer nav (B.2)

## 🔵 Strategic (High/Med impact · M–L)
- [todo] P9.1 Tambah app/not-found.tsx + app/error.tsx berbrand Forge (H.2)
- [todo] P9.2 generateMetadata + canonical per rute dinamis (L.2)
- [todo] P9.3 Empty-state onboarding beranda + /about ringkas pemetaan PARA (J.1)
- [todo] P9.4 Ekspor "Salin sitasi APA" per referensi — SETELAH P8.3 (M.2); tombol print reader (M.1)
- [todo] P9.5 Reader beranda jadi teaser + CTA /stage/[id] — selesaikan duplikasi & mega-scroll (L.1/B.4)
- [todo] P9.6 RelationGraph: task opsional/ringkas + label kolom + cap kepadatan (I.1)
- [todo] P9.7 Perkenalkan skala spacing --space-* 8px, refactor bertahap (C.1)
- [todo] P9.8 Konsolidasi breakpoint ke 3–4 kanonik (D.1)

## 🟡 Fill-ins (Low/Low)
- [todo] P10.1 Koreksi hitung komponen & SeriesMap di PRD §5/§14 (A.4)
- [todo] P10.2 Hint sintaks quick-capture di panel palette (G.2)
- [todo] P10.3 Micro-hint kontekstual: edition week, sumber checklist, kolom graf (J.2)
- [todo] P10.4 Seragamkan byline stage (dari data / konstanta bersama) (L.3)
- [todo] P10.5 DeckClock pause saat tab hidden + proksi apiUrl Weather (K.1)
- [todo] P10.6 @media(pointer:coarse) min-height 44px utk kontrol mono kecil (D.3)

## 🟢 Terminologi (butuh keputusan produk, bukan murni CSS)
- [todo] P11.1 Seragamkan Stage/Project/"research flow" → satu istilah "Stage" seluruh UI (G.1)
```
