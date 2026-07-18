import type { Widget } from "@/lib/types";

// Callout — kotak kutipan bergaya koran. Emoji dari config.icon (default 💡),
// isi dari Content (italic). Konten kosong → tak dirender (skip senyap).
export default function DeckCallout({ widget }: { widget: Widget }) {
  const text = widget.content.trim();
  if (!text) return null;
  const icon = widget.config.icon || "💡";
  return (
    <div className="deck-card deck-callout">
      <span className="deck-callout-icon" aria-hidden="true">
        {icon}
      </span>
      <p className="deck-callout-text">{text}</p>
    </div>
  );
}
