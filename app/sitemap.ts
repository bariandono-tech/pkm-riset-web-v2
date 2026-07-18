import type { MetadataRoute } from "next";
import { getAllReferences, getAllStages, getAllTopics } from "@/lib/data";

// Sitemap dinamis dari data Notion — setiap referensi, tahap, dan area punya
// entri sendiri sehingga mesin pencari mengindeks seluruh arsip riset.
export const revalidate = 3600;

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [references, stages, topics] = await Promise.all([
    getAllReferences(),
    getAllStages(),
    getAllTopics(),
  ]);

  return [
    { url: SITE, changeFrequency: "daily", priority: 1 },
    { url: `${SITE}/today`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE}/tasks`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE}/shelf`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE}/edition`, changeFrequency: "weekly", priority: 0.8 },
    ...topics.map((t) => ({
      url: `${SITE}/topic/${t.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...stages.map((s) => ({
      url: `${SITE}/stage/${s.id}`,
      lastModified: new Date(s.updatedDate),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...references.map((r) => ({
      url: `${SITE}/reference/${r.id}`,
      lastModified: new Date(r.addedDate),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
