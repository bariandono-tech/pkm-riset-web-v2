export const revalidate = 60;

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChapterReader from "@/components/ChapterReader";
import NextUp from "@/components/NextUp";
import Marginalia from "@/components/Marginalia";
import ReferenceHideControl from "@/components/ReferenceHideControl";
import { addPageComment, hideReference, markReferenceRead, setReferenceProgress } from "@/app/actions";
import {
  getAllReferences,
  getAllTopics,
  getActionsFor,
  getReference,
  getReflectionsFor,
} from "@/lib/data";
import { getIsOwner } from "@/lib/auth";
import { renderMarkdown } from "@/lib/markdown";
import { formatDateLong, readingMinutes } from "@/lib/format";
import { canonicalAlternates } from "@/lib/meta";
import { site } from "@/lib/site";

export async function generateStaticParams() {
  const references = await getAllReferences();
  return references.map((r) => ({ id: r.id }));
}

// Judul & canonical per referensi (audit L.2). Pakai daftar cached tanpa
// konten (getAllReferences) — murah, tak menambah fetch Notion baru.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const references = await getAllReferences();
  const ref = references.find((r) => r.id === id);
  if (!ref) return { title: `Not found — ${site.brandName}` };
  return {
    title: `${ref.title} — ${site.brandName}`,
    description:
      ref.tagline || ref.description || `${ref.type} by ${ref.author} (${ref.year}).`,
    alternates: canonicalAlternates(`/reference/${id}`),
  };
}

const typeLabel = {
  Journal: "Journal",
  Book: "Book",
  "Web Clip": "Web Clip",
} as const;

const statusLabel = {
  Unread: "unread",
  "In Progress": "reading",
  Completed: "read",
} as const;

export default async function ReferencePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const isOwner = await getIsOwner();
  const reference = await getReference(id);
  if (!reference) notFound();

  const [references, topics, actions, reflections] = await Promise.all([
    getAllReferences(),
    getAllTopics(),
    getActionsFor("reference", reference.id),
    getReflectionsFor(reference.id),
  ]);

  const topicsById = new Map(topics.map((t) => [t.id, t.name]));
  // Pasangan id+nama Area induk — eyebrow pertama jadi tautan ke /topic/[id]
  // (audit B.3: navigasi ke atas dari reader sebelumnya buntu).
  const parentTopic = reference.topicIds
    .map((tid) => ({ id: tid, name: topicsById.get(tid) }))
    .find((p): p is { id: string; name: string } => Boolean(p.name));

  const { html, headings } = renderMarkdown(reference.content);

  // "Next in the library" ikut antrean baca: In Progress dulu, lalu Unread;
  // bila antrean kosong (semua tamat), fallback ke urutan array seperti dulu.
  const queue = [
    ...references.filter((r) => r.id !== reference.id && r.readStatus === "In Progress"),
    ...references.filter((r) => r.id !== reference.id && r.readStatus === "Unread"),
  ];
  const idx = references.findIndex((r) => r.id === reference.id);
  const nextRef = queue[0] ?? references[(idx + 1) % references.length];

  return (
    <main>
      <ChapterReader
        eyebrow={[
          parentTopic
            ? { label: parentTopic.name, href: `/topic/${parentTopic.id}` }
            : "Reference Library",
          `${typeLabel[reference.type]} · ${reference.year}`,
          statusLabel[reference.readStatus],
        ]}
        title={reference.title}
        titleEm={reference.tagline}
        bylineEm={reference.author}
        bylineRest={`(${reference.year}) · added ${formatDateLong(reference.addedDate)} · ≈ ${readingMinutes(reference.content)} min read`}
        html={html}
        headings={headings}
        checklist={actions}
        celebrationTitle={`${reference.title} — read.`}
        celebrationSub={`Reference finished · ≈ ${readingMinutes(reference.content)} min read`}
        onCompleteAction={
          reference.readStatus === "Completed" || !isOwner
            ? undefined
            : markReferenceRead.bind(null, reference.id)
        }
        onProgressAction={
          reference.readStatus === "Completed" || !isOwner
            ? undefined
            : setReferenceProgress.bind(null, reference.id)
        }
        initialProgress={reference.readProgress}
        isOwner={isOwner}
      />

      {nextRef && nextRef.id !== reference.id && (
        <NextUp
          label="Next in the library"
          title={`${nextRef.title} — ${nextRef.tagline}`}
          meta={`${nextRef.author} (${nextRef.year}) · ${typeLabel[nextRef.type]} · ${statusLabel[nextRef.readStatus]}`}
          href={`/reference/${nextRef.id}`}
          cta="open this reference →"
        />
      )}

      <Marginalia
        contextLabel={reference.title}
        reflections={reflections}
        onSaveAction={isOwner ? addPageComment.bind(null, reference.id) : undefined}
        isOwner={isOwner}
      />

      <ReferenceHideControl onHideAction={hideReference.bind(null, reference.id)} isOwner={isOwner} />
    </main>
  );
}
