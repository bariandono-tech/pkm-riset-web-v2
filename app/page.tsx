export const revalidate = 60;

import type { Metadata } from "next";
import Hero from "@/components/Hero";
import LibrarySection, { type LibraryItem } from "@/components/LibrarySection";
import SeriesMap from "@/components/SeriesMap";
import RelationGraph from "@/components/RelationGraph";
import ChapterReader from "@/components/ChapterReader";
import NextUp from "@/components/NextUp";
import Marginalia from "@/components/Marginalia";
import ResearchPulse from "@/components/ResearchPulse";
import ProjectDocket from "@/components/ProjectDocket";
import WidgetDeck from "@/components/WidgetDeck";
import { addPageComment } from "@/app/actions";
import {
  getAllActions,
  getAllReferences,
  getAllStages,
  getAllTopics,
  getActionsFor,
  getLatestReferences,
  getOngoingStage,
  getReflectionsFor,
  getStage,
  getStageGroups,
  getPulseData,
  getProjectDossiers,
  getResearchPeriod,
  getWidgets,
} from "@/lib/data";
import { getIsOwner } from "@/lib/auth";
import { renderMarkdown } from "@/lib/markdown";
import { formatDateLong, formatMonthYear, readingMinutes } from "@/lib/format";
import { canonicalAlternates } from "@/lib/meta";

// Title/description beranda mewarisi layout; hanya canonical yang di-pin (L.2).
export const metadata: Metadata = {
  alternates: canonicalAlternates("/"),
};

const statusLabel: Record<string, string> = {
  Planned: "planned",
  Ongoing: "ongoing",
  Done: "done",
};

export default async function Home() {
  const isOwner = await getIsOwner();

  const [topics, references, stages, allActions, latest, ongoing, stageGroups, pulse, dossiers, widgets, period] =
    await Promise.all([
      getAllTopics(),
      getAllReferences(),
      getAllStages(),
      getAllActions(),
      getLatestReferences(5),
      getOngoingStage(),
      getStageGroups(),
      getPulseData(),
      getProjectDossiers(),
      getWidgets(),
      getResearchPeriod(),
    ]);

  // Fallback defensif: kalau tidak ada stage Ongoing, pakai stage Planned
  // pertama (tahap berikutnya yang belum dikerjakan). Kalau semua sudah Done,
  // baru pakai stage pertama secara urutan.
  // getStage menarik konten (markdown) HANYA untuk tahap ini — daftar `stages`
  // sengaja tanpa konten agar beranda tak menunggu N+1 fetch ke Notion.
  const currentBase =
    ongoing ?? stages.find((s) => s.status === "Planned") ?? stages[0];

  // Nol stage adalah state produksi yang sah (akun baru, Notion down dengan
  // snapshot kosong) — tanpa guard ini `getStage(currentBase.id)` melempar
  // TypeError dan beranda 500 (audit H.1). Render empty-state anggun saja.
  if (!currentBase) {
    return (
      <main>
        <section className="chapter">
          <div className="wrap">
            <header className="chapter-head">
              <div className="chapter-eyebrow">
                <span className="series-name">Research stages</span>
                <span className="dot">·</span>
                <span>nothing on the desk yet</span>
              </div>
              <h2 className="chapter-title">
                The desk is empty, <em>for now.</em>
              </h2>
            </header>
            <p className="hub-empty">
              No research stages were found. Create a Project in the Notion
              PARA dashboard and link it to an Area, then run{" "}
              <code>npm run sync</code> (or wait for the next sync) — this page
              picks it up within a minute. If Notion is connected but nothing
              shows, check the <code>NOTION_*</code> environment variables.
            </p>
          </div>
        </section>
      </main>
    );
  }

  const [current, actions, reflections] = await Promise.all([
    getStage(currentBase.id),
    getActionsFor("stage", currentBase.id),
    getReflectionsFor(currentBase.id),
  ]).then(([full, a, r]) => [full ?? currentBase, a, r] as const);

  const stagesDone = stages.filter((s) => s.status === "Done").length;
  const topicsById = new Map(topics.map((t) => [t.id, t.name]));
  const libraryItems: LibraryItem[] = references.map((r) => ({
    ...r,
    topicNames: r.topicIds
      .map((id) => topicsById.get(id))
      .filter((n): n is string => Boolean(n)),
  }));

  // Tanggal jatuh tempo (untuk titik kalender The Deck) — dari task yang ada.
  const dueDates = allActions.filter((a) => a.due).map((a) => a.due as string);

  // Komposisi Tasks per Status untuk doughnut "Momentum" di The Deck.
  const taskCounts = {
    done: allActions.filter((a) => a.status === "Done").length,
    doing: allActions.filter((a) => a.status === "Doing").length,
    todo: allActions.filter((a) => a.status === "To Do").length,
  };

  const { html, headings } = renderMarkdown(current.content);
  const currentParentTopic = (current.topicIds ?? [])
    .map((tid) => ({ id: tid, name: topicsById.get(tid) }))
    .find((p): p is { id: string; name: string } => Boolean(p.name));
  const nextStage = stages.find((s) => s.sortOrder === current.sortOrder + 1);
  const progressPct = Math.round((current.sortOrder / stages.length) * 100);

  return (
    <main>
      <WidgetDeck widgets={widgets} dueDates={dueDates} heatmap={pulse.heatmap} taskCounts={taskCounts} />

      <Hero
        ongoing={current}
        stagesTotal={stages.length}
        stagesDone={stagesDone}
        latestReferences={latest}
        referencesTotal={references.length}
        referencesCompleted={references.filter((r) => r.readStatus === "Completed").length}
        period={period}
      />

      <ResearchPulse data={pulse} />

      <LibrarySection items={libraryItems} />

      <ProjectDocket dossiers={dossiers} stagesTotal={stages.length} velocity={pulse.velocity} />

      <SeriesMap groups={stageGroups} />

      <RelationGraph
        topics={topics}
        references={references}
        stages={stages}
        actions={allActions}
      />

      <ChapterReader
        eyebrow={[
          // Area induk sbg tautan (audit B.3); fallback label seragam "Stage"
          // menggantikan "Research flow" (audit G.1).
          currentParentTopic
            ? { label: currentParentTopic.name, href: `/topic/${currentParentTopic.id}` }
            : "Research stages",
          `Stage ${current.sortOrder} of ${stages.length}`,
          `≈ ${readingMinutes(current.content)} min read`,
        ]}
        title={current.title}
        titleEm={current.subtitle}
        bylineEm="Bariandono"
        bylineRest={`· updated ${formatDateLong(current.updatedDate)} · ${current.status.toLowerCase()}`}
        html={html}
        headings={headings}
        checklist={actions}
        celebrationTitle={`${current.title} — read.`}
        celebrationSub={`Stage ${current.sortOrder} of ${stages.length} · ${progressPct}% of the journey`}
        isOwner={isOwner}
      />

      {nextStage && (
        <NextUp
          label={`Up next · Stage ${nextStage.sortOrder} of ${stages.length}`}
          title={`${nextStage.title} — ${nextStage.subtitle}`}
          meta={`Status: ${statusLabel[nextStage.status]}`}
          href={`/stage/${nextStage.id}`}
          cta="open this stage →"
        />
      )}

      <Marginalia
        contextLabel={current.title}
        reflections={reflections}
        onSaveAction={isOwner ? addPageComment.bind(null, current.id) : undefined}
        isOwner={isOwner}
      />
    </main>
  );
}
