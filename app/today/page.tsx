export const revalidate = 60;

import type { Metadata } from "next";
import Link from "next/link";
import ReferenceCard, { type ReferenceCardItem } from "@/components/ReferenceCard";
import {
  getActionsWithTargets,
  getAllReferences,
  getAllTopics,
  getOngoingStage,
  type ResolvedAction,
} from "@/lib/data";
import { formatDateLong, formatDateShort, toRoman } from "@/lib/format";
import type { ActionStatus, StageStatus } from "@/lib/types";
import { canonicalAlternates } from "@/lib/meta";
import { site } from "@/lib/site";

const stageStateLabel: Record<StageStatus, string> = {
  Planned: "planned",
  Ongoing: "ongoing",
  Done: "done",
};

export const metadata: Metadata = {
  title: `Today — ${site.brandName}`,
  description:
    "Daily cockpit: overdue and upcoming tasks, what you are reading now, and the reading queue — all from Notion.",
  alternates: canonicalAlternates("/today"),
};

const actionStateLabel: Record<ActionStatus, string> = {
  "To Do": "queued",
  Doing: "in progress",
  Done: "done",
};

/** "Hari ini" dalam zona waktu penulis (paritas dengan /tasks). */
function todayInPontianak(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Pontianak",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Selisih hari (due − hari ini), tanggal-saja — paritas dengan WorkBoard. */
function dayDiff(dueIso: string, todayIso: string): number | null {
  const [dy, dm, dd] = dueIso.slice(0, 10).split("-").map(Number);
  const [ty, tm, td] = todayIso.slice(0, 10).split("-").map(Number);
  if (![dy, dm, dd, ty, tm, td].every(Number.isFinite)) return null;
  return Math.round((Date.UTC(dy, dm - 1, dd) - Date.UTC(ty, tm - 1, td)) / 86_400_000);
}

function relativeLabel(diff: number): string {
  if (diff < 0) return `${-diff} day${diff === -1 ? "" : "s"} overdue`;
  if (diff === 0) return "due today";
  if (diff === 1) return "due tomorrow";
  return `in ${diff} days`;
}

interface DueItem {
  resolved: ResolvedAction;
  diff: number;
}

function TaskRows({ items }: { items: DueItem[] }) {
  return (
    <ul className="hub-task-list">
      {items.map(({ resolved: { action, target }, diff }) => (
        <li key={action.id}>
          <span
            className={`hub-task-state ${action.status === "Doing" ? "doing" : ""}`}
          >
            {actionStateLabel[action.status]}
          </span>
          <span className="hub-task-title">{action.title}</span>
          <span className="hub-task-meta">
            {target && <Link href={target.href}>{target.label}</Link>}
            {action.due && (
              <span className="hub-task-due">
                {formatDateShort(action.due)} · {relativeLabel(diff)}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default async function TodayPage() {
  const [actions, references, topics, ongoing] = await Promise.all([
    getActionsWithTargets(),
    getAllReferences(),
    getAllTopics(),
    getOngoingStage(),
  ]);

  const todayIso = todayInPontianak();

  const open = actions.filter((a) => a.action.status !== "Done");
  const dated: DueItem[] = open
    .filter((a) => a.action.due)
    .map((resolved) => ({ resolved, diff: dayDiff(resolved.action.due!, todayIso) }))
    .filter((x): x is DueItem => x.diff !== null)
    .sort((a, b) => a.diff - b.diff);

  const overdue = dated.filter((x) => x.diff < 0);
  const dueToday = dated.filter((x) => x.diff === 0);
  const soon = dated.filter((x) => x.diff > 0 && x.diff <= 3);

  const topicsById = new Map(topics.map((t) => [t.id, t.name]));
  const withNames = (r: (typeof references)[number]): ReferenceCardItem => ({
    ...r,
    topicNames: r.topicIds
      .map((id) => topicsById.get(id))
      .filter((n): n is string => Boolean(n)),
  });
  const readingNow = references.filter((r) => r.readStatus === "In Progress").map(withNames);
  const queue = references.filter((r) => r.readStatus === "Unread").map(withNames);

  const pressing = overdue.length + dueToday.length;
  let refCounter = 0;

  return (
    <main>
      <section className="library">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Today · Daily Cockpit</div>
              <h2 className="section-title">
                {formatDateLong(todayIso)}. <em>What matters today.</em>
              </h2>
              <p className="section-deck">
                Tasks that need attention, the reading you are in the middle of,
                and what is queued next — pulled live from Notion, so you never
                have to go looking.
              </p>
            </div>
          </div>

          <div className="hero-meta area-summary">
            <div className="meta-cell">
              <span className="meta-label">Overdue</span>
              <span className={`meta-value ${overdue.length > 0 ? "alert" : ""}`}>
                {overdue.length}
              </span>
              <span className="meta-sub">past due</span>
            </div>
            <div className="meta-cell">
              <span className="meta-label">Due today</span>
              <span className="meta-value">{dueToday.length}</span>
              <span className="meta-sub">on the clock</span>
            </div>
            <div className="meta-cell">
              <span className="meta-label">Due soon</span>
              <span className="meta-value">{soon.length}</span>
              <span className="meta-sub">next 3 days</span>
            </div>
            <div className="meta-cell">
              <span className="meta-label">Reading now</span>
              <span className="meta-value">{readingNow.length}</span>
              <span className="meta-sub">{queue.length} queued next</span>
            </div>
          </div>

          <div className="hub-section">
            <div className="area-group-head">
              <span className="area-group-title">Tasks</span>
              <em>
                {pressing > 0
                  ? `${pressing} pressing · ${soon.length} coming up`
                  : "nothing pressing"}
              </em>
            </div>
            {overdue.length > 0 && <TaskRows items={overdue} />}
            {dueToday.length > 0 && <TaskRows items={dueToday} />}
            {soon.length > 0 && <TaskRows items={soon} />}
            {overdue.length + dueToday.length + soon.length === 0 && (
              <p className="hub-empty">
                No deadlines in sight — the board is calm. New tasks with due
                dates in Notion will surface here automatically.
              </p>
            )}
            <div className="hub-more">
              <Link href="/tasks">open the full work board →</Link>
            </div>
          </div>

          <div className="hub-section">
            <div className="area-group-head">
              <span className="area-group-title">Continue reading</span>
              <em>
                {ongoing || readingNow.length > 0
                  ? "pick up where you left off"
                  : "nothing in progress"}
              </em>
            </div>
            {ongoing && (
              <ol className="chapter-list-items hub-project-list">
                <li className="current">
                  <Link href={`/stage/${ongoing.id}`} style={{ display: "contents" }}>
                    <span className="ch-num">{String(ongoing.sortOrder).padStart(2, "0")}</span>
                    <span className="ch-title">{ongoing.title}</span>
                    <span className="ch-state">{ongoing ? stageStateLabel[ongoing.status] : "no active stage"}</span>
                  </Link>
                </li>
              </ol>
            )}
            {readingNow.length > 0 && (
              <div className="library-list">
                {readingNow.map((item) => (
                  <ReferenceCard key={item.id} item={item} num={toRoman(++refCounter)} />
                ))}
              </div>
            )}
            {!ongoing && readingNow.length === 0 && (
              <p className="hub-empty">
                No stage is marked Ongoing and no reference is mid-read. Open
                the library and start one — it will appear here.
              </p>
            )}
          </div>

          <div className="hub-section">
            <div className="area-group-head">
              <span className="area-group-title">Reading queue</span>
              <em>{queue.length > 0 ? `${queue.length} unread` : "queue is empty"}</em>
            </div>
            {queue.length > 0 ? (
              <div className="library-list">
                {queue.slice(0, 5).map((item) => (
                  <ReferenceCard key={item.id} item={item} num={toRoman(++refCounter)} />
                ))}
              </div>
            ) : (
              <p className="hub-empty">
                Everything in the library has been read or is in progress. Clip
                something new into Notion to refill the queue.
              </p>
            )}
          </div>

          <div className="lib-foot">
            <span>
              <Link href="/#library">← Full library</Link>
            </span>
            <span>Source: Tasks · Projects · Notes [PARA] · Notion</span>
          </div>
        </div>
      </section>
    </main>
  );
}
