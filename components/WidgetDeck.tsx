import type { Widget } from "@/lib/types";
import DeckBackground from "./DeckBackground";
import DeckClock from "./DeckClock";
import DeckProfile from "./DeckProfile";
import DeckCallout from "./DeckCallout";
import DeckCalendar from "./DeckCalendar";
import DeckActivity from "./DeckActivity";
import DeckWeather from "./DeckWeather";
import DeckChart, { type TaskCounts } from "./DeckChart";
import type { PulseDay } from "@/lib/data";

// The Deck — strip widget Notion-driven di bawah header (W2, layout F5 ala
// dashboard Notion): Background full-width di atas; lalu grid 3 zona —
// kiri (Clock analog + Chart doughnut di bawahnya) · tengah lebar (Activity
// + Weather di bawahnya) · kanan (Calendar + Callout di bawahnya). Widget
// lain (Profile tanpa cover, tipe tak dikenal) jatuh ke .deck-row di bawah
// grid. Fail-soft: tanpa widget → null (beranda identik); zona kosong →
// dilewati senyap.

export default function WidgetDeck({
  widgets,
  dueDates,
  heatmap,
  taskCounts,
}: {
  widgets: Widget[];
  dueDates: string[];
  heatmap: PulseDay[];
  taskCounts: TaskCounts;
}) {
  if (!widgets.length) return null;

  const backgrounds = widgets.filter((w) => w.type === "Background");
  // Cover = Background yang punya HTML. Bila ada, profil "naik" jadi header
  // yang menindih tepi bawah cover (gaya cover+icon Notion) dan dikeluarkan
  // dari baris widget.
  const hasCover = backgrounds.some((w) => w.html);
  const profile = widgets.find((w) => w.type === "Profile");
  const rowWidgets = widgets.filter(
    (w) => w.type !== "Background" && !(hasCover && w.type === "Profile")
  );

  // Zona tetap per tipe (posisi tidak lagi ikut `order` — layout referensi user)
  const calendar = rowWidgets.find((w) => w.type === "Calendar");
  const activity = rowWidgets.find((w) => w.type === "Activity");
  const clock = rowWidgets.find((w) => w.type === "Clock");
  const callout = rowWidgets.find((w) => w.type === "Callout");
  const weather = rowWidgets.find((w) => w.type === "Weather");
  const chart = rowWidgets.find((w) => w.type === "Chart");
  const placed = new Set(
    [calendar, activity, clock, callout, weather, chart]
      .filter(Boolean)
      .map((w) => w!.id)
  );
  const others = rowWidgets.filter((w) => !placed.has(w.id));
  const hasGrid = calendar || activity || clock || callout || weather || chart;

  const renderRowWidget = (w: Widget) => {
    switch (w.type) {
      case "Profile":
        return <DeckProfile key={w.id} widget={w} />;
      default:
        return null; // tipe tak dikenal → skip senyap
    }
  };

  return (
    <section className="deck" id="deck" aria-label="Personal dashboard">
      <div className="wrap">
        {backgrounds.map((w) => (
          <DeckBackground key={w.id} widget={w} />
        ))}
        {hasCover && profile && <DeckProfile widget={profile} overlap />}
        {hasGrid && (
          <div className="deck-grid">
            {(clock || chart) && (
              <div className="deck-zone deck-zone-left">
                {clock && <DeckClock widget={clock} />}
                {chart && <DeckChart widget={chart} counts={taskCounts} />}
              </div>
            )}
            <div className="deck-zone deck-zone-mid">
              {activity && <DeckActivity widget={activity} heatmap={heatmap} />}
              {weather && <DeckWeather widget={weather} />}
            </div>
            {(calendar || callout) && (
              <div className="deck-zone deck-zone-side">
                {calendar && <DeckCalendar widget={calendar} dueDates={dueDates} />}
                {callout && <DeckCallout widget={callout} />}
              </div>
            )}
          </div>
        )}
        {others.length > 0 && <div className="deck-row">{others.map(renderRowWidget)}</div>}
      </div>
    </section>
  );
}
