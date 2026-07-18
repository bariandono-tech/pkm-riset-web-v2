import type { Metadata } from "next";

// Canonical per rute (audit L.2). Catatan merging metadata Next: `alternates`
// milik anak MENGGANTI (bukan merge) `alternates` layout — jadi autodiscovery
// RSS harus disertakan ulang setiap kali halaman menetapkan canonical,
// kalau tidak <link rel="alternate" type="application/rss+xml"> hilang
// dari halaman itu.
export function canonicalAlternates(path: string): Metadata["alternates"] {
  return {
    canonical: path,
    types: { "application/rss+xml": "/feed.xml" },
  };
}
