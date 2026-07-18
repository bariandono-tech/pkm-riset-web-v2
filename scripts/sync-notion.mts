// Pre-cache Notion → data/snapshot.json
//
// Menarik seluruh data dari Notion SEKALI (pakai mapper yang sudah ada di
// lib/notion.ts, tanpa duplikasi logika), lalu menyimpannya ke satu file JSON.
// App membaca snapshot ini saat build — jadi build tidak bergantung pada koneksi
// Notion, kebal rate-limit, dan load instan.
//
// Jalankan setiap kali data Notion berubah:  npm run sync
//
// Kenapa .mts: agar Node menjalankannya sebagai ES module + type stripping.

import { config } from "dotenv";
config({ path: ".env.local" });

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

// Import mapper SETELAH dotenv di-load, supaya lib/notion.ts membaca NOTION_TOKEN
// yang sudah tersedia di process.env (const-nya dievaluasi saat import ini).
const notion = await import("../lib/notion.ts");

async function main() {
  console.log("Menarik data dari Notion...");

  // withContent=true: snapshot jaring-pengaman harus menyimpan konten lengkap,
  // karena app tak lagi menariknya di jalur daftar (lihat lib/notion.ts).
  const [topics, references, stages, actions, reflections] = await Promise.all([
    notion.getNotionTopics(),
    notion.getNotionReferences(true),
    notion.getNotionStages(true),
    notion.getNotionActions(),
    notion.getNotionReflections(),
  ]);

  const snapshot = {
    generatedAt: new Date().toISOString(),
    topics,
    references,
    stages,
    actions,
    reflections,
  };

  // Guard jaring-pengaman: hasil SEMUA-kosong hampir pasti berarti Notion
  // gagal (token/outage/rate-limit — fetchNotion fail-soft ke []), bukan
  // workspace yang benar-benar kosong. Menulisnya akan MENIMPA snapshot sehat
  // dengan kekosongan (terjadi 11 Jul 2026, sync otomatis 10:14 UTC) — batal
  // dan pertahankan snapshot lama. Workspace baru yang memang kosong bisa
  // memakai SYNC_ALLOW_EMPTY=1.
  if (
    topics.length + references.length + stages.length + actions.length + reflections.length ===
      0 &&
    !process.env.SYNC_ALLOW_EMPTY
  ) {
    console.error(
      "❌ Semua hasil kosong — snapshot TIDAK ditulis (snapshot lama dipertahankan). " +
        "Cek NOTION_TOKEN & Database ID di .env.local, dan pastikan database sudah " +
        "di-Connections ke integration. Paksa tulis: SYNC_ALLOW_EMPTY=1 npm run sync"
    );
    process.exit(1);
  }

  const outPath = resolve(process.cwd(), "data", "snapshot.json");
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(snapshot, null, 2), "utf8");

  console.log(`✅ Snapshot ditulis ke ${outPath}`);
  console.log(
    `   topics=${topics.length} references=${references.length} ` +
      `stages=${stages.length} actions=${actions.length} reflections=${reflections.length}`
  );
}

main().catch((err) => {
  console.error("❌ Gagal sync Notion:", err);
  process.exit(1);
});
