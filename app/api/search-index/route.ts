import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAllReferences, getAllStages } from "@/lib/data";
import { fetchPageMarkdown } from "@/lib/notion";
import { createClient } from "@/lib/supabase";

// Indeks pencarian isi konten (V2-4) untuk Command Palette. Sengaja route
// terpisah — BUKAN prop dari Masthead — supaya payload teks tidak menumpang
// di flight data setiap halaman; palette mengambilnya sekali saat pertama
// dibuka. Fetch blok di baliknya memakai cache 60 dtk yang sama dengan
// halaman baca, jadi request berulang tidak memukul Notion.

const MAX_TEXT = 5000; // per item — cukup untuk artikel; batasi payload

// Markdown/direktif → teks polos untuk pencarian & cuplikan.
function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, " ") // blok kode
    .replace(/<[^>]+>/g, " ") // HTML mentah (figure dari blok image)
    .replace(/^:::\S*.*$/gm, " ") // pembuka/penutup direktif callout/toggle
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^[#>\-|*\s]+/gm, " ") // penanda heading/quote/list/tabel
    .replace(/[*_~`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET() {
  // V2 Auth: di mode private, blokir akses tanpa session
  if (process.env.SITE_ACCESS_MODE === "private") {
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const [references, stages] = await Promise.all([getAllReferences(), getAllStages()]);

  const entries = [
    ...references.map((r) => ({
      id: r.id,
      kind: "reference" as const,
      title: r.title,
      href: `/reference/${r.id}`,
    })),
    ...stages.map((s) => ({
      id: s.id,
      kind: "project" as const,
      title: s.title,
      href: `/stage/${s.id}`,
    })),
  ];

  const items = await Promise.all(
    entries.map(async (e) => ({
      ...e,
      text: stripMarkdown(await fetchPageMarkdown(e.id)).slice(0, MAX_TEXT),
    }))
  );

  return NextResponse.json({ items });
}
