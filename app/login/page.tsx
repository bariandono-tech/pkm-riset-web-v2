"use client";

import { Suspense, useState } from "react";
import { createBrowserClient } from "@/lib/supabase";
import { site } from "@/lib/site";
import { useRouter, useSearchParams } from "next/navigation";
import "./login.css";

// ============================================================
// Halaman Login — V2 Auth
//
// Estetika Forge: serif, warm cream, editorial minimalis.
// Mendukung:
// - Email + Password sign in
// - Forgot password (kirim email reset via Supabase)
// - Error feedback
// ============================================================

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [resetSent, setResetSent] = useState(false);

  const supabase = createBrowserClient();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message === "Invalid login credentials"
        ? "Email or password is incorrect."
        : authError.message);
      setLoading(false);
      return;
    }

    // Full page navigation (bukan router.push) agar cookie auth
    // dikirim ulang ke middleware — mencegah tombol nyangkut.
    window.location.href = nextUrl;
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin;

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email,
      { redirectTo: `${siteUrl}/auth/callback?next=/settings` }
    );

    if (resetError) {
      setError(resetError.message);
      setLoading(false);
      return;
    }

    setResetSent(true);
    setLoading(false);
  }

  // ── Forgot Password Mode ──
  if (mode === "reset") {
    return (
      <main className="login-page">
        <div className="login-card">
          <div className="login-brand">
            <span className="login-mark">{site.brandMark}</span>
            <span className="login-name">{site.brandName}</span>
          </div>

          {resetSent ? (
            <div className="login-success">
              <p>A password reset link has been sent to <strong>{email}</strong>.</p>
              <p>Check your inbox and follow the link to set a new password.</p>
              <button
                type="button"
                className="login-btn"
                onClick={() => { setMode("login"); setResetSent(false); }}
              >
                Back to Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleResetPassword}>
              <p className="login-subtitle">Reset your password</p>
              <label className="login-label" htmlFor="reset-email">Email</label>
              <input
                id="reset-email"
                className="login-input"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              {error && <p className="login-error">{error}</p>}
              <button className="login-btn" type="submit" disabled={loading}>
                {loading ? "Sending…" : "Send Reset Link"}
              </button>
              <button
                type="button"
                className="login-link"
                onClick={() => { setMode("login"); setError(""); }}
              >
                ← Back to Sign In
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  // ── Login Mode ──
  return (
    <main className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <span className="login-mark">{site.brandMark}</span>
          <span className="login-name">{site.brandName}</span>
        </div>

        <form onSubmit={handleLogin}>
          <p className="login-subtitle">Sign in to your dashboard</p>

          <label className="login-label" htmlFor="login-email">Email</label>
          <input
            id="login-email"
            className="login-input"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />

          <label className="login-label" htmlFor="login-password">Password</label>
          <input
            id="login-password"
            className="login-input"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />

          {error && <p className="login-error">{error}</p>}

          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? "Signing in…" : "Sign In with Email"}
          </button>

          <div className="login-divider">
            <span>or</span>
          </div>

          <button
            type="button"
            className="login-btn login-btn-google"
            onClick={async () => {
              setError("");
              setLoading(true);
              const { error } = await supabase.auth.signInWithOAuth({
                provider: "google",
                options: {
                  redirectTo: `${window.location.origin}/auth/callback?next=${nextUrl}`
                }
              });
              if (error) {
                setError(error.message);
                setLoading(false);
              }
            }}
            disabled={loading}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Sign in with Google
          </button>

          <button
            type="button"
            className="login-link"
            onClick={() => { setMode("reset"); setError(""); }}
          >
            Forgot your password?
          </button>
        </form>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="login-page"><div className="login-card"><p>Loading...</p></div></main>}>
      <LoginInner />
    </Suspense>
  );
}
