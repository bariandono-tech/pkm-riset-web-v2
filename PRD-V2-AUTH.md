# PRD — pkm-riset-web V2 "Auth" : Menambahkan Autentikasi (Supabase Auth)

> **Version:** 0.1.0 · **Date:** 18 Jul 2026
> **Basis:** PRD v0.3.2 (`PRD.md` di folder ini) — V1 tidak diubah
> **Stack tambahan:** Supabase Auth (`@supabase/ssr` + `@supabase/supabase-js`)
> **Satu kalimat:** V1 = dashboard pribadi tanpa login;
> V2 Auth = dashboard dengan **login owner** (password / Google) + mode publik/privat — siap dijual sebagai *jasa setup*.

---

## 1. Tujuan & Konteks

V1 (v0.3.2) adalah dashboard riset yang **terbuka sepenuhnya** — semua orang bisa membaca DAN menulis (mengubah status task, menambah komentar, membuat note baru ke Notion). Ini tidak masalah selama hanya dipakai sendiri di jaringan lokal atau URL yang tidak disebarkan.

V2 Auth menambahkan lapisan autentikasi agar:
1. **Hanya pemilik (owner)** yang bisa menulis/mengubah data ke Notion
2. Situs bisa dibuka **publik** (read-only portfolio) **atau sepenuhnya privat**
3. Klien (pembeli jasa setup) bisa **login, ganti password, dan reset password sendiri** tanpa bantuan teknis

**Yang TIDAK berubah:**
- Desain Forge (layout, tipografi, estetika editorial) tetap 100% identik
- Logika data (`lib/data.ts`, `lib/notion.ts`, `lib/markdown.ts`) tidak disentuh
- Semua halaman read-only tetap berfungsi persis seperti V1
- Notion tetap satu-satunya tempat data riset disimpan

---

## 2. Mengapa Supabase Auth

| Pertimbangan | Detail |
|---|---|
| Login method | **Password + Google OAuth + Magic Link** — semua tersedia, tinggal aktifkan |
| Reset password | **Bawaan** — Supabase kirim email reset otomatis |
| Ganti password di UI | **Bawaan** — `supabase.auth.updateUser({ password })` |
| Database | **Sudah include** — tabel `auth.users` otomatis, tidak perlu setup SQL |
| Free tier | **50.000 MAU** — lebih dari cukup untuk single-owner |
| Biaya untuk klien | **Rp 0** (free tier tanpa batas waktu) |
| Fondasi V2 SaaS | `PRD-V2-SAAS.md` sudah menyebut Supabase — investasi tidak sia-sia |

---

## 3. Arsitektur

```
Browser (Klien)
    │
    │  halaman publik (read) ──────────────────┐
    │  halaman login / settings ───┐            │
    │                              │            │
    ▼                              ▼            ▼
┌──────────────────────────────────────────────────┐
│              Next.js 16 (App Router)             │
│                                                  │
│  middleware.ts ◄── cek session Supabase cookie    │
│       │         (mode private → redirect /login)  │
│       │         (mode public → lewatkan read)     │
│       │                                           │
│  app/actions.ts ◄── assertOwner() di tiap action  │
│       │              (cek session sebelum write)   │
│       │                                           │
│  lib/supabase.ts ◄── createClient() server/client │
│                                                  │
└──────┬───────────────────┬───────────────────────┘
       │                   │
       ▼                   ▼
┌──────────────┐   ┌──────────────┐
│ Supabase     │   │ Notion API   │
│ (Auth only)  │   │ (Data layer) │
│              │   │              │
│ • Login      │   │ • Read DB    │
│ • Session    │   │ • Write-back │
│ • Password   │   │ • Comments   │
│   reset      │   │ • Blocks     │
└──────────────┘   └──────────────┘
```

**Supabase hanya untuk Auth.** Semua data riset tetap di Notion.

---

## 4. Mode Visibilitas

Env var `SITE_ACCESS_MODE`:

| Mode | Halaman (Read) | Server Actions (Write) | Use Case |
|---|---|---|---|
| `public` (default) | Siapa saja | Hanya owner login | Portfolio/showcase |
| `private` | Hanya owner login | Hanya owner login | Sepenuhnya tertutup |

---

## 5. Permukaan yang Dilindungi

### 🔴 WRITE — Selalu butuh session aktif (7 Server Actions)

| # | Action | Efek ke Notion |
|---|--------|----------------|
| 1 | `setActionStatus` | Ubah status Task |
| 2 | `setStageStatus` | Ubah status Stage |
| 3 | `setReferenceProgress` | Update progress baca |
| 4 | `quickCapture` | Buat Note/Task baru |
| 5 | `addPageComment` | Tambah komentar Marginalia |
| 6 | `markReferenceRead` | Tandai referensi selesai |
| 7 | `hideReference` | Sembunyikan referensi |

### 🟡 READ — Dilindungi hanya di mode `private`

- Semua route (`/`, `/today`, `/shelf`, `/stage/[id]`, dll)
- `GET /api/search-index` (ekspos teks penuh)

### 🟢 Tidak perlu auth

- `POST /api/notion-webhook` — sudah punya HMAC-SHA256
- `/login`, `/auth/callback` — harus bisa diakses tanpa login
- Static assets

---

## 6. Halaman & Rute Baru

| Route | Halaman | Deskripsi |
|---|---|---|
| `/login` | **Login** | Form email+password, tombol Google (opsional), link "Forgot password?" |
| `/settings` | **Settings** | Ganti password, info akun, tombol logout. Hanya owner. |
| `/auth/callback` | **Auth Callback** | Route handler Supabase (email confirm, password reset, OAuth redirect) |

---

## 7. Perubahan Kode (delta dari V1)

### File Baru (6)

| File | Deskripsi |
|---|---|
| `lib/supabase.ts` | Helper: `createServerClient()` + `createBrowserClient()` via `@supabase/ssr` |
| `middleware.ts` | Route protection: cek session cookie, redirect `/login` di mode private |
| `app/login/page.tsx` | Halaman login (estetika Forge) |
| `app/login/globals-login.css` | CSS khusus halaman login |
| `app/settings/page.tsx` | Halaman settings: ganti password, info akun, logout |
| `app/auth/callback/route.ts` | Supabase Auth callback handler |

### File Dimodifikasi (13)

| File | Perubahan |
|---|---|
| `app/actions.ts` | Tambah `assertOwner()` — cek session di tiap action |
| `app/api/search-index/route.ts` | Cek session di mode `private` |
| `app/layout.tsx` | Cek session → pass `isOwner` ke children |
| `app/page.tsx` | Pass `isOwner` ke komponen write-back |
| `app/stage/[id]/page.tsx` | Pass `isOwner` ke StageDossier, StageStatusControl, Marginalia |
| `app/reference/[id]/page.tsx` | Pass `isOwner` ke ChapterReader, ReferenceHideControl, Marginalia |
| `app/tasks/page.tsx` | Pass `isOwner` ke WorkBoard |
| `components/Masthead.tsx` | Link Sign in / Settings |
| `components/WorkBoard.tsx` | Disable drag & status toggle jika `!isOwner` |
| `components/Marginalia.tsx` | Sembunyikan form jika `!isOwner` |
| `components/DossierTaskList.tsx` | Disable checkbox jika `!isOwner` |
| `components/StageStatusControl.tsx` | Sembunyikan dropdown jika `!isOwner` |
| `components/CommandPalette.tsx` | Disable quick capture jika `!isOwner` |
| `components/ReferenceHideControl.tsx` | Sembunyikan tombol hide jika `!isOwner` |
| `components/ChapterReader.tsx` | Disable auto write-back progress jika `!isOwner` |
| `package.json` | Tambah `@supabase/supabase-js`, `@supabase/ssr`; version → `2.0.0` |
| `.env.example` | Tambah env var Supabase + `SITE_ACCESS_MODE` |
| `CLAUDE.md` | Update referensi V2 |

### Tidak Diubah

`lib/data.ts`, `lib/notion.ts`, `lib/markdown.ts`, `lib/types.ts`, `lib/format.ts`, `lib/site.ts`, `globals.css`, semua halaman read-only tanpa komponen write-back, semua widget Deck.

---

## 8. Environment Variables Baru

```env
# ── V2 Auth (Supabase) ──────────────────
NEXT_PUBLIC_SUPABASE_URL="https://xxxxx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGci..."
SUPABASE_SERVICE_ROLE_KEY="eyJhbGci..."     # Server-only, JANGAN expose ke client
SITE_ACCESS_MODE="public"                   # "public" atau "private"
```

---

## 9. Workflow Jasa Setup (Onboarding Klien Baru)

```
1. Buat project Supabase gratis (supabase.com → New Project)
2. Di Supabase Dashboard:
   - Salin URL + anon key + service role key
   - (Opsional) Aktifkan Google OAuth di Authentication → Providers
3. Deploy ke Vercel:
   - Import repo → set env vars (Notion + Supabase)
   - Domain custom jika perlu
4. Buat akun owner klien:
   - Supabase Dashboard → Authentication → Add User
   - Masukkan email klien + password awal
5. Kirim ke klien:
   - URL situs + email + password awal
   - Klien bisa ganti password sendiri di /settings
   - Klien bisa reset password via email jika lupa
```

**Total waktu setup per klien: ~15 menit** (asumsi Notion workspace klien sudah siap).

---

## 10. Keamanan (Upgrade dari V1 §13)

| Aspek | V1 | V2 Auth |
|---|---|---|
| Server Actions | Tanpa auth, POST bebas | `assertOwner()` — session wajib |
| Search Index API | Terbuka | Dilindungi di mode `private` |
| Password storage | — | Supabase (bcrypt, server-side) |
| Session | — | JWT via Supabase, cookie `httpOnly` + `secure` |
| CSRF | Tidak ada | Supabase PKCE flow + SameSite cookie |
| Webhook | HMAC (soft mode) | Tetap HMAC (tidak berubah) |

---

## 11. Upgrade Log

| Version | Date | Changes |
|---------|------|---------|
| **2.0.0** | 18 Jul 2026 | **V2 Auth:** Supabase Auth (password + Google OAuth + reset), middleware route protection, mode public/private, conditional UI write-back, halaman login + settings, `assertOwner()` guard di 7 server actions |
