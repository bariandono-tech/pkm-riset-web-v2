import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

// Penerima webhook Notion (N4a) — sync instan pengganti ketergantungan penuh
// pada ISR 60 dtk. Alur (API Notion 2025-09-03):
//   1. Saat user mendaftarkan URL endpoint ini di pengaturan integrasi,
//      Notion mengirim POST berisi `verification_token` sekali — kami log
//      supaya bisa disalin dari log Vercel dan ditempel balik di UI Notion,
//      lalu disimpan sebagai env NOTION_WEBHOOK_SECRET.
//   2. Setiap event berikutnya ditandatangani `X-Notion-Signature`
//      (HMAC-SHA256 body dengan token itu). Bila env sudah diset, signature
//      salah ditolak 401; bila belum, mode lunak: terima + warning (endpoint
//      hanya menyegarkan cache — tak ada data yang bisa ditulis penyerang).
//   3. Event apa pun → revalidate halaman data. Kami sengaja TIDAK memetakan
//      event → path spesifik: payload Notion memakai id entitas, sedangkan
//      relasi antar halaman situs (hub, peta, today) membuat hampir semua
//      perubahan berdampak lintas rute. Revalidate per-page (BUKAN layout —
//      lihat catatan setActionStatus di app/actions.ts) cukup murah.

const SECRET = process.env.NOTION_WEBHOOK_SECRET;

// Halaman berdata Notion. Bentuk "[id]" me-revalidate semua param rute itu.
const DATA_PATHS: Array<[string, "page" | undefined]> = [
  ["/", undefined],
  ["/today", undefined],
  ["/tasks", undefined],
  ["/topic", undefined],
  ["/topic/[id]", "page"],
  ["/stage/[id]", "page"],
  ["/reference/[id]", "page"],
];

function signatureValid(body: string, header: string | null): boolean {
  if (!SECRET) return true; // mode lunak — lihat catatan di atas
  if (!header) return false;
  const expected = `sha256=${createHmac("sha256", SECRET).update(body).digest("hex")}`;
  const a = Buffer.from(expected);
  const b = Buffer.from(header);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const body = await request.text();

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  // Handshake pendaftaran Webhook Notion: membalas dengan challenge.
  if (payload.type === "webhook_endpoint_verification" && typeof payload.challenge === "string") {
    console.log(
      `Notion webhook verification diterima, membalas challenge: ${payload.challenge}`
    );
    return NextResponse.json({ challenge: payload.challenge });
  }

  // Fallback untuk antisipasi properti lama (jaga-jaga)
  if (typeof payload.challenge === "string") {
    return NextResponse.json({ challenge: payload.challenge });
  }

  if (!signatureValid(body, request.headers.get("x-notion-signature"))) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }
  if (!SECRET) {
    console.warn(
      "Notion webhook diterima TANPA verifikasi signature — set NOTION_WEBHOOK_SECRET."
    );
  }

  for (const [path, type] of DATA_PATHS) revalidatePath(path, type);

  return NextResponse.json({ revalidated: true, event: payload.type ?? "unknown" });
}
