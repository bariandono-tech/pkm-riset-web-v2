import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

// 404 berbrand Forge (audit H.2) — dirender saat notFound() dilempar
// (reference/stage/topic tak dikenal) maupun URL yang tak cocok rute mana pun.
// Masthead + Colophon tetap hadir dari root layout, jadi halaman ini cukup
// mengisi <main> dengan pola section .chapter yang sudah ada.
export const metadata: Metadata = {
  title: `Page not found — ${site.brandName}`,
};

export default function NotFound() {
  return (
    <main>
      <section className="chapter">
        <div className="wrap">
          <header className="chapter-head">
            <div className="chapter-eyebrow">
              <span className="series-name">404</span>
              <span className="dot">·</span>
              <span>not in the archive</span>
            </div>
            <h2 className="chapter-title">
              This page is missing, <em>or never went to print.</em>
            </h2>
            <div className="chapter-byline">
              The address may be mistyped, or the item it pointed to was removed
              from Notion.
            </div>
          </header>
          <ul className="boundary-actions">
            <li>
              <Link href="/">← Back to the desk</Link>
            </li>
            <li>
              <Link href="/#library">Browse the reference library</Link>
            </li>
            <li>
              <Link href="/today">Open Today</Link>
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
