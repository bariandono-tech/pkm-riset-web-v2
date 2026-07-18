import Link from "next/link";

export default function Colophon() {
  const year = new Date().getFullYear();
  return (
    <footer className="colophon">
      <div className="wrap">
        <div className="colophon-grid">
          <div className="col-block">
            <h4>Colophon</h4>
            <p>
              Set in <em>Fraunces</em> for display, <em>Newsreader</em> for body
              text, and <em>JetBrains Mono</em> for code. Research data is managed
              in Notion using the PARA method; this site is its reading window.
            </p>
          </div>
          <div className="col-block">
            <h4>Stack</h4>
            <p>
              Built with <em>Next.js</em> and <em>React Flow</em>.
              <br />
              Content refreshes from Notion every 60 seconds.
            </p>
          </div>
          <div className="col-block">
            <h4>Navigation</h4>
            {/* Selaras dgn masthead — footer berlaku sbg peta situs cadangan
                (audit B.2: Today/Areas/Work Board/Shelf sebelumnya hilang). */}
            <ul>
              <li><Link href="/today">Today</Link></li>
              <li><Link href="/#library">Reference Library</Link></li>
              <li><Link href="/topic">Areas</Link></li>
              <li><Link href="/tasks">Work Board</Link></li>
              <li><Link href="/shelf">The Shelf</Link></li>
              <li><Link href="/edition">The Sunday Edition</Link></li>
              <li><Link href="/#series">Research Map</Link></li>
              <li><Link href="/#discussion">Notes &amp; Reflections</Link></li>
              <li><a href="/feed.xml">RSS — The Wire</a></li>
            </ul>
          </div>
          <div className="col-block">
            <h4>Data Source</h4>
            <p>
              Powered by a PARA dashboard in Notion — Areas · Projects · Tasks ·
              Notes.
            </p>
          </div>
        </div>
        <div className="colophon-foot">
          <span>Research Dashboard · PARA · {year}</span>
          <span className="colophon-mark">— synced with Notion —</span>
          <span>Built with Next.js</span>
        </div>
      </div>
    </footer>
  );
}
