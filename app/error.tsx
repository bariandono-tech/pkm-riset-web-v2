"use client"; // Error boundary wajib Client Component

import { useEffect } from "react";
import Link from "next/link";

// Error boundary berbrand Forge (audit H.2) — menangkap exception runtime
// segmen halaman (mis. Notion melempar saat render) dan menawarkan pemulihan,
// menggantikan layar error default Next.js. Root layout (Masthead/Colophon)
// tetap berdiri di luar boundary ini.
// Catatan Next 16: prop pemulihnya bernama `unstable_retry` (bukan `reset`),
// sesuai node_modules/next/dist/docs/.../error.md.
export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    // Log ke konsol — tak ada layanan error-reporting eksternal (situs pribadi).
    console.error(error);
  }, [error]);

  return (
    <main>
      <section className="chapter">
        <div className="wrap">
          <header className="chapter-head">
            <div className="chapter-eyebrow">
              <span className="series-name">Error</span>
              <span className="dot">·</span>
              <span>the press jammed</span>
            </div>
            <h2 className="chapter-title">
              Something broke, <em>mid-print.</em>
            </h2>
            <div className="chapter-byline">
              An unexpected error interrupted this page
              {error.digest ? (
                <>
                  {" "}
                  · reference code <em>{error.digest}</em>
                </>
              ) : null}
              . It is usually transient — try again, or head back to the desk.
            </div>
          </header>
          <ul className="boundary-actions">
            <li>
              <button type="button" onClick={() => unstable_retry()}>
                ↻ Try again
              </button>
            </li>
            <li>
              <Link href="/">← Back to the desk</Link>
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
