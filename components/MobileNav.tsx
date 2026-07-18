"use client";

import { useState } from "react";
import Link from "next/link";

// MobileNav — hamburger untuk ≤768px (F1). Link nav pindah ke panel dropdown
// full-width di bawah masthead; desktop tetap pakai .primary-nav biasa
// (burger disembunyikan via CSS). Panel menutup saat link diklik.

const LINKS: { href: string; label: string }[] = [
  { href: "/today", label: "Today" },
  { href: "/#library", label: "Library" },
  { href: "/topic", label: "Areas" },
  { href: "/tasks", label: "Work Board" },
  { href: "/shelf", label: "Shelf" },
  { href: "/edition", label: "Edition" },
  { href: "/#series", label: "Research Map" },
  { href: "/#chapter", label: "Read" },
  { href: "/#discussion", label: "Notes" },
];

export default function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <div className="mobile-nav">
      <button
        type="button"
        className="nav-burger"
        aria-expanded={open}
        aria-controls="mobile-nav-panel"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="nav-burger-line" />
        <span className="nav-burger-line" />
        <span className="nav-burger-line" />
      </button>
      {open && (
        <nav id="mobile-nav-panel" className="mobile-nav-panel" aria-label="Mobile">
          {LINKS.map(({ href, label }) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
