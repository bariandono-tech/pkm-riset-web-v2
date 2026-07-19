"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";

// ============================================================
// UserMenu — menggantikan AuthLink.
//
// Kalau sudah login (isOwner): tampilkan avatar (foto profil dari
// widget Profile atau inisial) dengan dropdown menu.
// Kalau belum login: tampilkan tombol "Sign In".
// ============================================================

interface UserMenuProps {
  isOwner: boolean;
  profilePhoto?: string;
  profileName?: string;
  email?: string;
}

export default function UserMenu({
  isOwner,
  profilePhoto,
  profileName,
  email,
}: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  if (!isOwner) {
    return (
      <Link href="/login" className="nav-auth user-menu-signin" aria-label="Sign in" title="Sign in">
        Sign in
      </Link>
    );
  }

  const initials = profileName
    ? profileName.charAt(0).toUpperCase()
    : email
    ? email.charAt(0).toUpperCase()
    : "?";

  return (
    <div className="user-menu" ref={menuRef}>
      <button
        className="user-menu-trigger"
        onClick={() => setOpen(!open)}
        aria-label="User menu"
        aria-expanded={open}
      >
        {profilePhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="user-menu-avatar"
            src={profilePhoto}
            alt={profileName || "Profile"}
            loading="lazy"
          />
        ) : (
          <span className="user-menu-avatar user-menu-initials">
            {initials}
          </span>
        )}
      </button>

      {open && (
        <div className="user-menu-dropdown">
          <div className="user-menu-header">
            {profilePhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="user-menu-dropdown-avatar"
                src={profilePhoto}
                alt={profileName || "Profile"}
              />
            ) : (
              <span className="user-menu-dropdown-avatar user-menu-initials">
                {initials}
              </span>
            )}
            <div className="user-menu-info">
              {profileName && <span className="user-menu-name">{profileName}</span>}
              {email && <span className="user-menu-email">{email}</span>}
            </div>
          </div>
          <div className="user-menu-divider" />
          <Link href="/settings" className="user-menu-item" onClick={() => setOpen(false)}>
            <span className="user-menu-icon">⚙</span>
            Settings
          </Link>
          <div className="user-menu-divider" />
          <Link href="/login" className="user-menu-item user-menu-signout" onClick={() => setOpen(false)}>
            <span className="user-menu-icon">↩</span>
            Sign Out
          </Link>
        </div>
      )}
    </div>
  );
}
