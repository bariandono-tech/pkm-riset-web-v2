export const revalidate = 60;

import type { Metadata } from "next";
import { getShelf, getAllTopics } from "@/lib/data";
import Shelf, { type ShelfBook } from "@/components/Shelf";
import { canonicalAlternates } from "@/lib/meta";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `The Shelf — ${site.brandName}`,
  description:
    "Every note as a book on the shelf — the reference library seen spine-out, cover by cover, pulled live from Notion.",
  alternates: canonicalAlternates("/shelf"),
};

export default async function ShelfPage() {
  const [books, topics] = await Promise.all([getShelf(), getAllTopics()]);

  // Nama Area untuk facet "Visibility: Area" (pola sama app/page.tsx).
  const topicsById = new Map(topics.map((t) => [t.id, t.name]));
  const shelfBooks: ShelfBook[] = books.map((r) => ({
    ...r,
    topicNames: r.topicIds
      .map((id) => topicsById.get(id))
      .filter((n): n is string => Boolean(n)),
  }));

  const read = books.filter((r) => r.readStatus === "Completed").length;
  const reading = books.filter((r) => r.readStatus === "In Progress").length;

  return (
    <main>
      <section className="library shelf">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">The Shelf</div>
              <h2 className="section-title">
                Every note, spine out. <em>The library as a wall of books.</em>
              </h2>
              <p className="section-deck">
                The same references as the library, seen as objects — each note a book
                with its own cover, pulled from the images inside it. A quiet gallery,
                not a filter: browse, pick a spine, and read.
              </p>
            </div>
          </div>

          <div className="shelf-rail">
            {books.length} {books.length === 1 ? "book" : "books"} · {read} read ·{" "}
            {reading} reading
          </div>

          <Shelf books={shelfBooks} />
        </div>
      </section>
    </main>
  );
}
