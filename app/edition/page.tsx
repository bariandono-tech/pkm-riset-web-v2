import type { Metadata } from "next";
import { getEditionData } from "@/lib/data";
import EditionFront from "@/components/EditionFront";
import { canonicalAlternates } from "@/lib/meta";
import { site } from "@/lib/site";

export const revalidate = 60;

export const metadata: Metadata = {
  title: `The Sunday Edition — ${site.brandName}`,
  description: "Weekly newspaper compiled from Notion research data.",
  alternates: canonicalAlternates("/edition"),
};

export default async function EditionPage() {
  const [data] = await Promise.all([getEditionData()]);
  const printedAt = new Date().toISOString();

  return <EditionFront data={data} printedAt={printedAt} />;
}
