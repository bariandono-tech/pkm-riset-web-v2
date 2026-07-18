"use client";

import Link from "next/link";

// Komponen kecil di Masthead: link Sign In / Settings tergantung status auth.
// Dibuat sebagai Client Component karena ada di dalam <nav> yang perlu
// interaktif, meskipun data isOwner datang dari server.

export default function AuthLink({ isOwner }: { isOwner: boolean }) {
  if (isOwner) {
    return (
      <Link href="/settings" className="nav-auth" aria-label="Account settings" title="Settings">
        ⚙
      </Link>
    );
  }
  return (
    <Link href="/login" className="nav-auth" aria-label="Sign in" title="Sign in">
      →
    </Link>
  );
}
