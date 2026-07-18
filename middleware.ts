import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// ============================================================
// Middleware — V2 Auth route protection
//
// Dua tugas:
// 1. Menyegarkan session cookie Supabase (WAJIB agar session
//    tidak kadaluarsa di tengah browse)
// 2. Mode PRIVATE: redirect semua halaman ke /login jika
//    belum ada session
//
// Mode PUBLIC: middleware hanya refresh cookie, tidak memblokir
// akses read. Write tetap dilindungi di layer Server Action.
// ============================================================

// Route yang TIDAK PERNAH diblokir, bahkan di mode private
const PUBLIC_ROUTES = ["/login", "/auth/callback", "/api/notion-webhook"];
const STATIC_PREFIXES = ["/_next/", "/favicon.ico", "/og.png"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Lewatkan aset statis & route publik
  if (
    STATIC_PREFIXES.some((p) => pathname.startsWith(p)) ||
    PUBLIC_ROUTES.some((r) => pathname.startsWith(r))
  ) {
    return NextResponse.next();
  }

  // Buat response yang bisa dimodifikasi cookie-nya
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // Set di request (agar Server Component bisa baca)
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          // Set di response (agar browser menyimpan)
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // PENTING: jangan ganti dengan getSession() — getUser() mengirim request
  // ke server Supabase Auth untuk memvalidasi token, bukan hanya decode JWT.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const accessMode = process.env.SITE_ACCESS_MODE ?? "public";

  // Mode PRIVATE: belum login → redirect ke /login
  if (accessMode === "private" && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Mode PRIVATE: /api/search-index juga diblokir tanpa session
  if (
    accessMode === "private" &&
    !user &&
    pathname.startsWith("/api/search-index")
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    // Jalankan middleware di semua route KECUALI aset statis Next.js
    "/((?!_next/static|_next/image|favicon.ico|og.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
