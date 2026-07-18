import { createBrowserClient as _createBrowserClient } from "@supabase/ssr";
import { createServerClient as _createServerClient } from "@supabase/ssr";
import type { ReadonlyRequestCookies } from "next/dist/server/web/spec-extension/adapters/request-cookies";

// ============================================================
// Supabase client helpers — V2 Auth
//
// Dua fungsi untuk dua konteks:
// 1. createClient()       — Server Components, Server Actions, Route Handlers
// 2. createBrowserClient() — Client Components ("use client")
//
// Supabase hanya dipakai untuk AUTH (login, session, password).
// Semua data riset tetap di Notion via lib/data.ts & lib/notion.ts.
// ============================================================

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

/**
 * Server-side Supabase client. Dipakai di:
 * - Server Components (layout.tsx, page.tsx) untuk cek session
 * - Server Actions (actions.ts) untuk assertOwner()
 * - Route Handlers (auth/callback, search-index) untuk cek session
 *
 * Menerima cookieStore dari `await cookies()` Next.js.
 */
export function createClient(cookieStore: ReadonlyRequestCookies) {
  return _createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Dari Server Component — set cookie diabaikan (read-only context).
          // Middleware akan menyegarkan session cookie sebelum SC berjalan.
        }
      },
    },
  });
}

/**
 * Client-side Supabase client (singleton). Dipakai di Client Components
 * untuk login form, settings form, dan cek session di sisi klien.
 */
export function createBrowserClient() {
  return _createBrowserClient(supabaseUrl, supabaseAnonKey);
}
