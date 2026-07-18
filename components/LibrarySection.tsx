"use client";

import { useMemo, useState } from "react";
import { toRoman } from "@/lib/format";
import ReferenceCard, { type ReferenceCardItem } from "./ReferenceCard";

export type LibraryItem = ReferenceCardItem;

type FilterKey = "All" | "In Progress" | "Completed" | "Unread";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "All", label: "All" },
  { key: "In Progress", label: "Reading" },
  { key: "Completed", label: "Read" },
  { key: "Unread", label: "Unread" },
];

export default function LibrarySection({ items }: { items: LibraryItem[] }) {
  const [filter, setFilter] = useState<FilterKey>("All");

  const counts = useMemo(() => {
    const c: Record<FilterKey, number> = {
      All: items.length,
      "In Progress": 0,
      Completed: 0,
      Unread: 0,
    };
    for (const it of items) c[it.readStatus] += 1;
    return c;
  }, [items]);

  const visible = filter === "All" ? items : items.filter((it) => it.readStatus === filter);

  return (
    <section className="library" id="library">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="section-eyebrow">II. Reference Library</div>
            <h2 className="section-title">
              {items.length} references, three topics.{" "}
              <em>Each source is mapped to its research stage.</em>
            </h2>
            <p className="section-deck">
              A reference is an argument waiting to be tested, not a pile of reading.
              Pick one and read it through; its link to the research stage is already
              mapped.
            </p>
          </div>
          <div className="filter-row">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                className={`filter${filter === f.key ? " active" : ""}`}
                onClick={() => setFilter(f.key)}
              >
                {f.label} <span>{counts[f.key]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="library-list">
          {visible.map((ref, i) => (
            <ReferenceCard key={ref.id} item={ref} num={toRoman(i + 1)} />
          ))}
        </div>

        <div className="lib-foot">
          <span>
            Showing {visible.length} of {items.length} references.
          </span>
          <span>Source: Notes [PARA] · Notion</span>
        </div>
      </div>
    </section>
  );
}
