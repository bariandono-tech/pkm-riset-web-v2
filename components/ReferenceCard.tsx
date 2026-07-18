import Link from "next/link";
import type { Reference } from "@/lib/types";

export type ReferenceCardItem = Reference & { topicNames: string[] };

const typeLabel: Record<Reference["type"], string> = {
  Journal: "Journal",
  Book: "Book",
  "Web Clip": "Web Clip",
};

function progressLabel(ref: Reference) {
  if (ref.readStatus === "Completed") {
    return (
      <>
        <strong>100%</strong> · <em>read</em>
      </>
    );
  }
  if (ref.readStatus === "Unread") {
    return (
      <>
        <strong>0%</strong> · unread
      </>
    );
  }
  return (
    <>
      <strong>{ref.readProgress}%</strong> · reading
    </>
  );
}

/**
 * Kartu referensi presentational — dipakai di Perpustakaan (LibrarySection)
 * dan di hub Area (app/topic/[id]). `num` = penomoran (angka romawi) dari caller.
 */
export default function ReferenceCard({
  item,
  num,
}: {
  item: ReferenceCardItem;
  num: string;
}) {
  return (
    <Link href={`/reference/${item.id}`} className="library-item">
      <div className="lib-num">{num}</div>
      <div className="lib-body">
        <h3 className="lib-title">{item.title}</h3>
        <p className="lib-desc">{item.description}</p>
        <div className="lib-meta">
          <span>{item.author}</span>
          <span className="dot">·</span>
          <span>{typeLabel[item.type]} {item.year}</span>
          {item.topicNames.length > 0 && (
            <>
              <span className="dot">·</span>
              <span>{item.topicNames.join(", ")}</span>
            </>
          )}
        </div>
      </div>
      <div className="lib-progress">
        <div className="progress-bar">
          <div
            className={`progress-fill${item.readStatus === "Completed" ? " done" : ""}`}
            style={{ width: `${item.readProgress}%` }}
          ></div>
        </div>
        <div className="progress-label">{progressLabel(item)}</div>
      </div>
    </Link>
  );
}
