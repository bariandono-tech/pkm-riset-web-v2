import type { Action, Reference, Reflection, Stage, Topic, Widget, WidgetType, ReadStatus, StageStatus, ActionStatus, ReferenceType } from "./types";

const TOKEN = process.env.NOTION_TOKEN;
const DB_AREAS = process.env.NOTION_DB_AREAS;
const DB_NOTES = process.env.NOTION_DB_NOTES;
const DB_PROJECTS = process.env.NOTION_DB_PROJECTS;
const DB_TASKS = process.env.NOTION_DB_TASKS;
const DB_WIDGETS = process.env.NOTION_DB_WIDGETS; // The Deck (W1) — opsional

const HEADERS = {
  'Authorization': `Bearer ${TOKEN}`,
  'Notion-Version': '2022-06-28',
  'Content-Type': 'application/json'
};

async function fetchNotion(endpoint: string, options: RequestInit = {}) {
  const res = await fetch(`https://api.notion.com/v1${endpoint}`, {
    ...options,
    headers: { ...HEADERS, ...options.headers },
    next: { revalidate: 60 } // Next.js native cache revalidation
  });
  if (!res.ok) {
    const errorText = await res.text();
    console.error(`Notion API error on ${endpoint}:`, errorText);
    return { results: [] }; // Fallback to empty if fails
  }
  return await res.json();
}

async function queryDatabase(dbId: string, filter?: any) {
  if (!dbId) return [];
  const body = filter ? JSON.stringify({ filter }) : JSON.stringify({});
  const data = await fetchNotion(`/databases/${dbId}/query`, { method: 'POST', body });
  return data.results || [];
}

// Helpers
function getRichText(prop: any): string {
  if (!prop || !prop.rich_text || !prop.rich_text.length) return "";
  return prop.rich_text.map((t: any) => t.plain_text).join("");
}
function getTitle(prop: any): string {
  if (!prop || !prop.title || !prop.title.length) return "";
  return prop.title.map((t: any) => t.plain_text).join("");
}
function getSelect(prop: any): string {
  if (!prop) return "";
  if (prop.type === 'status' && prop.status) return prop.status.name;
  if (prop.type === 'select' && prop.select) return prop.select.name;
  return "";
}
function getMultiSelect(prop: any): string[] {
  if (!prop || !prop.multi_select) return [];
  return prop.multi_select.map((s: any) => s.name);
}
function getNumber(prop: any, def = 0): number {
  if (!prop || typeof prop.number !== 'number') return def;
  return prop.number;
}
function getCheckbox(prop: any): boolean {
  if (!prop || typeof prop.checkbox !== 'boolean') return false;
  return prop.checkbox;
}
function getRelation(prop: any): string[] {
  if (!prop || !prop.relation) return [];
  return prop.relation.map((r: any) => r.id);
}
function getUrl(prop: any): string {
  if (!prop || !prop.url) return "";
  return prop.url;
}
// Cover halaman Notion (bukan properti): external atau file. Kosong → undefined.
// URL tipe "file" kedaluwarsa ±1 jam; aman karena ISR 60 dtk me-refresh.
// Cari properti Notion secara toleran: cocokkan meski ada spasi ekstra atau
// beda kapital pada nama (mis. user tak sengaja bikin "Visibility " berspasi).
function findProp(props: any, name: string): any {
  if (!props) return undefined;
  if (props[name]) return props[name];
  const target = name.trim().toLowerCase();
  for (const k of Object.keys(props)) {
    if (k.trim().toLowerCase() === target) return props[k];
  }
  return undefined;
}
function getCover(page: any): string | undefined {
  const c = page?.cover;
  if (!c) return undefined;
  if (c.type === "external") return c.external?.url ?? undefined;
  if (c.type === "file") return c.file?.url ?? undefined;
  return undefined;
}
// Untuk properti Date OPSIONAL. Kosong / properti belum dibuat → undefined
// (BUKAN hari ini), supaya UI tak menampilkan deadline palsu.
function getOptionalDate(prop: any): string | undefined {
  return prop?.date?.start ?? undefined;
}

// Blocks Parser
async function fetchAllChildBlocks(blockId: string) {
  let results: any[] = [];
  let hasMore = true;
  let cursor: string | undefined = undefined;

  while (hasMore) {
    const qs = cursor ? `?start_cursor=${cursor}` : '';
    const res = await fetchNotion(`/blocks/${blockId}/children${qs}`);
    if (res.results) results = results.concat(res.results);
    hasMore = res.has_more || false;
    cursor = res.next_cursor;
  }
  return results;
}

// Whitelist warna Notion → class CSS Forge (lihat app/globals.css). Lookup map,
// BUKAN interpolasi string — nilai tak dikenal tak pernah jadi atribut class.
const NOTION_COLORS: Record<string, string> = {
  red: "nt-red", orange: "nt-orange", yellow: "nt-yellow", green: "nt-green",
  blue: "nt-blue", purple: "nt-purple", pink: "nt-pink", brown: "nt-brown", gray: "nt-gray",
  red_background: "nt-bg-red", orange_background: "nt-bg-orange",
  yellow_background: "nt-bg-yellow", green_background: "nt-bg-green",
  blue_background: "nt-bg-blue", purple_background: "nt-bg-purple",
  pink_background: "nt-bg-pink", brown_background: "nt-bg-brown",
  gray_background: "nt-bg-gray",
};

function getRichTextFormat(richTextArray: any[]) {
  if (!richTextArray || !richTextArray.length) return "";
  return richTextArray.map((item: any) => {
    // Equation inline → $…$ ; delimiter tak ambigu karena semua $ prosa
    // di-escape \$ di bawah (termasuk $ di dalam ekspresi itu sendiri).
    if (item.type === "equation") {
      return "$" + String(item.equation?.expression ?? "").replace(/\$/g, "\\$") + "$";
    }
    const ann = item.annotations ?? {};
    // Escape $ prosa: mereservasi $…$ sebagai delimiter equation. CommonMark
    // meng-unescape \$ → $, jadi harga/rupiah tampil normal. Item ber-anotasi
    // code DILEWATI — isi codespan literal, escape justru bocor terlihat.
    let text: string = ann.code
      ? item.plain_text
      : String(item.plain_text ?? "").replace(/\$/g, "\\$");
    if (ann.bold) text = `**${text}**`;
    if (ann.code) text = `\`${text}\``;
    if (ann.italic) text = `*${text}*`;
    if (ann.strikethrough) text = `~~${text}~~`;
    // Wrapper HTML inline (underline/warna) hanya untuk item satu baris —
    // newline di dalam inline HTML merusak parsing blok markdown.
    const singleLine = !text.includes("\n");
    if (ann.underline && singleLine) text = `<u>${text}</u>`;
    const colorClass = NOTION_COLORS[ann.color as string];
    if (colorClass && singleLine) text = `<span class="${colorClass}">${text}</span>`;
    // Link — item.href juga meng-cover mention page/date.
    const href: string | undefined = item.href ?? item.text?.link?.url ?? undefined;
    if (href) {
      const safeHref = href.replace(/\(/g, "%28").replace(/\)/g, "%29");
      const safeText = text.replace(/\[/g, "\\[").replace(/\]/g, "\\]");
      return `[${safeText}](${safeHref})`;
    }
    return text;
  }).join("");
}

// Escape untuk atribut/isi HTML yang kami emisikan langsung dari blok media
// (marked meneruskan blok HTML mentah apa adanya).
function escHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string)
  );
}

/** Link card (bookmark/link_preview + fallback embed tak dikenal). URL tak
 *  valid → emisikan teksnya saja. Tanpa OG fetch di v1 (latensi + rate limit);
 *  favicon via layanan s2 Google. */
function linkCardHtml(url: string, caption: string): string {
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    return `${url}\n\n`;
  }
  return `<a class="md-linkcard" href="${escHtml(url)}" target="_blank" rel="noopener noreferrer"><img class="md-linkcard-icon" src="https://www.google.com/s2/favicons?domain=${escHtml(host)}&sz=64" alt="" loading="lazy" /><span class="md-linkcard-body"><span class="md-linkcard-title">${escHtml(caption || host)}</span><span class="md-linkcard-url">${escHtml(url)}</span></span></a>\n\n`;
}

/** Whitelist provider embed. URL di luar whitelist → null (JANGAN di-iframe;
 *  pemanggil turun ke link card). Boundary keamanan = whitelist ini sendiri. */
type EmbedInfo = { src: string; kind: "youtube" | "vimeo" | "figma"; id?: string };
function toEmbedUrl(url: string): EmbedInfo | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, "").toLowerCase();
  const yt = (id: string | null | undefined): EmbedInfo | null =>
    id && /^[\w-]{6,20}$/.test(id)
      ? { src: `https://www.youtube-nocookie.com/embed/${id}`, kind: "youtube", id }
      : null;
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname.startsWith("/shorts/") || u.pathname.startsWith("/embed/")) {
      return yt(u.pathname.split("/")[2]);
    }
    return yt(u.searchParams.get("v"));
  }
  if (host === "youtu.be") return yt(u.pathname.slice(1));
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = u.pathname.match(/^\/(?:video\/)?(\d+)/);
    return m ? { src: `https://player.vimeo.com/video/${m[1]}`, kind: "vimeo", id: m[1] } : null;
  }
  if (host === "figma.com" && /^\/(file|design|proto)\//.test(u.pathname)) {
    return {
      src: `https://www.figma.com/embed?embed_host=studios&url=${encodeURIComponent(url)}`,
      kind: "figma",
    };
  }
  return null; // Twitter/X & lainnya: sengaja tidak di-embed
}

const EMBED_ALLOW =
  "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";

/** HTML untuk embed whitelisted.
 *  - Figma: iframe langsung (interaktif, bukan video).
 *  - YouTube/Vimeo: FACADE — thumbnail statis + tombol putar; iframe asli baru
 *    dibuat saat diklik (pola lite-embed, dihidupkan CodeBlockEnhancer via
 *    [data-embed-facade]). Alasan: iframe video cross-origin BERKEDIP hitam saat
 *    scroll di Chrome Android (proses render terpisah, surface belum siap tiap
 *    frame) — kedip itu melekat pada iframe-nya, bukan pada paper-grain. Dengan
 *    facade, tak ada iframe saat scroll → nol kedip; aspect-ratio 16/9 pada
 *    thumbnail = nol layout shift. */
function embedHtml(embed: EmbedInfo, figcaption: string): string {
  if (embed.kind === "figma") {
    return `<figure class="md-embed md-embed-figma"><iframe src="${escHtml(embed.src)}" loading="lazy" allowfullscreen allow="${EMBED_ALLOW}" referrerpolicy="strict-origin-when-cross-origin" title="Embedded content"></iframe>${figcaption}</figure>\n\n`;
  }
  const liveSrc = escHtml(embed.src + (embed.src.includes("?") ? "&" : "?") + "autoplay=1");
  const thumb =
    embed.kind === "youtube" && embed.id
      ? `<img class="embed-facade-thumb" src="https://i.ytimg.com/vi/${escHtml(embed.id)}/hqdefault.jpg" alt="" loading="lazy" />`
      : "";
  const play =
    `<span class="embed-facade-play" aria-hidden="true"><svg viewBox="0 0 68 48" width="68" height="48">` +
    `<path d="M66.5 7.7c-.8-2.9-2.5-5.4-5.4-6.2C55.8.1 34 0 34 0S12.2.1 6.9 1.5C4 2.3 2.3 4.8 1.5 7.7.1 13.1 0 24 0 24s.1 10.9 1.5 16.3c.8 2.9 2.5 5.4 5.4 6.2C12.2 47.9 34 48 34 48s21.8-.1 27.1-1.5c2.9-.8 4.6-3.3 5.4-6.2C67.9 34.9 68 24 68 24s-.1-10.9-1.5-16.3z" fill="#cc2b2b"/>` +
    `<path d="M45 24 27 14v20z" fill="#fff"/></svg></span>`;
  return (
    `<figure class="md-embed md-embed-${embed.kind}">` +
    `<button type="button" class="embed-facade${thumb ? "" : " embed-facade-noimg"}" data-embed-facade data-embed-src="${liveSrc}" aria-label="Putar video (${embed.kind})">` +
    `${thumb}${play}</button>${figcaption}</figure>\n\n`
  );
}

// Opsi konversi blok, di-thread dari fetchPageMarkdown ke seluruh rekursi.
interface BlockOpts {
  // TOC fallback Layer 2: paragraf full-bold pendek dipromosikan jadi heading
  // — hanya aktif bila halaman tak punya heading asli sama sekali.
  promoteBoldHeadings?: boolean;
}

/** Layer 2 — kandidat promosi: seluruh segmen bold, pendek (<80 char), dan
 *  bukan kalimat ("." "!" "?" di akhir; ":" boleh — pola label). Deteksi di
 *  level anotasi Notion supaya judul bold multi-segmen (mengandung link/warna)
 *  tetap terjaring — di level markdown pola itu tak akan pernah match. */
function isPromotableBoldParagraph(rt: any[]): boolean {
  if (!rt?.length) return false;
  const plain = rt.map((t: any) => t.plain_text).join("").trim();
  return rt.every((t: any) => t.annotations?.bold)
    && plain.length > 0 && plain.length < 80
    && !/[.!?]$/.test(plain);
}

// Anak-anak sebuah blok → markdown, dipakai blok baru (to_do/toggle/callout).
async function childrenToMarkdown(block: any, depth = 0, opts: BlockOpts = {}): Promise<string> {
  if (!block.has_children) return "";
  const children = await fetchAllChildBlocks(block.id);
  let out = "";
  for (const child of children) out += await blockToMarkdown(child, depth, opts);
  return out;
}

async function blockToMarkdown(block: any, depth = 0, opts: BlockOpts = {}): Promise<string> {
  const type = block.type;
  const content = block[type];
  if (!content) return "";

  const text = getRichTextFormat(content.rich_text);

  switch (type) {
    case "paragraph": {
      if (opts.promoteBoldHeadings && isPromotableBoldParagraph(content.rich_text)) {
        // Emit ## saja — normalisasi depth di lib/markdown.ts menjadikannya
        // level teratas TOC.
        return `## ${content.rich_text.map((t: any) => t.plain_text).join("").trim()}\n\n`;
      }
      return `${text}\n\n`;
    }
    case "heading_1": return `# ${text}\n\n`;
    case "heading_2": return `## ${text}\n\n`;
    case "heading_3": return `### ${text}\n\n`;
    case "bulleted_list_item": {
      let bulletChildrenStr = "";
      if (block.has_children) {
        const children = await fetchAllChildBlocks(block.id);
        for (const child of children) {
          bulletChildrenStr += await blockToMarkdown(child, depth + 1, opts);
        }
      }
      return `${"  ".repeat(depth)}- ${text}\n${bulletChildrenStr}`;
    }
    case "numbered_list_item": {
      let numChildrenStr = "";
      if (block.has_children) {
        const children = await fetchAllChildBlocks(block.id);
        for (const child of children) {
          numChildrenStr += await blockToMarkdown(child, depth + 1, opts);
        }
      }
      return `${"  ".repeat(depth)}1. ${text}\n${numChildrenStr}`;
    }
    case "quote": return `> ${text}\n\n`;
    case "code": {
      // Isi code fence WAJIB plain: getRichTextFormat menyisipkan escape \$
      // dan marker markdown yang di dalam fence tampil literal (prasyarat C3).
      const codeText = (content.rich_text ?? []).map((t: any) => t.plain_text).join("");
      return `\`\`\`${content.language || ""}\n${codeText}\n\`\`\`\n\n`;
    }
    case "equation":
      // Blok equation → $$…$$ (dirender KaTeX server-side di lib/markdown.ts).
      return `$$\n${content.expression ?? ""}\n$$\n\n`;
    case "divider": return "---\n\n";
    case "to_do": {
      const todoChildren = await childrenToMarkdown(block, depth + 1, opts);
      return `${"  ".repeat(depth)}- [${content.checked ? "x" : " "}] ${text}\n${todoChildren}`;
    }
    case "toggle": {
      // Direktif :::toggle diubah jadi <details> oleh lib/markdown.ts.
      const inner = await childrenToMarkdown(block, 0, opts);
      return `:::toggle ${text}\n${inner.trim()}\n:::\n\n`;
    }
    case "callout": {
      // Direktif :::callout diubah jadi <aside class="md-callout"> oleh
      // lib/markdown.ts. Ikon non-emoji (file/eksternal) → default 💡.
      const icon = content.icon?.type === "emoji" ? content.icon.emoji : "💡";
      const inner = await childrenToMarkdown(block, 0, opts);
      const body = [text, inner.trim()].filter(Boolean).join("\n\n");
      return `:::callout ${icon}\n${body}\n:::\n\n`;
    }
    case "image": {
      // Emisi HTML langsung (bukan ![alt](url)): URL S3 Notion bisa memuat
      // karakter yang merusak sintaks markdown. URL kedaluwarsa ~1 jam —
      // aman karena ISR 60 dtk merender ulang dengan URL segar.
      const url: string = content[content.type]?.url ?? "";
      if (!url) return "";
      const caption = (content.caption ?? [])
        .map((t: any) => t.plain_text)
        .join("");
      const figcaption = caption ? `<figcaption>${escHtml(caption)}</figcaption>` : "";
      return `<figure class="md-figure"><img src="${escHtml(url)}" alt="${escHtml(caption || "Image from Notion")}" loading="lazy" />${figcaption}</figure>\n\n`;
    }
    case "table": {
      // Baris tabel adalah blok anak bertipe table_row → tabel GFM.
      const rows = (await fetchAllChildBlocks(block.id)).filter(
        (r: any) => r.type === "table_row"
      );
      const width: number = content.table_width ?? rows[0]?.table_row?.cells?.length ?? 0;
      if (rows.length === 0 || width === 0) return "";
      const cellText = (cell: any[]) =>
        getRichTextFormat(cell).replace(/\|/g, "\\|").replace(/\n+/g, " ").trim();
      let header: string[];
      let dataRows = rows;
      if (content.has_column_header) {
        header = rows[0].table_row.cells.map(cellText);
        dataRows = rows.slice(1);
      } else {
        header = Array(width).fill(" ");
      }
      const lines = [
        `| ${header.join(" | ")} |`,
        `| ${Array(width).fill("---").join(" | ")} |`,
        ...dataRows.map((r: any) => `| ${r.table_row.cells.map(cellText).join(" | ")} |`),
      ];
      return lines.join("\n") + "\n\n";
    }
    case "bookmark":
    case "link_preview": {
      const url: string = content.url ?? "";
      if (!url) return "";
      const caption = (content.caption ?? []).map((t: any) => t.plain_text).join("");
      return linkCardHtml(url, caption);
    }
    case "embed": {
      const url: string = content.url ?? "";
      if (!url) return "";
      const caption = (content.caption ?? []).map((t: any) => t.plain_text).join("");
      const figcaption = caption ? `<figcaption>${escHtml(caption)}</figcaption>` : "";
      const embed = toEmbedUrl(url);
      // Di luar whitelist → link card, TIDAK PERNAH di-iframe.
      if (!embed) return linkCardHtml(url, caption);
      return embedHtml(embed, figcaption);
    }
    case "video": {
      // URL S3 Notion (tipe file) kedaluwarsa ±1 jam — trade-off sama dengan
      // image, aman karena ISR 60 dtk merender ulang dengan URL segar.
      const url: string = content.type === "file" ? (content.file?.url ?? "") : (content.external?.url ?? "");
      if (!url) return "";
      const caption = (content.caption ?? []).map((t: any) => t.plain_text).join("");
      const figcaption = caption ? `<figcaption>${escHtml(caption)}</figcaption>` : "";
      // Blok "video" Notion kadang menyimpan URL provider (YouTube/Vimeo)
      // yang di-paste user — itu perlu iframe, bukan <video> (browser tak
      // bisa memutar halaman youtube.com lewat tag <video>). File asli
      // (Notion-hosted atau .mp4 eksternal langsung) → <video> biasa.
      const embed = content.type === "external" ? toEmbedUrl(url) : null;
      if (embed) return embedHtml(embed, figcaption);
      return `<figure class="md-media"><video class="md-video" controls preload="metadata" src="${escHtml(url)}"></video>${figcaption}</figure>\n\n`;
    }
    case "file":
    case "pdf": {
      // URL S3 Notion kedaluwarsa ±1 jam; aman karena ISR 60 dtk (idem image).
      const url: string = content[content.type]?.url ?? "";
      if (!url) return "";
      const name = escHtml(content.name || (type === "pdf" ? "PDF document" : "Attachment"));
      return `<a class="md-filecard" href="${escHtml(url)}" target="_blank" rel="noopener"><span class="md-filecard-kind">${type === "pdf" ? "PDF" : "FILE"}</span><span class="md-filecard-name">${name}</span><span class="md-filecard-hint">open ↗</span></a>\n\n`;
    }
    case "audio": {
      // URL S3 Notion kedaluwarsa ±1 jam; aman karena ISR 60 dtk (idem image).
      const url: string = content[content.type]?.url ?? "";
      if (!url) return "";
      return `<figure class="md-media"><audio class="md-audio" controls preload="none" src="${escHtml(url)}"></audio></figure>\n\n`;
    }
    case "synced_block": {
      // Render transparan: duplikat mengikuti blok sumbernya. Sumber yang tak
      // di-share ke integrasi → fetch menelan error → kosong (fail-soft).
      const sourceId = content.synced_from?.block_id; // null → INI blok original
      if (depth > 4) return ""; // guard rekursi synced-di-dalam-synced
      const children = await fetchAllChildBlocks(sourceId ?? block.id);
      let out = "";
      for (const c of children) out += await blockToMarkdown(c, depth, opts);
      return out;
    }
    case "column_list": {
      // Layout kolom → directive :::columns … :::endcolumns (lib/markdown.ts).
      const cols = (await fetchAllChildBlocks(block.id)).filter((c: any) => c.type === "column");
      if (cols.length === 0) return "";
      let out = ":::columns\n";
      for (const col of cols) {
        const ratio = col.column?.width_ratio; // versi API 2022-06-28 kemungkinan tak ada
        out += `::col${ratio ? " " + ratio : ""}\n${(await childrenToMarkdown(col, 0, opts)).trim()}\n`;
      }
      return out + ":::endcolumns\n\n";
    }
    case "child_page":
    case "child_database":
      // Placeholder tanpa link — URL Notion 404 untuk pengunjung situs.
      return `<div class="md-childpage"><span class="md-childpage-icon">${type === "child_page" ? "📄" : "🗃️"}</span><span>${escHtml(content.title ?? "Untitled")}</span></div>\n\n`;
    case "table_of_contents":
      return ""; // situs punya TOC sidebar sendiri — sengaja di-skip
    default:
      if (process.env.NODE_ENV !== "production") {
        console.warn(`[notion] unhandled block type: ${type}`);
      }
      return "";
  }
}

export async function fetchPageMarkdown(pageId: string) {
  const blocks = await fetchAllChildBlocks(pageId);
  // TOC fallback Layer 2: promosi bold hanya bila TAK ADA heading asli di
  // seluruh halaman (Layer 1 selalu menang bila ada).
  const hasRealHeadings = blocks.some(
    (b: any) => b.type === "heading_1" || b.type === "heading_2" || b.type === "heading_3"
  );
  let markdown = "";
  for (const block of blocks) {
    markdown += await blockToMarkdown(block, 0, { promoteBoldHeadings: !hasRealHeadings });
  }
  return markdown.trim();
}

// ============================================================================
// EXPORT MAPPERS
// ============================================================================

export async function getNotionTopics(): Promise<Topic[]> {
  const results = await queryDatabase(DB_AREAS || "");
  return results.map((page: any) => ({
    id: page.id,
    name: getTitle(page.properties.Name),
    type: (getSelect(page.properties.Type) || "Area") as "Area" | "Resource",
    description: getRichText(page.properties.Description) || getRichText(page.properties.Excerpt)
  }));
}

// `withContent` menentukan apakah isi halaman (markdown) ikut ditarik.
// Default MATI: tampilan daftar (Perpustakaan, Peta Relasi, hub Area) hanya
// butuh metadata, jadi menghindari N+1 fetch blok Notion per item. Konten
// diambil belakangan hanya untuk 1 item yang benar-benar dibaca (lihat
// getReference/getStage di lib/data.ts). Script sync memanggil dengan `true`
// supaya snapshot jaring-pengaman tetap menyimpan konten lengkap.
// Model visibilitas OPT-OUT (bukan opt-in tag lagi): sebuah note tampil bila
// (StudiOS ✅ ATAU URL terisi) — jadi hasil Web Clipper langsung masuk tanpa
// isi properti — DAN bukan Journal (itu jatah Reflection/Marginalia) DAN
// checkbox `Hidden` tidak dicentang. `Hidden` dicek di sisi JS (bukan query)
// supaya fail-soft bila propertinya belum dibuat di database; dicentang oleh
// tombol "Hide from site" di halaman referensi — re-enable = hapus centangnya
// di Notion. Catatan pribadi (tanpa URL, tanpa StudiOS) tetap tersembunyi.
export async function getNotionReferences(withContent = false): Promise<Reference[]> {
  const results = await queryDatabase(DB_NOTES || "", {
    and: [
      { property: 'Tags', multi_select: { does_not_contain: 'Journal' } },
      { or: [
          { property: 'StudiOS', checkbox: { equals: true } },
          { property: 'URL', url: { is_not_empty: true } }
      ]}
    ]
  });

  const visible = results.filter(
    (page: any) => !getCheckbox(findProp(page.properties, "Hidden"))
  );

  return Promise.all(visible.map(async (page: any) => {
    // Derive ReferenceType from Tags
    const tags = getMultiSelect(page.properties.Tags);
    let type: ReferenceType = "Web Clip";
    if (tags.includes("Journal")) type = "Journal";
    if (tags.includes("Book")) type = "Book";

    // Read Status map (if missing, use Unread)
    let rawStatus = getSelect(page.properties['Read Status']).toLowerCase();
    let readStatus: ReadStatus = "Unread";
    if (rawStatus === "completed" || rawStatus === "done") readStatus = "Completed";
    else if (rawStatus === "in progress" || rawStatus === "doing") readStatus = "In Progress";
    else if (rawStatus === "not started") readStatus = "Unread";

    return {
      id: page.id,
      title: getTitle(page.properties.Name),
      tagline: getRichText(page.properties.Excerpt),
      description: getRichText(page.properties.Description) || getRichText(page.properties.Excerpt),
      type,
      author: getRichText(page.properties.Author) || "Unknown",
      // Tahun terbit dari properti `Year` (number) di Notes [PARA]; findProp →
      // fail-soft bila propertinya belum dibuat. Fallback: tahun addedDate —
      // untuk web clip biasanya akurat, untuk buku lama isi Year di Notion.
      year:
        getNumber(findProp(page.properties, "Year")) ||
        new Date(page.created_time).getFullYear(),
      url: getUrl(page.properties.URL),
      readStatus,
      readProgress: getNumber(page.properties['Read Progress']),
      topicIds: getRelation(page.properties['Area/Resource']),
      addedDate: page.created_time,
      content: withContent ? await fetchPageMarkdown(page.id) : "",
      // The Shelf (S1) — cover halaman + visibility. Keduanya opsional.
      coverUrl: getCover(page),
      visibility: getMultiSelect(findProp(page.properties, "Visibility")),
    };
  }));
}

/**
 * URL gambar pertama di isi sebuah halaman Notion — sumber cover #2 The Shelf,
 * hanya untuk note tanpa page.cover. SATU request dangkal (children level-1,
 * tanpa rekursi); gagal/kosong → undefined (komponen pakai fallback kain).
 * URL tipe "file" kedaluwarsa ±1 jam; aman karena dipanggil saat revalidate.
 */
export async function fetchFirstImageUrl(pageId: string): Promise<string | undefined> {
  try {
    const res = await fetchNotion(`/blocks/${pageId}/children?page_size=30`);
    const blocks: any[] = res.results ?? [];
    for (const b of blocks) {
      if (b.type === "image") {
        const img = b.image;
        const url = img?.type === "external" ? img.external?.url : img?.file?.url;
        if (url) return url;
      }
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export async function getNotionStages(withContent = false): Promise<Stage[]> {
  const results = await queryDatabase(DB_PROJECTS || "", {
    property: 'StudiOS', checkbox: { equals: true }
  });
  
  return Promise.all(results.map(async (page: any) => {
    let rawStatus = getSelect(page.properties.Status);
    let status: StageStatus = "Planned";
    if (rawStatus === "Ongoing" || rawStatus === "In Progress" || rawStatus === "Doing") status = "Ongoing";
    if (rawStatus === "Done" || rawStatus === "Completed") status = "Done";

    return {
      id: page.id,
      title: getTitle(page.properties.Name),
      subtitle: getRichText(page.properties.Excerpt) || "",
      status,
      description: getRichText(page.properties.Description) || "",
      // Relasi "Area" di Projects [PARA]; aman bila propertinya belum ada ([]).
      topicIds: getRelation(page.properties.Area),
      posX: getNumber(page.properties['Pos X']),
      posY: getNumber(page.properties['Pos Y']),
      labelBelow: false,
      dependencyIds: getRelation(page.properties.Dependencies),
      recommendedIds: getRelation(page.properties.Recommended),
      sortOrder: getNumber(page.properties['Order Index']),
      updatedDate: page.last_edited_time,
      content: withContent ? await fetchPageMarkdown(page.id) : "",
      // P2 — opsional; undefined bila properti belum dibuat user (tak crash).
      deadline: getOptionalDate(page.properties.Deadline),
      startDate: getOptionalDate(page.properties['Start Date']),
      endDate: getOptionalDate(page.properties['End Date']),
      priority: (["P1", "P2", "P3"].includes(getSelect(page.properties.Priority))
        ? getSelect(page.properties.Priority)
        : undefined) as Stage["priority"],
      outcome: getRichText(page.properties.Outcome) || undefined,
    };
  }));
}

export async function getNotionActions(): Promise<Action[]> {
  const results = await queryDatabase(DB_TASKS || "");
  return results.map((page: any) => {
    const targetIds = getRelation(page.properties.Project);
    
    let rawStatus = getSelect(page.properties.Status);
    let status: ActionStatus = "To Do";
    if (rawStatus === "Doing" || rawStatus === "In Progress") status = "Doing";
    if (rawStatus === "Done" || rawStatus === "Completed") status = "Done";

    return {
      id: page.id,
      title: getTitle(page.properties.Name),
      status,
      targetType: "stage",
      targetId: targetIds[0] || "",
      // Optional: tasks without a Due must be undefined (not "today"), otherwise
      // every undated task floods the Deadline Radar and Today cockpit.
      due: getOptionalDate(page.properties.Due)
    };
  });
}

// ============================================================================
// WRITE-BACK — mutasi ke Notion (dipakai Server Action app/actions.ts)
//
// Read memakai fetchNotion() yang MENELAN error + cache 60 dtk — tidak cocok
// untuk tulis. Write pakai PATCH langsung, no-store, dan MELEMPAR bila gagal
// supaya pemanggil (Server Action) bisa menangani dan melapor ke UI.
// ============================================================================

// Satu-satunya jalur eksekusi tulis: no-store + RETRY otomatis untuk error
// transien (429 rate-limit — nyata sejak webhook N4 memicu burst refetch —
// serta 5xx/gangguan jaringan). Menghormati Retry-After bila ada; error
// permanen (400/401/403/404) langsung dilempar tanpa retry supaya validasi
// yang memang salah tidak diulang-ulang.
async function notionWrite(
  path: string,
  method: "POST" | "PATCH",
  body: unknown
): Promise<void> {
  if (!TOKEN) throw new Error("NOTION_TOKEN belum diset di .env.local");
  const MAX_TRIES = 3;
  let lastError = "";
  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    let res: Response;
    try {
      res = await fetch(`https://api.notion.com/v1${path}`, {
        method,
        headers: HEADERS,
        body: JSON.stringify(body),
        cache: "no-store",
      });
    } catch (err) {
      // Gangguan jaringan — coba lagi.
      lastError = `network: ${err}`;
      await new Promise((r) => setTimeout(r, 500 * attempt));
      continue;
    }
    if (res.ok) return;
    const errorText = await res.text();
    lastError = `(${res.status}): ${errorText}`;
    const transient = res.status === 429 || res.status >= 500;
    if (!transient || attempt === MAX_TRIES) break;
    const retryAfter = Number(res.headers.get("retry-after"));
    const waitMs = Number.isFinite(retryAfter) && retryAfter > 0
      ? Math.min(retryAfter * 1000, 4000)
      : 500 * attempt;
    await new Promise((r) => setTimeout(r, waitMs));
  }
  throw new Error(`Notion ${method} ${path} gagal ${lastError}`);
}

// PATCH properti `Status` (bertipe `status`) sebuah halaman. Nilai harus
// PERSIS salah satu opsi yang ada di database — pemanggil bertanggung jawab
// hanya meneruskan status yang sah agar tak tercipta opsi liar di Notion.
async function patchPageStatus(pageId: string, statusName: string): Promise<void> {
  await notionWrite(`/pages/${pageId}`, "PATCH", {
    properties: { Status: { status: { name: statusName } } },
  });
}

/**
 * Set status sebuah Task di Notion.
 * `status` ("To Do" | "Doing" | "Done") cocok 1:1 dengan opsi property Status
 * di database Tasks [PARA].
 */
export async function updateNotionActionStatus(
  pageId: string,
  status: ActionStatus
): Promise<void> {
  await patchPageStatus(pageId, status);
}

/**
 * Set status sebuah Project/Stage di Notion.
 * `status` ("Planned" | "Ongoing" | "Done") ada di antara opsi Projects.Status
 * (["Planned","Doing","Ongoing","Done"]) — ketiganya valid untuk ditulis.
 */
export async function updateNotionStageStatus(
  pageId: string,
  status: StageStatus
): Promise<void> {
  await patchPageStatus(pageId, status);
}

/**
 * Set angka properti "Read Progress" (0–100) sebuah Note (Reference).
 * Dipakai write-back otomatis milestone baca (25/50/75); validasi nilai
 * dilakukan pemanggil (app/actions.ts).
 */
export async function updateNotionReferenceProgress(
  pageId: string,
  progress: number
): Promise<void> {
  // Saat milestone pertama dikirim, sekaligus ubah Read Status → "In Progress"
  // supaya status di Notion sinkron (tidak tertinggal di "Not started").
  await notionWrite(`/pages/${pageId}`, "PATCH", {
    properties: {
      "Read Progress": { number: progress },
      "Read Status": { status: { name: "In Progress" } },
    },
  });
}

/**
 * Quick capture: buat halaman baru berjudul `title` di database Notes atau
 * Tasks [PARA]. Hanya judul (+ StudiOS ✅ untuk note agar masuk cakupan
 * StudiOS di Notion); properti lain dibiarkan default database — status Task
 * memakai opsi default DB, bukan nilai karangan. Task bisa membawa hasil
 * parsing palette (V2-3): Due (date) dan/atau Project (relation) — nilai
 * sudah divalidasi pemanggil (app/actions.ts).
 */
export async function createNotionQuickPage(
  target: "note" | "task",
  title: string,
  opts: { due?: string; projectId?: string } = {}
): Promise<void> {
  if (!TOKEN) throw new Error("NOTION_TOKEN belum diset di .env.local");
  const dbId = target === "note" ? DB_NOTES : DB_TASKS;
  if (!dbId) {
    throw new Error(`Database ${target === "note" ? "NOTION_DB_NOTES" : "NOTION_DB_TASKS"} belum diset di .env.local`);
  }
  const properties: Record<string, unknown> = {
    Name: { title: [{ text: { content: title } }] },
  };
  if (target === "note") properties["StudiOS"] = { checkbox: true };
  if (target === "task" && opts.due) properties["Due"] = { date: { start: opts.due } };
  if (target === "task" && opts.projectId) {
    properties["Project"] = { relation: [{ id: opts.projectId }] };
  }
  await notionWrite("/pages", "POST", { parent: { database_id: dbId }, properties });
}

/**
 * Tulis komentar ke sebuah halaman Notion (stage/reference) via Comments API.
 * Butuh capability "Insert comments" di pengaturan integrasi — tanpa itu
 * Notion membalas 403 (dilempar sebagai error agar pemanggil bisa melapor).
 */
export async function addNotionPageComment(pageId: string, text: string): Promise<void> {
  await notionWrite("/comments", "POST", {
    parent: { page_id: pageId },
    rich_text: [{ text: { content: text } }],
  });
}

/**
 * Sembunyikan sebuah Note (Reference) dari situs: centang checkbox `Hidden`
 * di Notes [PARA] (write-back tombol "Hide from site" di /reference/[id]).
 * Re-enable dilakukan manual dari Notion dengan menghapus centangnya.
 * Butuh properti `Hidden` (Checkbox) di database — tanpa itu Notion membalas
 * 400 (dilempar sebagai error agar Server Action bisa melapor ke UI).
 */
export async function updateNotionReferenceHidden(pageId: string): Promise<void> {
  await notionWrite(`/pages/${pageId}`, "PATCH", {
    properties: { Hidden: { checkbox: true } },
  });
}

/**
 * Tandai sebuah Note (Reference) selesai dibaca: Read Status = "Completed"
 * (opsi yang ada di Notes [PARA]) + Read Progress = 100.
 */
export async function updateNotionReferenceRead(pageId: string): Promise<void> {
  await notionWrite(`/pages/${pageId}`, "PATCH", {
    properties: {
      "Read Status": { status: { name: "Completed" } },
      "Read Progress": { number: 100 },
    },
  });
}

/**
 * Baca-balik komentar sebuah halaman Notion (V2-2) → bentuk Reflection,
 * supaya catatan yang dikirim Marginalia (N1) tampil kembali setelah reload.
 * Pakai fetchNotion: cache 60 dtk + menelan error (butuh capability
 * "Read comments"; tanpa itu hasil kosong, bukan crash).
 */
export async function getNotionPageComments(pageId: string): Promise<Reflection[]> {
  const data = await fetchNotion(`/comments?block_id=${pageId}&page_size=100`);
  return (data.results || []).map((c: any) => ({
    id: c.id,
    author: "Bariandono",
    initials: "BR",
    badge: "notion",
    targetType: "stage",
    targetId: pageId,
    content: (c.rich_text || []).map((t: any) => t.plain_text).join(""),
    createdAt: c.created_time,
    starred: false,
  }));
}

export async function getNotionReflections(): Promise<Reflection[]> {
  const results = await queryDatabase(DB_NOTES || "", {
    property: 'Tags', multi_select: { contains: 'Journal' }
  });
  return results.map((page: any) => ({
    id: page.id,
    author: "Bariandono",
    initials: "BR",
    targetType: "stage",
    targetId: getRelation(page.properties.Project)[0] || "",
    content: getRichText(page.properties.Excerpt) || getTitle(page.properties.Name),
    createdAt: page.created_time,
    starred: false
  }));
}

// ============================================================
// The Deck — widget Notion-driven (W1). DB `Widgets [NaNOS]`, opsional.
// ============================================================

/** URL gambar dari page.icon Notion (file/external); emoji → undefined. */
function getPageIconUrl(page: any): string | undefined {
  const ic = page?.icon;
  if (!ic) return undefined;
  if (ic.type === "external") return ic.external?.url ?? undefined;
  if (ic.type === "file") return ic.file?.url ?? undefined;
  return undefined; // emoji bukan gambar
}

/** Parser Config: "key=value" per baris; kunci tak dikenal diabaikan (di W2). */
function parseWidgetConfig(text: string): Record<string, string> {
  const cfg: Record<string, string> = {};
  for (const line of (text ?? "").split("\n")) {
    const i = line.indexOf("=");
    if (i === -1) continue;
    const key = line.slice(0, i).trim();
    if (key) cfg[key] = line.slice(i + 1).trim();
  }
  return cfg;
}

/** Blok ```html pertama dari body markdown halaman → HTML mentah widget Background. */
function extractFirstHtmlBlock(md: string): string | undefined {
  const m = md.match(/```html\n([\s\S]*?)```/);
  return m ? m[1] : undefined;
}

const WIDGET_TYPES: WidgetType[] = ["Background", "Clock", "Profile", "Callout", "Calendar", "Activity", "Weather", "Chart"];

/**
 * Widget dari `Widgets [NaNOS]`. Tanpa env DB_WIDGETS → []. Query TANPA filter
 * StudiOS (DB ini milik situs, bukan PARA). Untuk Background yang enabled,
 * tarik body halaman & ekstrak blok ```html; sisanya tanpa fetch tambahan.
 */
export async function getNotionWidgets(): Promise<Widget[]> {
  if (!DB_WIDGETS) return [];
  const results = await queryDatabase(DB_WIDGETS);
  return Promise.all(results.map(async (page: any) => {
    // Cari properti secara toleran (spasi/kapital) + terima nama alternatif
    // yang lumrah (mis. "Enable" untuk "Enabled").
    const prop = (...names: string[]) => {
      for (const n of names) {
        const p = findProp(page.properties, n);
        if (p) return p;
      }
      return undefined;
    };

    const rawType = getSelect(prop("Type"));
    const type: WidgetType = (WIDGET_TYPES as string[]).includes(rawType)
      ? (rawType as WidgetType)
      : "Callout";
    const enabled = getCheckbox(prop("Enabled", "Enable"));

    let html: string | undefined;
    if (type === "Background" && enabled) {
      try {
        html = extractFirstHtmlBlock(await fetchPageMarkdown(page.id));
      } catch {
        html = undefined; // gagal tarik body → Background tanpa isi (fail-soft)
      }
    }

    return {
      id: page.id,
      name: getTitle(prop("Name")),
      type,
      enabled,
      order: getNumber(prop("Order")),
      content: getRichText(prop("Content")),
      url: getUrl(prop("URL", "Url", "Link")) || undefined,
      config: parseWidgetConfig(getRichText(prop("Config"))),
      html,
      iconUrl: getCover(page) ?? getPageIconUrl(page),
    };
  }));
}
