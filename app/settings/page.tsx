"use client";

import { useState, useEffect } from "react";
import { createBrowserClient } from "@/lib/supabase";
import { site } from "@/lib/site";
import { useRouter } from "next/navigation";
import "../login/login.css";
import "./settings.css";

// ============================================================
// Halaman Settings — V2 Auth (Redesigned)
//
// Fitur:
// - Foto profil dari Supabase metadata atau fallback inisial
// - Email pemilik
// - Ganti password
// - Logout
// ============================================================

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createBrowserClient();

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user?.email) setEmail(user.email);
    });
  }, [supabase.auth]);

  const initials = email ? email.charAt(0).toUpperCase() : "?";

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
    window.location.href = "/login";
  }

  return (
    <main className="settings-page">
      <div className="settings-card">
        {/* ── Profile Header ── */}
        <div className="settings-profile">
          <div className="settings-avatar-wrapper">
            <span className="settings-avatar">{initials}</span>
          </div>
          <div className="settings-profile-info">
            <span className="settings-profile-name">{site.brandName}</span>
            <span className="settings-profile-email">{email || "loading..."}</span>
          </div>
        </div>

        <div className="settings-divider" />

        {/* ── Change Password ── */}
        <form onSubmit={handleChangePassword}>
          <p className="settings-section-title">Change Password</p>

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

        <div className="settings-divider" />

        {/* ── Sign Out ── */}
        <button
          type="button"
          className="settings-signout-btn"
          onClick={handleLogout}
        >
          <span className="settings-signout-icon">↩</span>
          Sign Out
        </button>
      </div>
    </main>
  );
}
