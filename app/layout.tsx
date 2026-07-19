import type { Metadata, Viewport } from "next";
import "./globals.css";
// Styling equation KaTeX (Reader V2/C3) — ~23KB gz; font glyph lazy-load
// hanya saat halaman benar-benar memuat equation.
import "katex/dist/katex.min.css";
import Masthead from "@/components/Masthead";
import Colophon from "@/components/Colophon";
import ScrollReveal from "@/components/ScrollReveal";
import { site } from "@/lib/site";
import { getIsOwner } from "@/lib/auth";

// F1: viewport eksplisit via API resmi Next (bukan tag manual). Zoom TIDAK
// dikunci (tanpa user-scalable=no) — aksesibilitas; akar masalah pinch adalah
// overflow horizontal yang diperbaiki di CSS (nav hamburger + overflow guard).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  // Basis URL untuk me-resolve gambar OG/Twitter jadi absolut. Override lewat
  // env di Vercel (NEXT_PUBLIC_SITE_URL) saat deploy; fallback ke localhost dev.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  // Autodiscovery RSS — reader/browser menemukan The Wire dari <head>.
  alternates: {
    types: { "application/rss+xml": "/feed.xml" },
  },
  title: `${site.brandName} — Personal Research Dashboard (PARA)`,
  description:
    "A personal research dashboard — reference library, research map, reading pages, and reflection notes. Data from a Notion PARA dashboard.",
  openGraph: {
    title: `${site.brandName} — Personal Research Dashboard (PARA)`,
    description:
      "Reference library, research map, reading pages, and reflection notes — a personal research dashboard.",
    type: "website",
    locale: "en_US",
    siteName: site.brandName,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: `${site.brandName} — personal research dashboard` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.brandName} — Personal Research Dashboard (PARA)`,
    description:
      "Reference library, research map, reading pages, and reflection notes — a personal research dashboard.",
    images: ["/og.png"],
  },
};

const FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,700;0,9..144,800;1,9..144,400;1,9..144,500;1,9..144,700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400;1,6..72,500&display=swap";

// Mono kurang kritis: display=optional — bila tak sempat termuat, fallback monospace sistem tanpa FOUT.
const FONTS_MONO_URL =
  "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=optional";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isOwner = await getIsOwner();

  return (
    // lang="en": chrome UI dominan Inggris (WCAG 3.1.1); selaras locale en_US di metadata
    <html lang="en" data-theme="light" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <script id="forge-theme" dangerouslySetInnerHTML={{ __html: `!function(){try{var t=localStorage.getItem('forge-theme');if(t==='dim'||t==='light')document.documentElement.setAttribute('data-theme',t)}catch(e){}}();` }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" precedence="default" href={FONTS_URL} />
        <link rel="stylesheet" precedence="default" href={FONTS_MONO_URL} />
        <Masthead isOwner={isOwner} />
        {/* Scroll-reveal dipasang sekali di sini — berlaku untuk semua rute, tak perlu diulang per-halaman */}
        <ScrollReveal />
        {children}
        <Colophon />
      </body>
    </html>
  );
}
