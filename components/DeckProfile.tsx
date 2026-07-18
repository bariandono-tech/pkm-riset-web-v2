import type { Widget } from "@/lib/types";

// Profile — foto + nama + tagline. Foto: URL properti → fallback icon/cover
// halaman Notion → inisial. <img> biasa (bukan next/image): URL file Notion
// kedaluwarsa ±1 jam, aman karena ISR 60 dtk. Content = "nama" atau
// "nama | tagline" (juga menerima dua baris).
//
// mode overlap (dipakai WidgetDeck saat ada cover Background): avatar besar
// menonjol naik menindih tepi bawah cover — gaya cover+icon Notion.
export default function DeckProfile({ widget, overlap }: { widget: Widget; overlap?: boolean }) {
  const photo = widget.url || widget.iconUrl;
  const [name, tagline] = widget.content.split(/\n|\s*\|\s*/);
  const label = name || widget.name;

  const avatar = photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="deck-profile-photo" src={photo} alt={label} loading="lazy" />
  ) : (
    <div className="deck-profile-photo deck-profile-placeholder" aria-hidden="true">
      {(label || "?").charAt(0)}
    </div>
  );

  if (overlap) {
    return (
      <div className="deck-profile-header overlap">
        {avatar}
        <div className="deck-profile-body">
          <span className="deck-profile-name">{label}</span>
          {tagline && <span className="deck-profile-tag">{tagline}</span>}
        </div>
      </div>
    );
  }

  return (
    <div className="deck-card deck-profile">
      {avatar}
      <div className="deck-profile-body">
        <span className="deck-profile-name">{label}</span>
        {tagline && <span className="deck-profile-tag">{tagline}</span>}
      </div>
    </div>
  );
}
