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
            {loading ? "Signing in…" : "Sign In"}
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
