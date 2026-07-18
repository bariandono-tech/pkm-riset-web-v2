import { getAllReferences, getAllStages } from "@/lib/data";
import { site } from "@/lib/site";

// The Wire — feed RSS 2.0 dari data Notion yang sudah ada, nol properti baru.
// NaNOS sebagai penerbit: setiap referensi baru & tahap yang diperbarui jadi
// item feed, bisa di-subscribe dari RSS reader mana pun. Refresh mengikuti
// irama ISR situs (60 detik).
export const revalidate = 60;

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function rfc822(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
}

export async function GET() {
  const [references, stages] = await Promise.all([
    getAllReferences(),
    getAllStages(),
  ]);

  // Gabungkan referensi (addedDate) + tahap (updatedDate), terbaru dulu, ambil 20.
  const items = [
    ...references.map((r) => ({
      title: `${r.title} (${r.type})`,
      link: `${SITE}/reference/${r.id}`,
      date: r.addedDate,
      description: r.description || r.tagline || "",
      category: "Reference",
    })),
    ...stages.map((s) => ({
      title: `Stage ${s.sortOrder} · ${s.title}${s.subtitle ? ` — ${s.subtitle}` : ""}`,
      link: `${SITE}/stage/${s.id}`,
      date: s.updatedDate,
      description: s.description || "",
      category: `Stage · ${s.status}`,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 20);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(site.brandName)} — The Wire</title>
    <link>${SITE}</link>
    <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>
    <description>Every new reference and stage update from the research desk, synced live from Notion.</description>
    <language>id</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items
  .map(
    (i) => `    <item>
      <title>${esc(i.title)}</title>
      <link>${i.link}</link>
      <guid isPermaLink="true">${i.link}</guid>
      <pubDate>${rfc822(i.date)}</pubDate>
      <category>${esc(i.category)}</category>
      <description>${esc(i.description)}</description>
    </item>`
  )
  .join("\n")}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
