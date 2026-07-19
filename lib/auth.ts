import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase";

// ============================================================
// Auth helper — V2 Auth
//
// Fungsi sederhana yang dipakai oleh Server Components dan
// halaman untuk menentukan apakah pengunjung saat ini adalah
// pemilik (owner) yang sudah login.
//
// Dipakai oleh: layout.tsx, page.tsx, stage/[id]/page.tsx,
// reference/[id]/page.tsx, tasks/page.tsx, Masthead.tsx
// ============================================================

/**
 * Cek apakah pengunjung saat ini adalah owner yang sudah login.
 * Mengembalikan `true` jika ada session Supabase aktif, `false` jika tidak.
 * Aman dipanggil di Server Component — tidak pernah throw.
 */
export async function getIsOwner(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    const { data: { user } } = await supabase.auth.getUser();
    return !!user;
  } catch {
    return false;
  }
}

/**
 * Email owner yang sedang login (untuk tampilan profil).
 * Mengembalikan `null` jika tidak ada session.
 */
export async function getOwnerEmail(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    const { data: { user } } = await supabase.auth.getUser();
    return user?.email ?? null;
  } catch {
    return null;
  }
}

