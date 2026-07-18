"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { StageGroup } from "@/lib/data";
import type { Stage } from "@/lib/types";

interface Edge {
  from: string;
  to: string;
  dashed: boolean;
}

const stateLabel: Record<Stage["status"], string> = {
  Done: "done",
  Ongoing: "ongoing",
  Planned: "planned",
};

// Kunci tab untuk kelompok tahap yang belum dipetakan ke area mana pun.
const UNASSIGNED_KEY = "__tanpa-area__";
// Kunci tab ikhtisar: semua tahap dari semua area di satu kanvas, sehingga
// rantai prasyarat lintas-area (termasuk edge recommended) terlihat utuh.
const ALL_KEY = "__semua-area__";

const groupKey = (g: StageGroup) => g.topic?.id ?? UNASSIGNED_KEY;
const groupLabel = (g: StageGroup) => g.topic?.name ?? "No area";

// Kanvas peta: koordinat Notion (Pos X/Y) di-fit ke viewBox supaya peta
// selalu terpusat dan tak terpotong, berapa pun rentang koordinatnya.
const VIEW_W = 720;
const VIEW_H = 480;
const MARGIN_X = 96;
const MARGIN_TOP = 68;
const MARGIN_BOTTOM = 76;
const MAX_SCALE = 1.5;

export default function SeriesMap({ groups }: { groups: StageGroup[] }) {
  const router = useRouter();
  const [hoverId, setHoverId] = useState<string | null>(null);

  const multiArea = groups.length > 1;

  // Ikhtisar semua area: tiap tahap sekali saja (tahap ber-area ganda muncul
  // di lebih dari satu kelompok).
  const allStages = useMemo(() => {
    const seen = new Map<string, Stage>();
    for (const g of groups) for (const s of g.stages) if (!seen.has(s.id)) seen.set(s.id, s);
    return [...seen.values()];
  }, [groups]);

  // Default: ikhtisar semua area (rantai penuh); satu kelompok saja → langsung
  // kelompok itu tanpa tab.
  const defaultKey = useMemo(() => {
    if (groups.length > 1) return ALL_KEY;
    const first = groups[0];
    return first ? groupKey(first) : UNASSIGNED_KEY;
  }, [groups]);
  const [selectedKey, setSelectedKey] = useState(defaultKey);

  const isAll = multiArea && selectedKey === ALL_KEY;
  const active: StageGroup | undefined = isAll
    ? undefined
    : groups.find((g) => groupKey(g) === selectedKey) ?? groups[0];
  const stages = isAll ? allStages : active?.stages ?? [];

  const byId = useMemo(() => new Map(stages.map((s) => [s.id, s])), [stages]);

  // Hanya edge yang kedua ujungnya di kanvas area ini yang digambar;
  // prasyarat lintas-area tetap tersimpan di data, tapi tak digambar di sini.
  const edges = useMemo<Edge[]>(() => {
    const list: Edge[] = [];
    // Notion self-relations (Dependencies/Recommended) are symmetric — setting
    // A→B also stores B→A. Direct the edge by sortOrder so a prerequisite always
    // points from the earlier stage to the later one (no double-headed arrows).
    const orderOf = (id: string) => byId.get(id)?.sortOrder ?? Infinity;
    for (const s of stages) {
      for (const dep of s.dependencyIds) if (orderOf(dep) < s.sortOrder) list.push({ from: dep, to: s.id, dashed: false });
      for (const rec of s.recommendedIds) if (orderOf(rec) < s.sortOrder) list.push({ from: rec, to: s.id, dashed: true });
    }
    return list.filter((e) => byId.has(e.from) && byId.has(e.to));
  }, [stages, byId]);

  // Fit koordinat kanvas aktif ke viewBox (skala seragam, terpusat, margin
  // untuk label). Rentang nol (node tunggal / segaris) tetap terpusat.
  const fitted = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    if (stages.length === 0) return map;
    const xs = stages.map((s) => s.posX);
    const ys = stages.map((s) => s.posY);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const rangeX = Math.max(...xs) - minX;
    const rangeY = Math.max(...ys) - minY;
    const innerW = VIEW_W - MARGIN_X * 2;
    const innerH = VIEW_H - MARGIN_TOP - MARGIN_BOTTOM;
    const scale = Math.min(
      rangeX > 0 ? innerW / rangeX : Infinity,
      rangeY > 0 ? innerH / rangeY : Infinity,
      MAX_SCALE
    );
    const offX = MARGIN_X + (innerW - rangeX * scale) / 2;
    const offY = MARGIN_TOP + (innerH - rangeY * scale) / 2;
    for (const s of stages) {
      map.set(s.id, { x: offX + (s.posX - minX) * scale, y: offY + (s.posY - minY) * scale });
    }
    return map;
  }, [stages]);

  const posOf = (s: Stage) => fitted.get(s.id) ?? { x: s.posX, y: s.posY };

  // Peta ketetanggaan dibangun dinamis dari edges (dependency + recommended).
  const adjacency = useMemo(() => {
    const adj = new Map<string, Set<string>>();
    for (const s of stages) adj.set(s.id, new Set());
    for (const e of edges) {
      adj.get(e.from)?.add(e.to);
      adj.get(e.to)?.add(e.from);
    }
    return adj;
  }, [stages, edges]);

  // Setelah semua hook: tanpa satu pun kelompok tahap, seksi ini tak berarti.
  if (!isAll && !active) return null;

  const selectArea = (key: string) => {
    setSelectedKey(key);
    setHoverId(null);
  };

  const nodeClass = (s: Stage): string => {
    const cls = ["node"];
    if (s.status === "Done") cls.push("done");
    if (s.status === "Ongoing") cls.push("current");
    if (hoverId) {
      if (hoverId === s.id || adjacency.get(hoverId)?.has(s.id)) cls.push("highlighted");
      else cls.push("dimmed");
    }
    return cls.join(" ");
  };

  const edgeClass = (e: Edge): string => {
    const cls = ["edge"];
    if (e.dashed) cls.push("dashed");
    if (hoverId) {
      if (e.from === hoverId || e.to === hoverId) cls.push("highlighted");
      else cls.push("dimmed");
    }
    return cls.join(" ");
  };

  const sorted = [...stages].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section className="series-detail" id="series">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="section-eyebrow">III. Research Map</div>
            <h2 className="section-title">
              Stage prerequisites, <em>made visible.</em>
            </h2>
            <p className="section-deck">
              Every research stage has prerequisites. Hover over a stage to see what it
              needs and what it unlocks. A dashed line means recommended; a solid line
              means required.
              {multiArea &&
                " Start from the all-areas overview to see the full chain, or pick an area for its own canvas."}
            </p>
          </div>
        </div>

        {multiArea && (
          <div className="filter-row series-area-tabs" role="tablist" aria-label="Pick an area">
            <button
              type="button"
              role="tab"
              aria-selected={isAll}
              className={`filter ${isAll ? "active" : ""}`}
              onClick={() => selectArea(ALL_KEY)}
            >
              All areas <span>{allStages.length}</span>
            </button>
            {groups.map((g) => {
              const key = groupKey(g);
              const isActive = key === selectedKey;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`filter ${isActive ? "active" : ""} ${g.topic ? "" : "muted"}`}
                  onClick={() => selectArea(key)}
                >
                  {groupLabel(g)} <span>{g.stages.length}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="series-grid">
          <div className="prereq-panel">
            <div className="prereq-head">
              <span className="prereq-title">
                {isAll
                  ? "All areas · dependency graph"
                  : active?.topic
                    ? `${active.topic.name} · dependency graph`
                    : "Research stages · dependency graph"}
              </span>
              <span className="prereq-hint">hover to trace</span>
            </div>
            <svg className="prereq-svg" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio="xMidYMid meet">
              <g className="edges">
                {edges.map((e, i) => {
                  const from = byId.get(e.from);
                  const to = byId.get(e.to);
                  if (!from || !to) return null;
                  const p1 = posOf(from);
                  const p2 = posOf(to);
                  return (
                    <line
                      key={i}
                      className={edgeClass(e)}
                      data-from={e.from}
                      data-to={e.to}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                    />
                  );
                })}
              </g>
              <g className="nodes">
                {sorted.map((s) => (
                  <g
                    key={s.id}
                    className={nodeClass(s)}
                    data-id={s.id}
                    transform={`translate(${posOf(s).x},${posOf(s).y})`}
                    tabIndex={0}
                    role="link"
                    aria-label={`Open stage ${s.title}`}
                    style={{ cursor: "pointer" }}
                    onMouseEnter={() => setHoverId(s.id)}
                    onMouseLeave={() => setHoverId(null)}
                    onFocus={() => setHoverId(s.id)}
                    onBlur={() => setHoverId(null)}
                    onClick={() => router.push(`/stage/${s.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(`/stage/${s.id}`);
                      }
                    }}
                  >
                    <rect className="node-rect" x="-18" y="-18" width="36" height="36" />
                    <text className="node-text" y="1">
                      {s.sortOrder}
                    </text>
                    <text
                      className="node-label"
                      x="0"
                      y={s.labelBelow ? 38 : -30}
                      textAnchor="middle"
                    >
                      {s.title}
                      {s.status === "Ongoing" ? " ← you are here" : ""}
                    </text>
                  </g>
                ))}
              </g>
            </svg>
            <div className="map-legend">
              <span><span className="legend-swatch"></span>not started</span>
              <span><span className="legend-swatch done"></span>done</span>
              <span><span className="legend-swatch current"></span>ongoing</span>
              <span><span className="legend-swatch line"></span>required</span>
              <span><span className="legend-swatch line-dashed"></span>recommended</span>
            </div>
          </div>

          <div className="chapter-list-panel">
            <div className="chapter-list-head">
              <span>
                {isAll ? "Stages · all areas" : active?.topic ? `Stages · ${active.topic.name}` : "Stages"}
              </span>
              <em>{sorted.length} total</em>
            </div>
            <ol className="chapter-list-items">
              {sorted.map((s) => (
                <li
                  key={s.id}
                  className={s.status === "Done" ? "done" : s.status === "Ongoing" ? "current" : ""}
                >
                  <Link href={`/stage/${s.id}`} style={{ display: "contents" }}>
                    <span className="ch-num">{String(s.sortOrder).padStart(2, "0")}</span>
                    <span className="ch-title">{s.title}</span>
                    <span className="ch-state">{stateLabel[s.status]}</span>
                  </Link>
                </li>
              ))}
            </ol>
            {!isAll && active?.topic && (
              <div className="chapter-list-foot">
                <Link href={`/topic/${active.topic.id}`}>open {active.topic.name} hub →</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
