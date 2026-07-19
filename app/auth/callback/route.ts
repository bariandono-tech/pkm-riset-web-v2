import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

// Supabase Auth callback handler — digunakan untuk:
// - Email confirmation (setelah sign up)
// - Password reset (setelah klik link di email)
// - OAuth redirect (setelah sign in with Google/GitHub)
//
// Supabase mengirim `code` sebagai query param; kita tukarkan
// menjadi session cookie lalu redirect ke halaman tujuan.

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next") ?? "/";
  // Validasi: hanya terima path internal (dimulai '/' tapi bukan '//')
  // untuk mencegah open redirect ke situs eksternal.
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  if (code) {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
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
              // Server Component context — diabaikan
            }
          },
        },
      }
    );

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Jika tidak ada code atau exchange gagal, redirect ke login dengan error
  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
