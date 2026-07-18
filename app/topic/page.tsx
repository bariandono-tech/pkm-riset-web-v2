export const revalidate = 60;

import type { Metadata } from "next";
import Link from "next/link";
import { getAllStages, getTopicHubs, type TopicHub } from "@/lib/data";
import { toRoman } from "@/lib/format";
import { canonicalAlternates } from "@/lib/meta";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Areas & Resources — ${site.brandName}`,
  description:
    "PARA hubs: every Area and Resource with the stages, tasks, and references that live beneath it.",
  alternates: canonicalAlternates("/topic"),
};

// Halaman indeks Area — hub PARA.
// Setiap Area adalah payung: Proyek (Projects), Tugas (Tasks, transitif via
// proyek), dan Referensi (Notes) hidup di bawahnya. Resource dipisah karena
// dalam PARA ia pustaka minat — umumnya hanya mengumpulkan referensi.

function AreaCard({ hub, num }: { hub: TopicHub; num: string }) {
  const { topic, stages, actions, references } = hub;

  const stagesDone = stages.filter((s) => s.status === "Done").length;
  const ongoing = stages.find((s) => s.status === "Ongoing");
  const actionsOpen = actions.filter((a) => a.action.status !== "Done").length;
  const refsCompleted = references.filter((r) => r.readStatus === "Completed").length;
  const avgRead = references.length
    ? Math.round(references.reduce((s, r) => s + r.readProgress, 0) / references.length)
    : 0;

  // Denyut area: progres proyek bila ada proyek; kalau belum, progres baca.
  const pulsePct = stages.length
    ? Math.round((stagesDone / stages.length) * 100)
    : avgRead;
  const pulseLabel = stages.length
    ? `${stagesDone}/${stages.length} stages done`
    : references.length
      ? `${avgRead}% reading progress`
      : "no activity yet";

  return (
    <Link href={`/topic/${topic.id}`} className="library-item area-item">
      <div className="lib-num">{num}</div>
      <div className="lib-body">
        <h3 className="lib-title">{topic.name}</h3>
        {topic.description && <p className="lib-desc">{topic.description}</p>}
        <div className="lib-meta">
          <span>{topic.type}</span>
          <span className="dot">·</span>
          {ongoing ? (
            <span className="area-ongoing">ongoing: {ongoing.title}</span>
          ) : stages.length > 0 ? (
            <span>no ongoing stage</span>
          ) : (
            <span>no stages mapped yet</span>
          )}
        </div>
      </div>
      <div className="lib-progress area-facets">
        <ul className="area-facet-list">
          <li>
            <span className="facet-label">Stages</span>
            <span className="facet-value">
              <strong>{stages.length}</strong>
              {stages.length > 0 && ` · ${stagesDone} done`}
            </span>
          </li>
          <li>
            <span className="facet-label">Tasks</span>
            <span className="facet-value">
              <strong>{actions.length}</strong>
              {actions.length > 0 && ` · ${actionsOpen} open`}
            </span>
          </li>
          <li>
            <span className="facet-label">References</span>
            <span className="facet-value">
              <strong>{references.length}</strong>
              {references.length > 0 && ` · ${refsCompleted} read`}
            </span>
          </li>
        </ul>
        <div className="progress-bar">
          <div
            className={`progress-fill ${pulsePct >= 100 ? "done" : ""}`}
            style={{ width: `${pulsePct}%` }}
          />
        </div>
        <div className="progress-label">{pulseLabel}</div>
      </div>
    </Link>
  );
}

export default async function TopicIndexPage() {
  const [hubs, allStages] = await Promise.all([getTopicHubs(), getAllStages()]);

  const areas = hubs.filter((h) => h.topic.type === "Area");
  const resources = hubs.filter((h) => h.topic.type === "Resource");

  const totalProjects = hubs.reduce((s, h) => s + h.stages.length, 0);
  const totalActions = hubs.reduce((s, h) => s + h.actions.length, 0);
  const openActions = hubs.reduce(
    (s, h) => s + h.actions.filter((a) => a.action.status !== "Done").length,
    0
  );
  const totalRefs = hubs.reduce((s, h) => s + h.references.length, 0);

  // Tahap yang belum dipetakan ke area mana pun — sinyal agar relasi "Area"
  // di Projects [PARA] diisi, bukan kesalahan tampilan.
  const mappedStageIds = new Set(hubs.flatMap((h) => h.stages.map((s) => s.id)));
  const unmappedStages = allStages.filter((s) => !mappedStageIds.has(s.id)).length;

  let counter = 0;

  return (
    <main>
      <section className="library">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="section-eyebrow">Areas &amp; Resources · PARA</div>
              <h2 className="section-title">
                {areas.length} areas, {resources.length} resources.{" "}
                <em>Stages, tasks, and references live beneath them.</em>
              </h2>
              <p className="section-deck">
                In PARA, an Area is the top of the hierarchy: stages run inside it,
                tasks attach to stages, and references map directly to the area.
                Pick one to open its full work hub.
              </p>
            </div>
          </div>

          <div className="hero-meta area-summary">
            <div className="meta-cell">
              <span className="meta-label">Areas</span>
              <span className="meta-value">{areas.length}</span>
              <span className="meta-sub">ongoing responsibilities</span>
            </div>
            <div className="meta-cell">
              <span className="meta-label">Stages</span>
              <span className="meta-value">{totalProjects}</span>
              <span className="meta-sub">mapped to areas</span>
            </div>
            <div className="meta-cell">
              <span className="meta-label">Tasks</span>
              <span className="meta-value">{totalActions}</span>
              <span className="meta-sub">{openActions} still open</span>
            </div>
            <div className="meta-cell">
              <span className="meta-label">References</span>
              <span className="meta-value">{totalRefs}</span>
              <span className="meta-sub">mapped across areas &amp; resources</span>
            </div>
          </div>

          {areas.length > 0 && (
            <>
              <div className="area-group-head">
                <span className="area-group-title">Areas</span>
                <em>ongoing responsibilities · {areas.length}</em>
              </div>
              <div className="library-list">
                {areas.map((hub) => (
                  <AreaCard key={hub.topic.id} hub={hub} num={toRoman(++counter)} />
                ))}
              </div>
            </>
          )}

          {resources.length > 0 && (
            <>
              <div className="area-group-head">
                <span className="area-group-title">Resources</span>
                <em>topics of interest &amp; reference · {resources.length}</em>
              </div>
              <div className="library-list">
                {resources.map((hub) => (
                  <AreaCard key={hub.topic.id} hub={hub} num={toRoman(++counter)} />
                ))}
              </div>
            </>
          )}

          <div className="lib-foot">
            <span>
              Showing {hubs.length} areas &amp; resources.
              {unmappedStages > 0 &&
                ` ${unmappedStages} stages not mapped yet — fill the "Area" relation in Projects [PARA].`}
            </span>
            <span>Source: Areas/Resources · Projects · Tasks · Notes [PARA] · Notion</span>
          </div>
        </div>
      </section>
    </main>
  );
}
