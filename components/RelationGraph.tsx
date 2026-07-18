"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ReactFlow,
  Background,
  Controls,
  MarkerType,
  Position,
  type Node,
  type Edge,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Action, ActionStatus, Reference, Stage, Topic } from "@/lib/types";
import { formatDateShort } from "@/lib/format";

type Kind = "reference" | "area" | "project" | "task";

// Warna per jenis entitas — pakai token tema supaya ikut mode terang/gelap.
const COLORS: Record<Kind, string> = {
  reference: "var(--gold)",
  area: "var(--sage)",
  project: "var(--accent)",
  task: "var(--ink-3)",
};

// Urutan properti = urutan tombol filter = urutan kolom kiri → kanan.
const KIND_LABEL: Record<Kind, string> = {
  reference: "References",
  area: "Areas",
  // Istilah pengguna seragam "Stage" (audit G.1); key internal tetap "project".
  project: "Stages",
  task: "Tasks",
};

const STAGE_STATE: Record<Stage["status"], string> = {
  Done: "done",
  Ongoing: "ongoing",
  Planned: "planned",
};

const ACTION_STATE: Record<ActionStatus, string> = {
  "To Do": "queued",
  Doing: "in progress",
  Done: "done",
};

const nodeStyle = (kind: Kind) => ({
  background: "var(--bg-2)",
  border: `1.5px solid ${COLORS[kind]}`,
  color: "var(--ink)",
  borderRadius: 8,
  fontSize: 12,
  padding: "6px 10px",
  width: 180,
});

const PREFIX: Record<Kind, string> = {
  reference: "ref-",
  area: "area-",
  project: "proj-",
  task: "task-",
};

const kindOf = (nodeId: string): Kind =>
  nodeId.startsWith("area-")
    ? "area"
    : nodeId.startsWith("proj-")
      ? "project"
      : nodeId.startsWith("task-")
        ? "task"
        : "reference";

const rawId = (nodeId: string): string => nodeId.slice(PREFIX[kindOf(nodeId)].length);

interface RelationGraphProps {
  topics: Topic[];
  references: Reference[];
  stages: Stage[];
  actions: Action[];
}

// Layout mengikuti hirarki PARA, kiri → kanan:
//   Referensi → Area → Proyek → Tugas.
// Node dikelompokkan per area (blok vertikal): referensi dan proyek sebuah
// area duduk sejajar dengannya, tugas menempel di samping proyeknya. Entitas
// tanpa relasi area masuk blok "tak terpetakan" di bagian bawah.
const COL_X: Record<Kind, number> = { reference: 0, area: 340, project: 680, task: 1020 };
const ROW_H = 64;
const BLOCK_GAP = 48;

// Opsi fit yang sama dipakai saat mount dan tiap kali filter berubah, supaya
// seluruh graf selalu terlihat — berapa pun jumlah datanya.
const FIT_OPTIONS = { padding: 0.12, maxZoom: 0.9 };

export default function RelationGraph({ topics, references, stages, actions }: RelationGraphProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [flow, setFlow] = useState<ReactFlowInstance | null>(null);
  const [visible, setVisible] = useState<Record<Kind, boolean>>({
    reference: true,
    area: true,
    project: true,
    task: true,
  });

  const base = useMemo(() => {
    const sortedStages = [...stages].sort((a, b) => a.sortOrder - b.sortOrder);
    const knownTopics = new Set(topics.map((t) => t.id));
    const stageIds = new Set(stages.map((s) => s.id));
    const refIds = new Set(references.map((r) => r.id));

    // Tugas dikelompokkan ke induknya (proyek atau referensi); yang targetnya
    // kosong/tak dikenal tetap ditampilkan di blok tak terpetakan.
    const tasksByTarget = new Map<string, Action[]>();
    const orphanTasks: Action[] = [];
    for (const a of actions) {
      const known =
        a.targetType === "stage" ? stageIds.has(a.targetId) : refIds.has(a.targetId);
      if (a.targetId && known) {
        const key = `${a.targetType}-${a.targetId}`;
        const list = tasksByTarget.get(key) ?? [];
        list.push(a);
        tasksByTarget.set(key, list);
      } else {
        orphanTasks.push(a);
      }
    }

    // Tiap referensi/proyek digambar SEKALI, di blok area pertama yang ia
    // kenal; relasi ke area lain tetap digambar sebagai edge.
    const homeOfRef = (r: Reference) => r.topicIds.find((id) => knownTopics.has(id)) ?? null;
    const homeOfStage = (s: Stage) =>
      (s.topicIds ?? []).find((id) => knownTopics.has(id)) ?? null;

    const blocks: { topic: Topic | null; refs: Reference[]; projects: Stage[] }[] = topics.map(
      (t) => ({
        topic: t,
        refs: references.filter((r) => homeOfRef(r) === t.id),
        projects: sortedStages.filter((s) => homeOfStage(s) === t.id),
      })
    );
    const looseRefs = references.filter((r) => homeOfRef(r) === null);
    const looseProjects = sortedStages.filter((s) => homeOfStage(s) === null);
    if (looseRefs.length || looseProjects.length || orphanTasks.length) {
      blocks.push({ topic: null, refs: looseRefs, projects: looseProjects });
    }

    const nodes: Node[] = [];
    const edges: Edge[] = [];

    const pushTask = (a: Action, y: number) => {
      nodes.push({
        id: `task-${a.id}`,
        position: { x: COL_X.task, y },
        data: { label: a.title },
        style: {
          ...nodeStyle("task"),
          ...(a.status === "Done"
            ? { opacity: 0.55, textDecoration: "line-through" }
            : undefined),
        },
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
      });
    };

    // Layout hanya menghitung jenis node yang sedang ditampilkan — saat satu
    // jenis disembunyikan, barisnya ikut dilipat sehingga graf tetap padat
    // (lalu di-fitView ulang), bukan menyisakan lubang kosong.
    let top = 0;
    for (const block of blocks) {
      const projTasks = block.projects.map(
        (p) => (visible.task ? tasksByTarget.get(`stage-${p.id}`) ?? [] : [])
      );
      const refTasks = block.refs.map(
        (r) => (visible.task ? tasksByTarget.get(`reference-${r.id}`) ?? [] : [])
      );
      const rightRows =
        projTasks.reduce(
          (sum, t) => sum + (visible.project ? Math.max(1, t.length) : t.length),
          0
        ) +
        refTasks.reduce((sum, t) => sum + t.length, 0) +
        (block.topic === null && visible.task ? orphanTasks.length : 0);
      const leftRows = visible.reference ? block.refs.length : 0;
      const areaRows = block.topic && visible.area ? 1 : 0;
      const blockRows = Math.max(areaRows, leftRows, rightRows);
      if (blockRows === 0) continue;

      if (block.topic && visible.area) {
        nodes.push({
          id: `area-${block.topic.id}`,
          position: { x: COL_X.area, y: top + ((blockRows - 1) * ROW_H) / 2 },
          data: { label: block.topic.name },
          style: { ...nodeStyle("area"), fontWeight: 600 },
          sourcePosition: Position.Right,
          targetPosition: Position.Left,
        });
      }

      if (visible.reference) {
        block.refs.forEach((r, i) => {
          nodes.push({
            id: `ref-${r.id}`,
            position: { x: COL_X.reference, y: top + i * ROW_H },
            data: { label: r.title },
            style: nodeStyle("reference"),
            sourcePosition: Position.Right,
            targetPosition: Position.Left,
          });
        });
      }

      // Kolom kanan: proyek dipusatkan terhadap tumpukan tugasnya sendiri,
      // lalu tugas milik referensi, lalu (khusus blok bawah) tugas yatim.
      let cursor = top;
      block.projects.forEach((p, pi) => {
        const pTasks = projTasks[pi];
        if (visible.project) {
          const h = Math.max(1, pTasks.length);
          nodes.push({
            id: `proj-${p.id}`,
            position: { x: COL_X.project, y: cursor + ((h - 1) * ROW_H) / 2 },
            data: { label: `${p.sortOrder}. ${p.title}` },
            style: nodeStyle("project"),
            sourcePosition: Position.Right,
            targetPosition: Position.Left,
          });
          pTasks.forEach((a, j) => pushTask(a, cursor + j * ROW_H));
          cursor += h * ROW_H;
        } else {
          for (const a of pTasks) {
            pushTask(a, cursor);
            cursor += ROW_H;
          }
        }
      });
      refTasks.forEach((list) => {
        for (const a of list) {
          pushTask(a, cursor);
          cursor += ROW_H;
        }
      });
      if (block.topic === null && visible.task) {
        for (const a of orphanTasks) {
          pushTask(a, cursor);
          cursor += ROW_H;
        }
      }

      top += blockRows * ROW_H + BLOCK_GAP;
    }

    // Edge hirarki. Warna edge = warna node anak, biar mudah ditelusuri.
    for (const r of references) {
      for (const topicId of r.topicIds) {
        if (!knownTopics.has(topicId)) continue;
        edges.push({
          id: `e-ref-${r.id}-${topicId}`,
          source: `ref-${r.id}`,
          target: `area-${topicId}`,
          style: { stroke: COLORS.reference },
          markerEnd: { type: MarkerType.ArrowClosed, color: COLORS.reference },
        });
      }
    }

    for (const s of stages) {
      for (const topicId of s.topicIds ?? []) {
        if (!knownTopics.has(topicId)) continue;
        edges.push({
          id: `e-area-${topicId}-${s.id}`,
          source: `area-${topicId}`,
          target: `proj-${s.id}`,
          style: { stroke: COLORS.project },
          markerEnd: { type: MarkerType.ArrowClosed, color: COLORS.project },
        });
      }
    }

    for (const [key, list] of tasksByTarget) {
      const isStage = key.startsWith("stage-");
      const parentId = isStage
        ? `proj-${key.slice("stage-".length)}`
        : `ref-${key.slice("reference-".length)}`;
      for (const a of list) {
        edges.push({
          id: `e-task-${a.id}`,
          source: parentId,
          target: `task-${a.id}`,
          // Tugas referensi melintasi kolom Area/Proyek — putus-putus
          // supaya terbedakan dari alur hirarki utama.
          style: isStage
            ? { stroke: COLORS.task }
            : { stroke: COLORS.task, strokeDasharray: "5 4" },
          markerEnd: { type: MarkerType.ArrowClosed, color: COLORS.task },
        });
      }
    }

    // Peta ketetanggaan dibangun dinamis dari edges (pola sama dengan SeriesMap).
    const adjacency = new Map<string, Set<string>>();
    for (const n of nodes) adjacency.set(n.id, new Set());
    for (const e of edges) {
      adjacency.get(e.source)?.add(e.target);
      adjacency.get(e.target)?.add(e.source);
    }

    return { nodes, edges, adjacency };
  }, [topics, references, stages, actions, visible]);

  // Fit ulang tiap kali komposisi node berubah (toggle filter) — dianimasikan
  // supaya transisi layout barunya terbaca, bukan lompatan.
  useEffect(() => {
    if (!flow) return;
    const raf = requestAnimationFrame(() => {
      flow.fitView({ ...FIT_OPTIONS, duration: 420 });
    });
    return () => cancelAnimationFrame(raf);
  }, [flow, visible]);

  // Seleksi hanya berlaku kalau jenis node-nya masih ditampilkan.
  const activeId = selectedId && visible[kindOf(selectedId)] ? selectedId : null;

  const { nodes, edges } = useMemo(() => {
    const shownNodes = base.nodes.filter((n) => visible[kindOf(n.id)]);
    const shownIds = new Set(shownNodes.map((n) => n.id));
    const shownEdges = base.edges.filter(
      (e) => shownIds.has(e.source) && shownIds.has(e.target),
    );

    if (!activeId || !shownIds.has(activeId)) {
      return { nodes: shownNodes, edges: shownEdges };
    }

    const neighbors = base.adjacency.get(activeId) ?? new Set<string>();
    return {
      nodes: shownNodes.map((n) => {
        const lit = n.id === activeId || neighbors.has(n.id);
        return {
          ...n,
          style: {
            ...n.style,
            opacity: lit ? 1 : 0.2,
            boxShadow: n.id === activeId ? `0 0 0 2px ${COLORS[kindOf(n.id)]}` : undefined,
          },
        };
      }),
      edges: shownEdges.map((e) =>
        e.source === activeId || e.target === activeId
          ? { ...e, style: { ...e.style, strokeWidth: 2 } }
          : { ...e, style: { ...e.style, opacity: 0.12 } },
      ),
    };
  }, [base, visible, activeId]);

  const topicsById = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);
  const refsById = useMemo(() => new Map(references.map((r) => [r.id, r])), [references]);
  const stagesById = useMemo(() => new Map(stages.map((s) => [s.id, s])), [stages]);
  const actionsById = useMemo(() => new Map(actions.map((a) => [a.id, a])), [actions]);

  const counts: Record<Kind, number> = {
    reference: references.length,
    area: topics.length,
    project: stages.length,
    task: actions.length,
  };

  const toggleKind = (kind: Kind) => setVisible((v) => ({ ...v, [kind]: !v[kind] }));

  const renderPanel = () => {
    if (!activeId) {
      return (
        <p className="relgraph-panel-empty">
          Click a node to see its details and relations.
        </p>
      );
    }

    const kind = kindOf(activeId);
    const id = rawId(activeId);

    if (kind === "reference") {
      const r = refsById.get(id);
      if (!r) return null;
      const areaNames = r.topicIds
        .map((tid) => topicsById.get(tid)?.name)
        .filter((n): n is string => Boolean(n));
      return (
        <>
          <div className="relgraph-panel-kind">Reference · {r.type}</div>
          <div className="relgraph-panel-title">{r.title}</div>
          <div className="relgraph-panel-meta">
            <span>{r.author} · {r.year}</span>
            <span>Read status: {r.readStatus} ({r.readProgress}%)</span>
            {areaNames.length > 0 && <span>Areas: {areaNames.join(", ")}</span>}
          </div>
          <Link className="relgraph-btn" href={`/reference/${r.id}`}>
            open reading page →
          </Link>
        </>
      );
    }

    if (kind === "project") {
      const s = stagesById.get(id);
      if (!s) return null;
      const areaNames = (s.topicIds ?? [])
        .map((tid) => topicsById.get(tid)?.name)
        .filter((n): n is string => Boolean(n));
      const tasks = actions.filter(
        (a) => a.targetType === "stage" && a.targetId === s.id
      );
      return (
        <>
          <div className="relgraph-panel-kind">Stage · {STAGE_STATE[s.status]}</div>
          <div className="relgraph-panel-title">
            {s.sortOrder}. {s.title} — <em>{s.subtitle}</em>
          </div>
          <div className="relgraph-panel-meta">
            <span>{s.description}</span>
            {areaNames.length > 0 && <span>Areas: {areaNames.join(", ")}</span>}
          </div>
          <div className="relgraph-panel-kind">Tasks in this stage ({tasks.length})</div>
          <ul className="relgraph-reflist">
            {tasks.length === 0 && <li>no tasks yet.</li>}
            {tasks.map((a) => (
              <li key={a.id}>
                {a.title} · <em>{ACTION_STATE[a.status]}</em>
              </li>
            ))}
          </ul>
          <Link className="relgraph-btn" href={`/stage/${s.id}`}>
            open this stage →
          </Link>
        </>
      );
    }

    if (kind === "task") {
      const a = actionsById.get(id);
      if (!a) return null;
      const target =
        a.targetType === "stage" ? stagesById.get(a.targetId) : refsById.get(a.targetId);
      const targetLabel = target
        ? a.targetType === "stage"
          ? `Stage: ${(target as Stage).sortOrder}. ${(target as Stage).title}`
          : `Reference: ${(target as Reference).title}`
        : "Not linked to a stage/reference";
      const targetHref = target
        ? a.targetType === "stage"
          ? `/stage/${a.targetId}`
          : `/reference/${a.targetId}`
        : null;
      return (
        <>
          <div className="relgraph-panel-kind">Task · {ACTION_STATE[a.status]}</div>
          <div className="relgraph-panel-title">{a.title}</div>
          <div className="relgraph-panel-meta">
            {targetHref ? (
              <span>
                <Link href={targetHref}>{targetLabel}</Link>
              </span>
            ) : (
              <span>{targetLabel}</span>
            )}
            {a.due && <span>Due: {formatDateShort(a.due)}</span>}
          </div>
          <Link className="relgraph-btn" href="/tasks">
            open work board →
          </Link>
        </>
      );
    }

    const t = topicsById.get(id);
    if (!t) return null;
    const areaProjects = stages.filter((s) => (s.topicIds ?? []).includes(t.id));
    const areaRefs = references.filter((r) => r.topicIds.includes(t.id));
    return (
      <>
        <div className="relgraph-panel-kind">{t.type} · PARA Hub</div>
        <div className="relgraph-panel-title">{t.name}</div>
        <div className="relgraph-panel-meta">
          <span>{t.description}</span>
        </div>
        <div className="relgraph-panel-kind">Stages ({areaProjects.length})</div>
        <ul className="relgraph-reflist">
          {areaProjects.length === 0 && <li>no stages mapped yet.</li>}
          {areaProjects.map((s) => (
            <li key={s.id}>
              <Link href={`/stage/${s.id}`}>{s.sortOrder}. {s.title}</Link>{" "}
              · <em>{STAGE_STATE[s.status]}</em>
            </li>
          ))}
        </ul>
        <div className="relgraph-panel-kind">References ({areaRefs.length})</div>
        <ul className="relgraph-reflist">
          {areaRefs.length === 0 && <li>no references yet.</li>}
          {areaRefs.map((r) => (
            <li key={r.id}>
              <Link href={`/reference/${r.id}`}>{r.title}</Link>
            </li>
          ))}
        </ul>
        <Link className="relgraph-btn" href={`/topic/${t.id}`}>
          open area hub →
        </Link>
      </>
    );
  };

  return (
    <section className="series-detail" id="relation-graph">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="section-eyebrow">III·b. Relation Map</div>
            <h2 className="section-title">
              Areas, stages, tasks, and references — <em>one hierarchy, one graph.</em>
            </h2>
            <p className="section-deck">
              Following the PARA hierarchy: references attach to areas; areas hold
              stages; stages break down into tasks. Click a node to highlight its
              neighbors; use the buttons below to show or hide each kind.
            </p>
          </div>
        </div>

        <div className="relgraph-filters">
          {(Object.keys(KIND_LABEL) as Kind[]).map((kind) => (
            <button
              key={kind}
              type="button"
              className={`filter ${visible[kind] ? "active" : ""}`}
              aria-pressed={visible[kind]}
              onClick={() => toggleKind(kind)}
            >
              <span className="legend-swatch" style={{ background: COLORS[kind] }}></span>
              {KIND_LABEL[kind].toLowerCase()} ({counts[kind]})
            </button>
          ))}
        </div>

        <div className="relgraph-grid">
          <div className="relgraph-canvas">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onInit={setFlow}
              fitView
              fitViewOptions={FIT_OPTIONS}
              minZoom={0.05}
              maxZoom={1.2}
              nodesConnectable={false}
              edgesFocusable={false}
              style={{ background: "var(--bg)" }}
              onNodeClick={(_, node) =>
                setSelectedId((cur) => (cur === node.id ? null : node.id))
              }
              onPaneClick={() => setSelectedId(null)}
            >
              <Background gap={24} color="var(--rule-soft)" />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>

          <aside className="relgraph-panel" aria-live="polite">
            {activeId && (
              <div className="relgraph-panel-head">
                <span className="relgraph-panel-badge" style={{ background: COLORS[kindOf(activeId)] }}></span>
                <span>{KIND_LABEL[kindOf(activeId)]} selected</span>
                <button
                  type="button"
                  className="relgraph-panel-close"
                  aria-label="Close details"
                  onClick={() => setSelectedId(null)}
                >
                  ×
                </button>
              </div>
            )}
            {renderPanel()}
          </aside>
        </div>
      </div>
    </section>
  );
}
