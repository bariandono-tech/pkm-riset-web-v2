import { getNotionTopics, getNotionReferences, getNotionStages, getNotionActions, getNotionReflections, getNotionPageComments, fetchPageMarkdown, fetchFirstImageUrl, getNotionWidgets } from "./notion";
import snapshotJson from "@/data/snapshot.json";
import type { Action, Reference, Reflection, Stage, Topic, TargetType, Widget } from "./types";

// ============================================================
// Lapisan data — SATU-SATUNYA tempat yang tahu asal data.
//
// Sumber utama: Notion API LANGSUNG, tiap halaman auto-refresh tiap 60 detik
// (ISR, lihat `export const revalidate = 60` di tiap page.tsx). Jadi edit di
// Notion nongol di situs dalam maks 60 detik, tanpa sync/commit/push manual.
//
// data/snapshot.json (hasil `npm run sync`) HANYA jaring pengaman: dipakai
// bila panggilan live ke Notion gagal (API down, token bermasalah, rate
// limit) — supaya situs tetap tampil dengan data terakhir yang diketahui,
// bukan crash/kosong. Snapshot tidak lagi sumber utama, jadi silakan tetap
// jalankan `npm run sync` sesekali untuk memperbarui jaring pengaman ini.
// ============================================================

const snapshot = snapshotJson as unknown as {
  topics: Topic[];
  references: Reference[];
  stages: Stage[];
  actions: Action[];
  reflections: Reflection[];
};

// Coba Notion live dulu; kalau gagal (network/rate-limit/token), pakai
// snapshot sebagai jaring pengaman. Kalau live sukses tapi hasilnya kosong
// (mis. filter Notion tak menemukan apa pun), itu tetap dianggap valid —
// bukan alasan untuk diam-diam menimpa dengan data snapshot yang lama.
async function fromSnapshotOrLive<T>(cached: T[] | undefined, live: () => Promise<T[]>): Promise<T[]> {
  try {
    return await live();
  } catch (err) {
    console.error("Notion API gagal, pakai snapshot sebagai fallback:", err);
    return cached ?? [];
  }
}

export async function getAllTopics(): Promise<Topic[]> {
  return fromSnapshotOrLive(snapshot.topics, getNotionTopics);
}

export async function getTopic(id: string): Promise<Topic | undefined> {
  const topics = await getAllTopics();
  return topics.find((t) => t.id === id);
}

export async function getAllReferences(): Promise<Reference[]> {
  return fromSnapshotOrLive(snapshot.references, getNotionReferences);
}

export async function getReference(id: string): Promise<Reference | undefined> {
  const references = await getAllReferences();
  const ref = references.find((r) => r.id === id);
  return withPageContent(ref, id);
}

// Konten (markdown) tidak lagi ditarik di daftar (lihat notion.ts). Untuk satu
// halaman yang benar-benar dibaca, ambil konten lazily di sini. Bila fallback
// snapshot sudah menyertakan konten, pakai apa adanya; kalau live (content ""),
// tarik markdown halaman itu SAJA. Gagal tarik → kembalikan tanpa konten,
// bukan crash: halaman tetap tampil walau isinya kosong.
async function withPageContent<T extends { content: string }>(
  item: T | undefined,
  id: string,
): Promise<T | undefined> {
  if (!item || item.content) return item;
  try {
    return { ...item, content: await fetchPageMarkdown(id) };
  } catch (err) {
    console.error("Gagal menarik konten halaman Notion, tampilkan tanpa isi:", err);
    return item;
  }
}

/** 5 referensi terbaru untuk aside hero, urut tanggal ditambahkan (desc). */
export async function getLatestReferences(limit = 5): Promise<Reference[]> {
  const references = await getAllReferences();
  return references
    .sort((a, b) => b.addedDate.localeCompare(a.addedDate))
    .slice(0, limit);
}

/** Semua referensi yang dipetakan ke satu topik (Area/Resource). */
export async function getReferencesForTopic(topicId: string): Promise<Reference[]> {
  const references = await getAllReferences();
  return references.filter((r) => r.topicIds.includes(topicId));
}

export async function getAllStages(): Promise<Stage[]> {
  const stages = await fromSnapshotOrLive(snapshot.stages, getNotionStages);
  return [...stages]
    // Snapshot lama belum menyimpan topicIds — normalkan supaya konsumen
    // (SeriesMap, hub area) boleh mengandalkan array selalu ada.
    .map((s) => ({ ...s, topicIds: s.topicIds ?? [] }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getStage(id: string): Promise<Stage | undefined> {
  const stages = await getAllStages();
  const stage = stages.find((s) => s.id === id);
  return withPageContent(stage, id);
}

export async function getOngoingStage(): Promise<Stage | undefined> {
  const stages = await getAllStages();
  return stages.find((s) => s.status === "Ongoing");
}

/** Date range penelitian: earliest startDate → latest endDate/deadline dari semua stage.
 *  Kosong ({ start: null, end: null }) bila tidak satupun stage punya tanggal. */
export async function getResearchPeriod(): Promise<{ start: string | null; end: string | null }> {
  const stages = await getAllStages();
  const dates = stages.flatMap((s) =>
    [s.startDate, s.endDate, s.deadline].filter((d): d is string => Boolean(d))
  );
  if (dates.length === 0) return { start: null, end: null };
  return {
    start: dates.reduce((a, b) => (a < b ? a : b)),
    end: dates.reduce((a, b) => (a > b ? a : b)),
  };
}

export async function getAllActions(): Promise<Action[]> {
  return fromSnapshotOrLive(snapshot.actions, getNotionActions);
}

export async function getActionsFor(
  targetType: TargetType,
  targetId: string
): Promise<Action[]> {
  const actions = await getAllActions();
  return actions.filter((a) => a.targetType === targetType && a.targetId === targetId);
}

export async function getAllReflections(): Promise<Reflection[]> {
  return fromSnapshotOrLive(snapshot.reflections, getNotionReflections);
}

export async function getReflectionsFor(targetId: string): Promise<Reflection[]> {
  // Jurnal (database Notes) + komentar halaman Notion (V2-2) — komentar
  // adalah tempat catatan Marginalia (N1) mendarat, jadi ikut tampil kembali.
  // Komentar tak punya padanan snapshot: bila fetch gagal, fetchNotion sudah
  // mengembalikan kosong dan jurnal tetap tampil.
  const [reflections, comments] = await Promise.all([
    getAllReflections(),
    getNotionPageComments(targetId),
  ]);
  return [...reflections.filter((r) => r.targetId === targetId), ...comments].sort(
    (a, b) => (a.createdAt < b.createdAt ? 1 : -1)
  );
}

// ============================================================
// Agregasi untuk Papan Kerja (/tasks) — hanya penambahan.
// ============================================================

export interface ResolvedAction {
  action: Action;
  /** Target yang berhasil di-resolve; null bila targetId kosong / tak ditemukan. */
  target: { label: string; href: string } | null;
}

/** Semua Action dengan target (Stage/Reference) yang sudah di-resolve ke judul + tautan. */
export async function getActionsWithTargets(): Promise<ResolvedAction[]> {
  const [actions, stages, references] = await Promise.all([
    getAllActions(),
    getAllStages(),
    getAllReferences(),
  ]);
  const stageById = new Map(stages.map((s) => [s.id, s]));
  const refById = new Map(references.map((r) => [r.id, r]));

  return actions.map((action) => {
    if (action.targetType === "stage") {
      const s = action.targetId ? stageById.get(action.targetId) : undefined;
      return {
        action,
        target: s
          ? { label: `Stage ${s.sortOrder} · ${s.title}`, href: `/stage/${s.id}` }
          : null,
      };
    }
    const r = action.targetId ? refById.get(action.targetId) : undefined;
    return {
      action,
      target: r ? { label: r.title, href: `/reference/${r.id}` } : null,
    };
  });
}

// ============================================================
// Agregasi hub PARA — Area sebagai payung Proyek + Tugas + Referensi.
//
// Relasi yang dipakai (semua sudah ada di Notion, tak butuh backend baru):
//   Area → Referensi : langsung, via Notes.Area/Resource (reference.topicIds)
//   Area → Proyek    : langsung, via Projects.Area      (stage.topicIds)
//   Area → Tugas     : transitif, Tasks.Project → Stage → Area
// ============================================================

export interface TopicHub {
  topic: Topic;
  stages: Stage[]; // proyek yang dipetakan ke area ini, urut sortOrder
  actions: ResolvedAction[]; // tugas milik proyek-proyek area ini
  references: Reference[];
}

/** Satu hub lengkap per Topic (Area/Resource), urutan mengikuti Notion. */
export async function getTopicHubs(): Promise<TopicHub[]> {
  const [topics, stages, actions, references] = await Promise.all([
    getAllTopics(),
    getAllStages(),
    getActionsWithTargets(),
    getAllReferences(),
  ]);

  return topics.map((topic) => {
    const topicStages = stages.filter((s) => (s.topicIds ?? []).includes(topic.id));
    const stageIds = new Set(topicStages.map((s) => s.id));
    return {
      topic,
      stages: topicStages,
      actions: actions.filter(
        (a) => a.action.targetType === "stage" && stageIds.has(a.action.targetId)
      ),
      references: references.filter((r) => r.topicIds.includes(topic.id)),
    };
  });
}

// ============================================================
// Agregasi The Pulse — dashboard denyut riset di beranda.
// Semua dihitung dari properti Notion yang SUDAH ada (due, addedDate,
// updatedDate, status) — sengaja nol properti baru di Notion.
// ============================================================

export interface PulseTopicStat {
  topic: Topic;
  refsDone: number;
  refsTotal: number;
  stagesDone: number;
  stagesTotal: number;
  actionsDone: number;
  actionsTotal: number;
  /** Rata-rata readProgress referensi area ini, 0–100. */
  readPct: number;
}

export interface PulseDay {
  date: string; // ISO yyyy-mm-dd
  count: number;
}

export interface PulseVelocity {
  /** tasks/week dari Done total ÷ minggu umur proyek (tidak bisa bila tidak ada stage). */
  tasksPerWeek: number | null;
  /** Estimasi minggu sampai semua stage Done (null bila tidak bisa dihitung). */
  weeksToFinish: number | null;
  /** Done total. */
  tasksDone: number;
  /** Minggu umur proyek (dari stage tertua). */
  projectWeeks: number;
}

export interface PulseData {
  /** Tugas belum Done yang punya due, terurut due naik, dibagi tiga ember. */
  overdue: ResolvedAction[];
  dueSoon: ResolvedAction[]; // ≤ 7 hari ke depan (termasuk hari ini)
  dueLater: ResolvedAction[];
  topics: PulseTopicStat[];
  /** 52 minggu × 7 hari terakhir, indeks 0 = hari tertua. */
  heatmap: PulseDay[];
  activeDays: number;
  totalEvents: number;
  /** Velocity: tasks/week + proyeksi selesai. Null bila data tidak cukup. */
  velocity: PulseVelocity;
}

/** yyyy-mm-dd lokal — konsisten dengan tanggal date-only dari Notion. */
function isoDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export async function getPulseData(): Promise<PulseData> {
  const [hubs, actions, references, stages] = await Promise.all([
    getTopicHubs(),
    getActionsWithTargets(),
    getAllReferences(),
    getAllStages(),
  ]);

  // — Radar tenggat: hanya tugas ber-due yang belum Done —
  const today = isoDay(new Date());
  const weekEnd = isoDay(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
  const dated = actions
    .filter((a) => a.action.due && a.action.status !== "Done")
    .sort((a, b) => a.action.due!.localeCompare(b.action.due!));
  const dayOf = (iso: string) => iso.slice(0, 10);
  const overdue = dated.filter((a) => dayOf(a.action.due!) < today);
  const dueSoon = dated.filter(
    (a) => dayOf(a.action.due!) >= today && dayOf(a.action.due!) <= weekEnd
  );
  const dueLater = dated.filter((a) => dayOf(a.action.due!) > weekEnd);

  // — Statistik per Area/Resource, dari hub PARA yang sudah ada —
  const topics: PulseTopicStat[] = hubs.map((h) => ({
    topic: h.topic,
    refsDone: h.references.filter((r) => r.readStatus === "Completed").length,
    refsTotal: h.references.length,
    stagesDone: h.stages.filter((s) => s.status === "Done").length,
    stagesTotal: h.stages.length,
    actionsDone: h.actions.filter((a) => a.action.status === "Done").length,
    actionsTotal: h.actions.length,
    readPct:
      h.references.length === 0
        ? 0
        : Math.round(
            h.references.reduce((sum, r) => sum + r.readProgress, 0) /
              h.references.length
          ),
  }));

  // — Heatmap 364 hari (52 minggu): referensi ditambahkan + tahap diperbarui per hari —
  // Jendela setahun penuh supaya DeckActivity bisa memakai sel kecil ala GitHub
  // dan tetap mengisi lebar kolomnya. Konsumen yang butuh rentang lebih pendek
  // meng-slice sendiri dari ekor array (ResearchPulse: 12 minggu terakhir).
  const counts = new Map<string, number>();
  const bump = (iso?: string) => {
    if (!iso) return;
    const day = dayOf(iso);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  };
  references.forEach((r) => bump(r.addedDate));
  stages.forEach((s) => bump(s.updatedDate));

  const heatmap: PulseDay[] = [];
  const HEATMAP_DAYS = 52 * 7;
  for (let i = HEATMAP_DAYS - 1; i >= 0; i--) {
    const date = isoDay(new Date(Date.now() - i * 24 * 60 * 60 * 1000));
    heatmap.push({ date, count: counts.get(date) ?? 0 });
  }
  const activeDays = heatmap.filter((d) => d.count > 0).length;
  const totalEvents = heatmap.reduce((sum, d) => sum + d.count, 0);

  // — Velocity: Done total ÷ minggu umur proyek —
  // Action tidak punya tanggal selesai → jujur pakai Done total ÷ umur proyek.
  // Umur proyek = minggu sejak stage tertua (startDate atau updatedDate tertua).
  const tasksDone = actions.filter((a) => a.action.status === "Done").length;
  const msPerWeek = 7 * 24 * 60 * 60 * 1000;

  const projectStartMs = stages.reduce((min, s) => {
    const d = s.startDate ? new Date(s.startDate).getTime() : null;
    return d !== null && d < min ? d : min;
  }, Date.now());

  const projectWeeks = Math.max(1, Math.round((Date.now() - projectStartMs) / msPerWeek));
  const tasksPerWeek = projectWeeks > 0 ? Math.round((tasksDone / projectWeeks) * 10) / 10 : null;

  const stagesTotal = stages.length;
  const stagesDone = stages.filter((s) => s.status === "Done").length;
  const stagesRemaining = stagesTotal - stagesDone;
  const weeksToFinish = tasksPerWeek !== null && tasksPerWeek > 0
    ? Math.ceil(stagesRemaining / tasksPerWeek)
    : null;

  const velocity: PulseVelocity = { tasksPerWeek, weeksToFinish, tasksDone, projectWeeks };

  return { overdue, dueSoon, dueLater, topics, heatmap, activeDays, totalEvents, velocity };
}

export async function getTopicHub(id: string): Promise<TopicHub | undefined> {
  const hubs = await getTopicHubs();
  return hubs.find((h) => h.topic.id === id);
}

/**
 * Tahapan dikelompokkan per area untuk Peta Riset. Tiap area punya kanvas
 * sendiri (Pos X/Y dan Order Index berlaku per area, tidak saling menimpa).
 * Kelompok `topic: null` menampung tahap yang belum dipetakan ke area mana
 * pun — perilaku lama tetap jalan sebelum relasi Area diisi di Notion.
 */
export interface StageGroup {
  topic: Topic | null;
  stages: Stage[];
}

export async function getStageGroups(): Promise<StageGroup[]> {
  const [topics, stages] = await Promise.all([getAllTopics(), getAllStages()]);
  const topicIdSet = new Set(topics.map((t) => t.id));

  const groups: StageGroup[] = topics
    .map((topic) => ({
      topic,
      stages: stages.filter((s) => (s.topicIds ?? []).includes(topic.id)),
    }))
    .filter((g) => g.stages.length > 0);

  // Tahap tanpa relasi Area valid (kosong / menunjuk topic yang tak dikenal).
  const unassigned = stages.filter(
    (s) => !(s.topicIds ?? []).some((id) => topicIdSet.has(id))
  );
  if (unassigned.length > 0) groups.push({ topic: null, stages: unassigned });

  return groups;
}

// ============================================================
// Agregasi The Docket — Proyek naik ke halaman depan (P1).
// Semua dari getter yang sudah ada, TANPA fetch Notion baru:
//   task     : Action targetType "stage" milik stage ini
//   referensi: Reference yang topicIds-nya beririsan dgn stage.topicIds
//   prasyarat: dependencyIds ter-resolve → status Done/belum
// ============================================================

export interface ProjectDossier {
  stage: Stage;
  tasksDone: number;
  tasksTotal: number;
  taskPct: number;
  /** Due terdekat dari task belum Done (ISO yyyy-mm-dd), null bila tak ada. */
  nextDue: string | null;
  overdueCount: number;
  references: Reference[];
  /** Tahap prasyarat (Dependencies) dengan status selesainya. */
  prereqs: { stage: Stage; done: boolean }[];
  topicNames: string[];
}

/** Satu dossier per Stage, urut sortOrder (mengikuti getAllStages). */
export async function getProjectDossiers(): Promise<ProjectDossier[]> {
  const [stages, actions, references, topics] = await Promise.all([
    getAllStages(),
    getAllActions(),
    getAllReferences(),
    getAllTopics(),
  ]);
  const stageById = new Map(stages.map((s) => [s.id, s]));
  const topicNameById = new Map(topics.map((t) => [t.id, t.name]));
  const today = isoDay(new Date());
  const dayOf = (iso: string) => iso.slice(0, 10);

  return stages.map((stage) => {
    const mine = actions.filter(
      (a) => a.targetType === "stage" && a.targetId === stage.id
    );
    const tasksTotal = mine.length;
    const tasksDone = mine.filter((a) => a.status === "Done").length;
    const taskPct = tasksTotal === 0 ? 0 : Math.round((tasksDone / tasksTotal) * 100);

    const openDues = mine
      .filter((a) => a.due && a.status !== "Done")
      .map((a) => dayOf(a.due!))
      .sort();
    const nextDue = openDues[0] ?? null;
    const overdueCount = openDues.filter((d) => d < today).length;

    const topicIds = stage.topicIds ?? [];
    const stageRefs =
      topicIds.length === 0
        ? []
        : references.filter((r) => r.topicIds.some((id) => topicIds.includes(id)));

    // Dependencies is a symmetric self-relation in Notion; a true prerequisite
    // is a linked stage that comes earlier in the sequence (lower sortOrder).
    const prereqs = stage.dependencyIds
      .map((id) => stageById.get(id))
      .filter((s): s is Stage => Boolean(s))
      .filter((s) => s.sortOrder < stage.sortOrder)
      .map((s) => ({ stage: s, done: s.status === "Done" }));

    const topicNames = topicIds
      .map((id) => topicNameById.get(id))
      .filter((n): n is string => Boolean(n));

    return {
      stage,
      tasksDone,
      tasksTotal,
      taskPct,
      nextDue,
      overdueCount,
      references: stageRefs,
      prereqs,
      topicNames,
    };
  });
}

// ============================================================
// The Sunday Edition — koran mingguan otomatis (E1).
// Semua dihitung dari getter yang sudah ada (A), TANPA fetch Notion baru.
// ============================================================

export interface LeadStage {
  kind: "stage";
  stage: Stage;
  title: string;
  deck: string;
  readingMin: number;
  tasksDone: number;
  tasksTotal: number;
}

export interface LeadReference {
  kind: "reference";
  reference: Reference;
}

export type Lead = LeadStage | LeadReference;

export interface NewRef {
  reference: Reference;
}

export interface Movement {
  stage: Stage;
  stageNo: number;
  status: string;
}

export interface LedgerEntry {
  action: ResolvedAction;
  overdue: boolean;
}

export interface EditionNumbers {
  refsTotal: number;
  refsCompleted: number;
  stagesDone: number;
  stagesTotal: number;
  /** 7 sel heatmap terakhir dari getPulseData().heatmap. */
  weekActivity: { date: string; count: number }[];
}

export interface MarginaliaComment {
  author: string;
  initials: string;
  content: string;
  createdAt: string; // ISO datetime
  targetTitle: string;
}

export interface EditionData {
  editionNo: number;
  isoWeek: string;
  startDate: string; // "yyyy-mm-dd"
  endDate: string;   // "yyyy-mm-dd"
  lead: Lead | null;
  newRefs: NewRef[];
  movements: Movement[];
  ledger: {
    todo: number;
    doing: number;
    done: number;
    dueThisWeek: LedgerEntry[];
  };
  numbers: EditionNumbers;
  marginalia: MarginaliaComment[];
}

/**
 * Kompilasi data untuk The Sunday Edition.
 * Jendela: Senin 00:00 – Minggu 23:59 waktu server.
 * editionNo dihitung dari minggu pertama ada data (addedDate tertua).
 */
export async function getEditionData(): Promise<EditionData> {
  const [references, stages, resolvedActions, pulseData] = await Promise.all([
    getAllReferences(),
    getAllStages(),
    getActionsWithTargets(),
    getPulseData(),
  ]);

  // actions: Action[] — dipakai hanya untuk hitungan status (To Do/Doing/Done)
  const actions = await getAllActions();

  const now = new Date();
  const epochStart = new Date(
    Math.min(
      ...references.map((r) => new Date(r.addedDate).getTime()).filter((t) => !isNaN(t)),
      now.getTime()
    )
  );
  const { isoWeek, start, end, editionNo } = weekOf(now, epochStart);

  const startDate = toIsoDate(start);
  const endDate = toIsoDate(end);

  // Helper: cek apakah ISO datetime masuk minggu ini
  const inWeekFn = (iso?: string) => iso ? inWeek(iso, start, end) : false;

  // --- Lead: prioritas 1 = stage Done minggu ini ---
  const doneThisWeek = stages
    .filter((s) => s.status === "Done" && inWeekFn(s.updatedDate))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  let lead: Lead | null = null;
  if (doneThisWeek.length > 0) {
    const s = doneThisWeek[0];
    lead = { kind: "stage", stage: s, title: `STAGE ${s.sortOrder} CONCLUDED: ${s.title}`, deck: s.description, readingMin: readingMinutes(s.content), tasksDone: 0, tasksTotal: 0 };
  }

  // --- Prioritas 2: stage Ongoing ---
  if (!lead) {
    const ongoing = stages.find((s) => s.status === "Ongoing");
    if (ongoing) {
      const stageTasks = resolvedActions.filter(
        (a) => a.action.targetType === "stage" && a.action.targetId === ongoing.id
      );
      const tasksDone = stageTasks.filter((a) => a.action.status === "Done").length;
      lead = {
        kind: "stage",
        stage: ongoing,
        title: `THE WORK CONTINUES: ${ongoing.title}`,
        deck: ongoing.description,
        readingMin: readingMinutes(ongoing.content),
        tasksDone,
        tasksTotal: stageTasks.length,
      };
    }
  }

  // --- Prioritas 3: referensi terbaru minggu ini ---
  if (!lead) {
    const newRefs = references
      .filter((r) => inWeekFn(r.addedDate))
      .sort((a, b) => b.addedDate.localeCompare(a.addedDate));
    if (newRefs.length > 0) {
      lead = { kind: "reference", reference: newRefs[0] };
    }
  }

  // --- New on the Desk: referensi addedDate ∈ minggu ini ---
  const newRefs = references
    .filter((r) => inWeekFn(r.addedDate))
    .sort((a, b) => b.addedDate.localeCompare(a.addedDate))
    .map((reference) => ({ reference }));

  // --- Movements: stages updatedDate ∈ minggu ini ---
  const movements: Movement[] = stages
    .filter((s) => inWeekFn(s.updatedDate))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((stage) => ({ stage, stageNo: stage.sortOrder, status: stage.status }));

  // --- The Ledger: snapshot status + due minggu ini ---
  const todo = actions.filter((a) => a.status === "To Do").length;
  const doing = actions.filter((a) => a.status === "Doing").length;
  const done = actions.filter((a) => a.status === "Done").length;

  const today = toIsoDate(now);
  const weekEndIso = toIsoDate(end);
  const dueThisWeek: LedgerEntry[] = resolvedActions
    .filter((a) => a.action.due && a.action.due >= startDate && a.action.due <= weekEndIso)
    .map((a) => ({ action: a, overdue: a.action.due! < today }));

  // --- By the Numbers ---
  const refsCompleted = references.filter((r) => r.readStatus === "Completed").length;
  const stagesDone = stages.filter((s) => s.status === "Done").length;
  // 7 sel heatmap terakhir (indeks 77-83 = 7 hari terakhir)
  const weekActivity = pulseData.heatmap.slice(-7);

  // --- Marginalia: komentar dengan createdAt ISO (bukan teks relatif) ---
  // Komentar Notion punya createdAt = ISO; jurnal punya teks relatif → diskip
  const allComments: MarginaliaComment[] = [];
  for (const ref of references) {
    const comments = await getReflectionsFor(ref.id);
    for (const c of comments) {
      // createdAt ISO punya format "2026-07-10T..." bukan "3 hari lalu"
      if (/^\d{4}-\d{2}-\d{2}T/.test(c.createdAt) && inWeekFn(c.createdAt)) {
        allComments.push({
          author: c.author,
          initials: c.initials,
          content: c.content,
          createdAt: c.createdAt,
          targetTitle: ref.title,
        });
      }
    }
  }
  allComments.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return {
    editionNo,
    isoWeek,
    startDate,
    endDate,
    lead,
    newRefs,
    movements,
    ledger: { todo, doing, done, dueThisWeek },
    numbers: {
      refsTotal: references.length,
      refsCompleted,
      stagesDone,
      stagesTotal: stages.length,
      weekActivity,
    },
    marginalia: allComments,
  };
}

// Helper dari format.ts (sudah tersedia)
import { weekOf, inWeek, toIsoDate, readingMinutes } from "./format";

/** Jalankan `worker` atas `items` dengan maksimal `size` tugas paralel. */
async function runPool<T>(
  items: T[],
  size: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let i = 0;
  const next = async (): Promise<void> => {
    const idx = i++;
    if (idx >= items.length) return;
    await worker(items[idx]);
    return next();
  };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, next));
}

/**
 * Semua Notes untuk The Shelf, urut addedDate desc. coverUrl diisi berlapis:
 * page.cover (sudah dari getNotionReferences) → gambar pertama isi catatan
 * (fetchFirstImageUrl, hanya untuk yang kosong, pool 3 paralel agar tak
 * menabrak rate limit Notion ±3 rps) → undefined (komponen pakai kain CSS).
 * Dipakai <img> biasa; meski URL file Notion kedaluwarsa ~1 jam, ISR 60 dtk
 * me-render ulang dengan URL segar (pola sama blok image lib/notion.ts:176).
 */
export async function getShelf(): Promise<Reference[]> {
  const refs = await getAllReferences();
  const needImage = refs.filter((r) => !r.coverUrl);
  const resolved = new Map<string, string>();
  await runPool(needImage, 3, async (r) => {
    const url = await fetchFirstImageUrl(r.id);
    if (url) resolved.set(r.id, url);
  });
  return refs
    .map((r) => (r.coverUrl ? r : { ...r, coverUrl: resolved.get(r.id) }))
    .sort((a, b) => b.addedDate.localeCompare(a.addedDate));
}

// ============================================================
// The Deck — widget Notion-driven di beranda (W1).
// ============================================================

/**
 * Widget aktif untuk beranda, urut `order`. SENGAJA tanpa fallback snapshot:
 * widget murni kosmetik — kalau Notion down / DB belum dibuat, deck hilang dan
 * beranda tetap utuh (guardrail fail-soft W1). scripts/sync-notion.mts pun
 * tak perlu menyimpannya.
 */
export async function getWidgets(): Promise<Widget[]> {
  try {
    const widgets = await getNotionWidgets();
    return widgets.filter((w) => w.enabled).sort((a, b) => a.order - b.order);
  } catch (err) {
    console.error("getWidgets gagal, deck disembunyikan:", err);
    return [];
  }
}
