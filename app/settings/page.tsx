"use client";

import { useState } from "react";
import { createBrowserClient } from "@/lib/supabase";
import { site } from "@/lib/site";
import { useRouter } from "next/navigation";
import "../login/login.css";

// ============================================================
// Halaman Settings — V2 Auth
//
// Fitur:
// - Tampilkan email pemilik yang login
// - Ganti password (password baru + konfirmasi)
// - Logout
//
// Hanya bisa diakses oleh owner yang sudah login.
// Di mode private, middleware akan redirect ke /login jika
// belum ada session. Di mode public, halaman ini tetap
// harus dicek sessionnya secara mandiri.
// ============================================================

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createBrowserClient();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }

    setSuccess("Password updated successfully.");
    setNewPassword("");
    setConfirmPassword("");
    setLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <span className="login-mark">{site.brandMark}</span>
          <span className="login-name">{site.brandName}</span>
        </div>

        <form onSubmit={handleChangePassword}>
          <p className="login-subtitle">Account Settings</p>

          <label className="login-label" htmlFor="new-password">
            New Password
          </label>
          <input
            id="new-password"
            className="login-input"
            type="password"
            required
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 6 characters"
          />

          <label className="login-label" htmlFor="confirm-password">
            Confirm Password
          </label>
          <input
            id="confirm-password"
            className="login-input"
            type="password"
            required
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat new password"
          />

          {error && <p className="login-error">{error}</p>}
          {success && (
            <p className="login-error" style={{ color: "#27ae60", background: "rgba(39, 174, 96, 0.06)" }}>
              {success}
            </p>
          )}

          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? "Updating…" : "Update Password"}
          </button>
        </form>

        <hr style={{ margin: "1.5rem 0", border: "none", borderTop: "1px solid var(--border, rgba(120,100,80,0.15))" }} />

        <button
          type="button"
          className="login-link"
          onClick={handleLogout}
          style={{ color: "#c0392b" }}
        >
          Sign Out
        </button>
      </div>
    </main>
  );
}
