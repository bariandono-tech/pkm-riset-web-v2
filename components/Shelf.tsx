import Link from "next/link";
import type { Reference } from "@/lib/types";
import { formatDateShort } from "@/lib/format";

// The Shelf — galeri Notes sebagai rak buku (S2). Server component murni.
// Cover dari getShelf() (page.cover / gambar isi catatan); tanpa cover → kain
// CSS deterministik. Baris properti di bawah buku dikendalikan properti
// Visibility Notion (default Status + Tags bila kosong).

export type ShelfBook = Reference & { topicNames: string[] };

const STATUS_DISPLAY: Record<Reference["readStatus"], string> = {
  Completed: "Read",
  "In Progress": "Reading",
  Unread: "Unread",
};

function domainOf(url?: string): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

// Hash id → 0..4: memilih warna kain deterministik (buku sama = warna sama).
function clothIndex(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % 5;
}

// Alias ramah: nama opsi Visibility yang lumrah diketik user → kunci facet
// kanonik. Mis. orang natural menulis "Created" untuk tanggal, bukan "Dates".
const VIS_ALIASES: Record<string, string> = {
  Created: "Dates",
  "Created time": "Dates",
  Date: "Dates",
  Link: "URL",
  Topic: "Area",
  Areas: "Area",
};

function BookMeta({ book }: { book: ShelfBook }) {
  // Kosong / properti belum dibuat → default Status + Tags (fail-soft S1/G2).
  const raw = book.visibility && book.visibility.length ? book.visibility : ["Status", "Tags"];
  const vis = raw.map((v) => VIS_ALIASES[v] ?? v);
  const show = (k: string) => vis.includes(k);
  const domain = domainOf(book.url);
  const authorYear = [show("Author") && book.author, show("Year") && book.year]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="book-meta">
      <span className="book-title">{book.title}</span>
      <div className="book-facets">
        {show("Status") && (
          <span className={`book-status ${book.readStatus === "Completed" ? "read" : ""}`}>
            {STATUS_DISPLAY[book.readStatus]}
          </span>
        )}
        {show("Progress") && book.readProgress > 0 && (
          <span className="book-facet">{book.readProgress}%</span>
        )}
        {show("Tags") && <span className="book-facet">{book.type}</span>}
        {authorYear && <span className="book-facet">{authorYear}</span>}
        {show("URL") && domain && <span className="book-facet">{domain}</span>}
        {show("Dates") && <span className="book-facet">{formatDateShort(book.addedDate)}</span>}
        {/* Satu facet per Area (bukan join " · "): pemisah "·" sudah datang dari
            CSS `.book-facet + .book-facet::before`, dan tiap nama jadi potongan
            terpisah yang bisa turun baris sendiri saat kolom sempit. */}
        {show("Area") &&
          book.topicNames.map((name) => (
            <span key={name} className="book-facet">
              {name}
            </span>
          ))}
      </div>
    </div>
  );
}

export default function Shelf({ books }: { books: ShelfBook[] }) {
  return (
    <div className="shelf-grid">
      {books.map((book) => (
        <Link key={book.id} href={`/reference/${book.id}`} className="shelf-item">
          {book.coverUrl ? (
            <div className="book">
              {/* <img> biasa, bukan next/image: URL file Notion kedaluwarsa ~1
                  jam & ISR 60 dtk me-refresh (pola blok image notion.ts:176). */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={book.coverUrl} alt={book.title} loading="lazy" />
            </div>
          ) : (
            <div className={`book book-cloth cloth-${clothIndex(book.id)}`}>
              <span className="book-cloth-title">{book.title}</span>
              <span className="book-cloth-author">{book.author}</span>
            </div>
          )}
          <BookMeta book={book} />
        </Link>
      ))}
    </div>
  );
}
