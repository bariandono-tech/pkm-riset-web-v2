export const revalidate = 60;

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChapterReader from "@/components/ChapterReader";
import StageStatusControl from "@/components/StageStatusControl";
import NextUp from "@/components/NextUp";
import Marginalia from "@/components/Marginalia";
import StageDossier from "@/components/StageDossier";
import { addPageComment } from "@/app/actions";
import {
  getAllStages,
  getAllTopics,
  getProjectDossiers,
  getReflectionsFor,
  getStage,
  getActionsWithTargets,
} from "@/lib/data";
import { getIsOwner } from "@/lib/auth";
import { renderMarkdown } from "@/lib/markdown";
import { formatDateLong, readingMinutes } from "@/lib/format";
import { canonicalAlternates } from "@/lib/meta";
import { site } from "@/lib/site";

export async function generateStaticParams() {
  const stages = await getAllStages();
  return stages.map((s) => ({ id: s.id }));
}

// Judul & canonical per stage (audit L.2). getAllStages = daftar cached
// tanpa konten — murah.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const stages = await getAllStages();
  const s = stages.find((x) => x.id === id);
  if (!s) return { title: `Not found — ${site.brandName}` };
  return {
    title: `Stage ${s.sortOrder}: ${s.title} — ${site.brandName}`,
    description: s.subtitle || s.description || `Research stage ${s.sortOrder}, ${s.status.toLowerCase()}.`,
    alternates: canonicalAlternates(`/stage/${id}`),
  };
}

const statusLabel = {
  Planned: "planned",
  Ongoing: "ongoing",
  Done: "done",
} as const;

export default async function StagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const isOwner = await getIsOwner();
  const stage = await getStage(id);
  if (!stage) notFound();

  const [stages, dossiers, reflections, actionsWithTargets, topics] = await Promise.all([
    getAllStages(),
    getProjectDossiers(),
    getReflectionsFor(stage.id),
    getActionsWithTargets(),
    getAllTopics(),
  ]);

  // Area induk stage — eyebrow pertama jadi tautan ke /topic/[id] (audit B.3;
  // sekaligus mengganti label "Research flow" yang tak seragam, audit G.1).
  const topicsById = new Map(topics.map((t) => [t.id, t.name]));
  const parentTopic = (stage.topicIds ?? [])
    .map((tid) => ({ id: tid, name: topicsById.get(tid) }))
    .find((p): p is { id: string; name: string } => Boolean(p.name));

  const dossier = dossiers.find((d) => d.stage.id === id);
  if (!dossier) notFound();

  // Actions milik stage ini untuk DossierTaskList
  const stageActions = actionsWithTargets.filter(
    (a) => a.action.targetType === "stage" && a.action.targetId === id
  );

  // Stages yang punya stage ini sebagai prasyarat (unlocks). Dependencies adalah
  // self-relation simetris di Notion, jadi batasi ke stage yang datang SETELAH
  // stage ini (sortOrder lebih besar) agar prasyarat tak muncul sbg unlock.
  const unlocks = dossiers.filter((d) =>
    d.stage.dependencyIds.includes(id) && d.stage.sortOrder > stage.sortOrder
  );

  const { html, headings } = renderMarkdown(stage.content);
  const nextStage = stages.find((s) => s.sortOrder === stage.sortOrder + 1);
  const progressPct = Math.round((stage.sortOrder / stages.length) * 100);

  return (
    <main>
      <StageDossier dossier={dossier} stageActions={stageActions} unlocks={unlocks} isOwner={isOwner} />

      <ChapterReader
        eyebrow={[
          parentTopic
            ? { label: parentTopic.name, href: `/topic/${parentTopic.id}` }
            : "Research stages",
          `Stage ${stage.sortOrder} of ${stages.length}`,
          `≈ ${readingMinutes(stage.content)} min read`,
        ]}
        title={stage.title}
        titleEm={stage.subtitle}
        bylineEm="Bariandono"
        bylineRest={`· updated ${formatDateLong(stage.updatedDate)}`}
        html={html}
        headings={headings}
        checklist={stageActions.map((a) => a.action)}
        celebrationTitle={`${stage.title} — read.`}
        celebrationSub={`Stage ${stage.sortOrder} of ${stages.length} · ${progressPct}% of the journey`}
        statusControl={<StageStatusControl stageId={stage.id} status={stage.status} isOwner={isOwner} />}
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
        contextLabel={stage.title}
        reflections={reflections}
        onSaveAction={isOwner ? addPageComment.bind(null, stage.id) : undefined}
        isOwner={isOwner}
      />
    </main>
  );
}
