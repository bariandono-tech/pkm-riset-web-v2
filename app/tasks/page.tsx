export const revalidate = 60;

import type { Metadata } from "next";
import WorkBoard from "@/components/WorkBoard";
import { getActionsWithTargets } from "@/lib/data";
import { getIsOwner } from "@/lib/auth";
import { canonicalAlternates } from "@/lib/meta";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Work Board — ${site.brandName}`,
  description:
    "All research tasks across stages on one board: what to do today, what is waiting, and what is overdue.",
  alternates: canonicalAlternates("/tasks"),
};

/** "Hari ini" dalam zona waktu penulis (WIB / Asia-Pontianak), format YYYY-MM-DD. */
function todayInPontianak(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Pontianak",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export default async function TasksPage() {
  const isOwner = await getIsOwner();
  const items = await getActionsWithTargets();

  return (
    <main>
      <WorkBoard items={items} todayIso={todayInPontianak()} isOwner={isOwner} />
    </main>
  );
}
