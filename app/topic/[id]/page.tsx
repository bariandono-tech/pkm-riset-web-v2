export const revalidate = 60;

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReferenceCard, { type ReferenceCardItem } from "@/components/ReferenceCard";
import { getAllTopics, getTopicHub } from "@/lib/data";
import type { ActionStatus } from "@/lib/types";
import { formatDateShort, toRoman } from "@/lib/format";
import { canonicalAlternates } from "@/lib/meta";
import { site } from "@/lib/site";

export async function generateStaticParams() {
  const topics = await getAllTopics();
  return topics.map((t) => ({ id: t.id }));
}

// Judul & canonical per Area/Resource hub (audit L.2).
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const topics = await getAllTopics();
  const t = topics.find((x) => x.id === id);
  if (!t) return { title: `Not found — ${site.brandName}` };
  return {
    title: `${t.name} — ${site.brandName}`,
    description:
      t.description ||
      "Work hub for this area — the stages, tasks, and references that live under it.",
    alternates: canonicalAlternates(`/topic/${id}`),
  };
}

const stageStateLabel = {
  Done: "done",
  Ongoing: "ongoing",
  Planned: "planned",
} as const;

const actionStateLabel: Record<ActionStatus, string> = {
  "To Do": "queued",
  Doing: "in progress",
  Done: "done",
};

// Urutan tampil tugas: yang terbuka dulu (dikerjakan → antre), selesai belakangan.
const actionRank: Record<ActionStatus, number> = { Doing: 0, "To Do": 1, Done: 2 };

export default async function TopicPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [topics, hub] = await Promise.all([getAllTopics(), getTopicHub(id)]);
  if (!hub) notFound();

  const { topic, stages, actions, references } = hub;

  const topicsById = new Map(topics.map((t) => [t.id, t.name]));
  const refItems: ReferenceCardItem[] = references.map((r) => ({
    ...r,
    topicNames: r.topicIds
      .map((tid) => topicsById.get(tid))
      .filter((n): n is string => Boolean(n)),
  }));

  const stagesDone = stages.filter((s) => s.status === "Done").length;
  const ongoing = stages.find((s) => s.status === "Ongoing");
  const actionsOpen = actions.filter((a) => a.action.status !== "Done");
  const refsCompleted = refItems.filter((r) => r.readStatus === "Completed").length;
  const avgRead = refItems.length
    ? Math.round(refItems.reduce((s, r) => s + r.readProgress, 0) / refItems.length)
    : 0;

  const sortedActions = [...actions].sort((a, b) => {
    const rank = actionRank[a.action.status] - actionRank[b.action.status];
    if (rank !== 0) return rank;
    return (a.action.due ?? "9999").localeCompare(b.action.due ?? "9999");
  });

  const deck = topic.description
    ? topic.description
    : "Work hub for this area — the stages, tasks, and references that live under it.";

  // Resource murni (tanpa proyek) tak perlu seksi Proyek/Tugas kosong —
  // dalam PARA, Resource memang pustaka minat, bukan payung eksekusi.
  const showWorkSections = topic.type === "Area" || stages.length > 0;

  return (
    <main>
      <section className="library">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">{topic.type} · PARA Hub</div>
              <h2 className="section-title">
                {topic.name}
                {ongoing && (
                  <>
                    {" "}
                    <em>· ongoing: {ongoing.title}</em>
                  </>
                )}
              </h2>
              <p className="section-deck">{deck}</p>
            </div>
          </div>

          <div className="hero-meta area-summary">
            <div className="meta-cell">
              <span className="meta-label">Stages</span>
              <span className="meta-value">{stages.length}</span>
              <span className="meta-sub">
                {stages.length > 0 ? `${stagesDone} done` : "not mapped yet"}
              </span>
            </div>
            <div className="meta-cell">
              <span className="meta-label">Tasks</span>
              <span className="meta-value">{actions.length}</span>
              <span className="meta-sub">
                {actions.length > 0 ? `${actionsOpen.length} open` : "attached via stages"}
              </span>
            </div>
            <div className="meta-cell">
              <span className="meta-label">References</span>
              <span className="meta-value">{refItems.length}</span>
              <span className="meta-sub">
                {refItems.length > 0 ? `${refsCompleted} fully read` : "none yet"}
              </span>
            </div>
            <div className="meta-cell">
              <span className="meta-label">Reading progress</span>
              <span className="meta-value">{avgRead}%</span>
              <span className="meta-sub">average across references</span>
            </div>
          </div>

          {showWorkSections && (
            <div className="hub-section">
              <div className="area-group-head">
                <span className="area-group-title">Stages</span>
                <em>
                  {stages.length > 0
                    ? `${stages.length} stages · ${stagesDone} done`
                    : "none yet"}
                </em>
              </div>
              {stages.length > 0 ? (
                <ol className="chapter-list-items hub-project-list">
                  {stages.map((s) => (
                    <li
                      key={s.id}
                      className={
                        s.status === "Done" ? "done" : s.status === "Ongoing" ? "current" : ""
                      }
                    >
                      <Link href={`/stage/${s.id}`} style={{ display: "contents" }}>
                        <span className="ch-num">{String(s.sortOrder).padStart(2, "0")}</span>
                        <span className="ch-title">{s.title}</span>
                        <span className="ch-state">{stageStateLabel[s.status]}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="hub-empty">
                  No stages mapped to this area yet. Fill the &ldquo;Area&rdquo; relation
                  on a project in the Projects [PARA] database — the map will appear here and
                  in the Research Map automatically.
                </p>
              )}
            </div>
          )}

          {showWorkSections && (
            <div className="hub-section">
              <div className="area-group-head">
                <span className="area-group-title">Tasks</span>
                <em>
                  {actions.length > 0
                    ? `${actions.length} tasks · ${actionsOpen.length} open`
                    : "none yet"}
                </em>
              </div>
              {sortedActions.length > 0 ? (
                <ul className="hub-task-list">
                  {sortedActions.map(({ action, target }) => (
                    <li key={action.id} className={action.status === "Done" ? "done" : ""}>
                      <span className={`hub-task-state ${action.status === "Done" ? "done" : action.status === "Doing" ? "doing" : ""}`}>
                        {actionStateLabel[action.status]}
                      </span>
                      <span className="hub-task-title">{action.title}</span>
                      <span className="hub-task-meta">
                        {target && <Link href={target.href}>{target.label}</Link>}
                        {action.due && (
                          <span className="hub-task-due">{formatDateShort(action.due)}</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="hub-empty">
                  Tasks follow stages: once this area&rsquo;s stages have tasks in
                  Tasks [PARA], the list shows up here.
                </p>
              )}
              {actions.length > 0 && (
                <div className="hub-more">
                  <Link href="/tasks">open the full work board →</Link>
                </div>
              )}
            </div>
          )}

          <div className="hub-section">
            <div className="area-group-head">
              <span className="area-group-title">References</span>
              <em>
                {refItems.length > 0
                  ? `${refItems.length} sources · ${refsCompleted} read`
                  : "none yet"}
              </em>
            </div>
            {refItems.length > 0 ? (
              <div className="library-list">
                {refItems.map((item, i) => (
                  <ReferenceCard key={item.id} item={item} num={toRoman(i + 1)} />
                ))}
              </div>
            ) : (
              <p className="hub-empty">
                No references mapped to this area yet — link them through the
                &ldquo;Area/Resource&rdquo; relation in Notes [PARA].
              </p>
            )}
          </div>

          <div className="lib-foot">
            <span>
              <Link href="/topic">← All areas</Link>
            </span>
            <span>Source: Areas/Resources · Projects · Tasks · Notes [PARA] · Notion</span>
          </div>
        </div>
      </section>
    </main>
  );
}
