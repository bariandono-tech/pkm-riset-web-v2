import type { Widget } from "@/lib/types";

// Background — HTML interaktif wide dari body halaman Notion (blok ```html),
// dirender di iframe terisolasi. sandbox="allow-scripts" SAJA (tanpa
// allow-same-origin) → HTML user tak bisa menyentuh sesi situs (guardrail W2).
// Tinggi tetap dari config.height; srcDoc di-escape otomatis oleh React.
export default function DeckBackground({ widget }: { widget: Widget }) {
  if (!widget.html) return null;
  const parsed = parseInt(widget.config.height ?? "", 10);
  const height = Number.isFinite(parsed) ? parsed : 200;
  return (
    <div className="deck-bg" style={{ ["--deck-bg-h" as string]: `${height}px` }}>
      <iframe
        className="deck-bg-frame"
        sandbox="allow-scripts"
        loading="lazy"
        title={widget.name || "Background"}
        srcDoc={widget.html}
      />
    </div>
  );
}
