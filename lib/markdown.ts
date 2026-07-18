import { Marked } from "marked";
import type { Tokens, TokenizerAndRendererExtension } from "marked";
// Set bahasa "common" saja (xml/html, js, ts, css, json, md, python, bash, dll.)
// — modul ini hanya dipakai di server component, tak pernah terkirim ke browser.
import hljs from "highlight.js/lib/common";
// KaTeX dirender di server (Reader V2/C3) — nol JS klien, tanpa layout shift.
// CSS-nya diimpor global di app/layout.tsx (katex/dist/katex.min.css).
import katex from "katex";

export interface HeadingItem {
  id: string;
  text: string;        // plain text murni (tanpa marker ** — bug lama diperbaiki)
  level: 1 | 2 | 3;    // depth ternormalisasi, 1 = teratas
  auto?: boolean;      // true untuk segmen sintetis Layer 3 (auto-segmentasi)
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string)
  );
}

/**
 * Direktif blok yang diemisikan lib/notion.ts untuk blok Notion yang tak punya
 * padanan markdown murni:
 *   :::callout <emoji>\n<markdown>\n:::  →  <aside class="md-callout">…</aside>
 *   :::toggle <summary>\n<markdown>\n:::  →  <details class="md-toggle">…</details>
 * Isi direktif dilex ulang sebagai blok markdown penuh, jadi format inline,
 * list, bahkan tabel di dalamnya tetap dirender. (Batasan v1: direktif
 * bersarang di dalam direktif tidak didukung — regex berhenti di ::: pertama.)
 */
const notionDirective: TokenizerAndRendererExtension = {
  name: "notionDirective",
  level: "block",
  start(src: string) {
    const i = src.indexOf(":::");
    return i < 0 ? undefined : i;
  },
  tokenizer(src: string) {
    const match = /^:::(callout|toggle)[ \t]*([^\n]*)\n([\s\S]*?)\n?:::[ \t]*(?:\n+|$)/.exec(src);
    if (!match) return undefined;
    const token = {
      type: "notionDirective",
      raw: match[0],
      kind: match[1] as "callout" | "toggle",
      header: match[2],
      headerTokens: [],
      tokens: [],
    };
    this.lexer.blockTokens(match[3], token.tokens);
    this.lexer.inline(token.header, token.headerTokens);
    return token;
  },
  renderer(token) {
    const body = this.parser.parse(token.tokens ?? []);
    if (token.kind === "toggle") {
      const summary = this.parser.parseInline(token.headerTokens ?? []);
      return `<details class="md-toggle"><summary>${summary}</summary><div class="md-toggle-body">${body}</div></details>\n`;
    }
    return `<aside class="md-callout"><span class="md-callout-icon" aria-hidden="true">${escapeHtml(token.header)}</span><div class="md-callout-body">${body}</div></aside>\n`;
  },
};

/**
 * Layout kolom Notion (column_list/column) → :::columns … :::endcolumns.
 * Terminator unik supaya callout/toggle DI DALAM kolom tidak menutup blok
 * lebih awal (regex notionDirective berhenti di ::: pertama). Tiap kolom
 * dilex ulang sebagai blok markdown penuh.
 */
const notionColumns: TokenizerAndRendererExtension = {
  name: "notionColumns",
  level: "block",
  start(src: string) {
    const i = src.indexOf(":::columns");
    return i < 0 ? undefined : i;
  },
  tokenizer(src: string) {
    const match = /^:::columns\n([\s\S]*?)\n:::endcolumns[ \t]*(?:\n+|$)/.exec(src);
    if (!match) return undefined;
    const token = {
      type: "notionColumns",
      raw: match[0],
      columns: [] as { ratio?: number; tokens: Tokens.Generic[] }[],
    };
    // Body dipecah per marker ::col<ratio-opsional>; parts[0] = sisa sebelum
    // ::col pertama (normalnya kosong), lalu berpasangan [ratio, isi kolom].
    const parts = match[1].split(/^::col([^\n]*)$/m);
    for (let i = 1; i < parts.length; i += 2) {
      const parsed = parseFloat(parts[i].trim());
      // Sanitasi ratio (dipakai di inline style) — wajib angka finite positif.
      const ratio = Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
      const col = { ratio, tokens: [] as Tokens.Generic[] };
      this.lexer.blockTokens((parts[i + 1] ?? "").replace(/^\n/, ""), col.tokens);
      token.columns.push(col);
    }
    return token.columns.length > 0 ? token : undefined;
  },
  renderer(token) {
    const cols = (token.columns as { ratio?: number; tokens: Tokens.Generic[] }[])
      .map((col) => {
        const style = col.ratio !== undefined ? ` style="--col:${col.ratio}"` : "";
        return `<div class="md-column"${style}>${this.parser.parse(col.tokens)}</div>`;
      })
      .join("");
    return `<div class="md-columns">${cols}</div>\n`;
  },
};

/* ============ Equation (KaTeX, server-side) ============ */

const KATEX_OPTS = { throwOnError: false, output: "htmlAndMathml" as const };

/** Blok equation Notion: $$\n<expr>\n$$ (diemisikan lib/notion.ts). */
const blockKatex: TokenizerAndRendererExtension = {
  name: "blockKatex",
  level: "block",
  start(src: string) {
    const i = src.indexOf("$$");
    return i < 0 ? undefined : i;
  },
  tokenizer(src: string) {
    const match = /^\$\$\n([\s\S]+?)\n\$\$(?:\n+|$)/.exec(src);
    if (!match) return undefined;
    return { type: "blockKatex", raw: match[0], expr: match[1] };
  },
  renderer(token) {
    return `<div class="md-equation">${katex.renderToString(token.expr, {
      ...KATEX_OPTS,
      displayMode: true,
    })}</div>\n`;
  },
};

/** Equation inline: $…$ — delimiter aman karena semua $ prosa di-escape \$
 *  oleh lib/notion.ts (CommonMark meng-unescape kembali jadi $ biasa). */
const inlineKatex: TokenizerAndRendererExtension = {
  name: "inlineKatex",
  level: "inline",
  start(src: string) {
    const i = src.indexOf("$");
    return i < 0 ? undefined : i;
  },
  tokenizer(src: string) {
    // \$ di dalam ekspresi diperbolehkan (di-unescape di bawah).
    const match = /^\$((?:\\\$|[^$\n])+?)\$/.exec(src);
    if (!match) return undefined;
    const expr = match[1].replace(/\\\$/g, "$");
    // Guard murah terhadap false positive: isi tanpa huruf/perintah TeX
    // (mis. "$5 dan 10$") kemungkinan besar bukan equation — biarkan lewat.
    if (!/[A-Za-z\\]/.test(expr)) return undefined;
    return { type: "inlineKatex", raw: match[0], expr };
  },
  renderer(token) {
    return katex.renderToString(token.expr, { ...KATEX_OPTS, displayMode: false });
  },
};

/* ============ Code block: highlight + live preview HTML ============ */

/** Nama bahasa Notion yang tidak dikenal hljs apa adanya. */
const LANG_ALIASES: Record<string, string> = {
  "plain text": "plaintext",
  "c++": "cpp",
  "c#": "csharp",
  "f#": "fsharp",
  shell: "bash",
  "objective-c": "objectivec",
};

/** Highlight kode via hljs; bahasa tak dikenal → teks di-escape apa adanya.
 *  hljs.highlight sudah meng-escape HTML di dalam hasilnya. */
function highlightCode(code: string, lang: string): string {
  const norm = LANG_ALIASES[lang] ?? lang;
  if (norm && hljs.getLanguage(norm)) {
    try {
      return hljs.highlight(code, { language: norm }).value;
    } catch {
      /* jatuh ke escape polos */
    }
  }
  return escapeHtml(code);
}

/** Blok kode berbahasa `html` → widget tab Preview/Code. Preview dirender di
 *  iframe sandbox+srcdoc: dokumen terisolasi, CSS/JS situs & konten tak saling
 *  bocor, jadi HTML tampil persis seperti aslinya. Interaksi (tab, copy,
 *  full page) dihidupkan CodeBlockEnhancer di klien.
 *
 *  TINGGI TETAP (bukan auto-resize): iframe preview memakai tinggi responsif
 *  dari CSS (clamp 200–480px), konten lebih tinggi scroll di dalam iframe.
 *  Alasan: auto-resize (ResizeObserver → postMessage → style.height) menyebabkan
 *  reflow seluruh halaman SETIAP kali tinggi iframe berubah — pada halaman dengan
 *  banyak HTML embed, ini menghasilkan jitter scroll yang parah. Tinggi tetap =
 *  nol layout shift = nol jitter. Pola sama seperti Mermaid pane dan industri
 *  (CodePen, JSFiddle, StackBlitz). Mode full page (⛶) tetap tersedia untuk
 *  melihat konten penuh tanpa scroll.
 *
 *  Bahasa `mermaid` → figure tab Diagram/Code; SVG dirender MermaidRenderer
 *  di klien (lazy import — chunk hanya termuat di halaman berdiagram). */
function renderCodeBlock(code: string, lang: string): string {
  const label = escapeHtml((lang || "code").toUpperCase());
  if (lang === "mermaid") {
    // Pakai data-embed-tab/data-code-copy existing → CodeBlockEnhancer memberi
    // tab & copy gratis (copy membaca textContent pre.code-block = source asli).
    return (
      `<figure class="code-figure md-mermaid" data-mermaid>` +
      `<figcaption class="code-head"><span class="code-lang">${label}</span>` +
      `<div class="code-tabs" role="tablist">` +
      `<button type="button" class="code-tab active" data-embed-tab="preview">Diagram</button>` +
      `<button type="button" class="code-tab" data-embed-tab="code">Code</button></div>` +
      `<button type="button" class="code-copy" data-code-copy>Copy</button></figcaption>` +
      `<div class="mermaid-pane" data-embed-pane="preview" data-mermaid-target>Rendering diagram…</div>` +
      `<pre class="code-block" data-embed-pane="code" hidden><code>${escapeHtml(code)}</code></pre></figure>\n`
    );
  }
  const highlighted = highlightCode(code, lang);
  if (lang !== "html") {
    return (
      `<figure class="code-figure">` +
      `<figcaption class="code-head"><span class="code-lang">${label}</span>` +
      `<button type="button" class="code-copy" data-code-copy>Copy</button></figcaption>` +
      `<pre class="code-block"><code>${highlighted}</code></pre></figure>\n`
    );
  }
  // Paksa standards mode: tanpa doctype, dokumen srcdoc jatuh ke quirks mode.
  const doctype = /^\s*<!doctype/i.test(code) ? "" : "<!doctype html>";
  // TANPA script auto-resize: tinggi tetap dari CSS, konten scroll di dalam iframe.
  const srcdoc = escapeHtml(doctype + code);
  return (
    `<figure class="code-figure html-embed" data-html-embed>` +
    `<figcaption class="code-head">` +
    `<span class="code-lang">${label}</span>` +
    `<div class="code-tabs" role="tablist">` +
    `<button type="button" class="code-tab active" data-embed-tab="preview">Preview</button>` +
    `<button type="button" class="code-tab" data-embed-tab="code">Code</button></div>` +
    `<button type="button" class="code-copy" data-code-copy>Copy</button>` +
    `<button type="button" class="code-expand" data-embed-expand aria-label="Open full page" title="Full page">⛶</button>` +
    `</figcaption>` +
    `<div class="embed-pane" data-embed-pane="preview">` +
    `<iframe class="embed-frame" sandbox="allow-scripts" title="HTML preview" srcdoc="${srcdoc}"></iframe></div>` +
    `<pre class="code-block" data-embed-pane="code" hidden><code>${highlighted}</code></pre></figure>\n`
  );
}

/** Ubah teks heading menjadi slug URL-friendly, dan tambahkan suffix -2/-3
 *  bila slug yang sama sudah pernah muncul sebelumnya dalam satu dokumen. */
function slugify(text: string, seen: Map<string, number>): string {
  const base = text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")   // buang karakter non-word
    .trim()
    .replace(/[\s_]+/g, "-")    // spasi/underscore → tanda hubung
    .replace(/-+/g, "-")        // tanda hubung beruntun → satu
    || "h";                      // fallback kalau hasilnya kosong
  const count = (seen.get(base) ?? 0) + 1;
  seen.set(base, count);
  return count === 1 ? base : `${base}-${count}`;
}

/** Plain text dari token inline (walk rekursif) — jangan pakai token.text
 *  mentah yang masih mengandung marker ** / * / ~~. */
function plainText(tokens: Tokens.Generic[] | undefined): string {
  let out = "";
  for (const t of tokens ?? []) {
    if (Array.isArray(t.tokens) && t.tokens.length > 0) out += plainText(t.tokens);
    else out += (t as { text?: string }).text ?? "";
  }
  return out;
}

/** Pre-pass B1: kumpulkan depth semua token heading, rekursif — termasuk
 *  heading di dalam directive (body-nya di-lex ulang saat tokenisasi). */
function collectHeadingDepths(tokens: Tokens.Generic[], out: number[] = []): number[] {
  for (const t of tokens ?? []) {
    if (t.type === "heading") out.push((t as Tokens.Heading).depth);
    if (Array.isArray(t.tokens)) collectHeadingDepths(t.tokens, out);
    const items = (t as Tokens.List).items;
    if (Array.isArray(items)) for (const it of items) collectHeadingDepths(it.tokens, out);
    const columns = (t as unknown as { columns?: { tokens: Tokens.Generic[] }[] }).columns;
    if (Array.isArray(columns)) for (const col of columns) collectHeadingDepths(col.tokens, out);
  }
  return out;
}

/** Angka romawi sederhana untuk label segmen Layer 3 ("Part I/II/…"). */
function roman(n: number): string {
  const table: [number, string][] = [
    [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
    [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
  ];
  let out = "";
  for (const [v, s] of table) while (n >= v) { out += s; n -= v; }
  return out;
}

/**
 * TOC fallback Layer 3 — auto-segmentasi untuk halaman tanpa heading sama
 * sekali: sisipkan anchor tersembunyi tiap ±250 kata / 5 paragraf top-level,
 * dengan label "Part I — <6 kata pertama>…". Hanya token array TOP-LEVEL
 * yang dipakai (paragraf dalam callout bukan kandidat titik potong).
 * Offset dihitung dari konkatenasi token.raw; bila rekonstruksi tak persis
 * sama dengan source → no-op (fail-soft), bukan lempar error.
 */
function injectSegmentAnchors(
  md: string,
  tokens: Tokens.Generic[],
  seenSlugs: Map<string, number>
): { md: string; segments: HeadingItem[] } | null {
  let reconstructed = "";
  for (const t of tokens) reconstructed += t.raw ?? "";
  if (reconstructed !== md) return null;

  const cuts: { offset: number; raw: string }[] = [];
  let offset = 0;
  let words = 0;
  let paras = 0;
  let pending = true; // segmen pertama dapat anchor di paragraf 0
  for (const t of tokens) {
    if (t.type === "paragraph") {
      if (pending) {
        cuts.push({ offset, raw: t.raw ?? "" });
        pending = false;
      }
      words += ((t as Tokens.Paragraph).text ?? "").split(/\s+/).filter(Boolean).length;
      paras += 1;
      if (words >= 250 || paras >= 5) {
        pending = true; // titik sisip = paragraf top-level berikutnya
        words = 0;
        paras = 0;
      }
    }
    offset += (t.raw ?? "").length;
  }
  if (cuts.length < 2) return null; // halaman pendek tak butuh TOC palsu

  const segments: HeadingItem[] = [];
  let out = "";
  let prev = 0;
  cuts.forEach((cut, i) => {
    const rn = roman(i + 1);
    const snippet = cut.raw
      .replace(/[*_`~[\]]/g, "")
      .trim()
      .split(/\s+/)
      .slice(0, 6)
      .join(" ")
      .slice(0, 40);
    const id = slugify(`part-${rn}-${snippet}`, seenSlugs);
    segments.push({ id, text: `Part ${rn} — ${snippet}…`, level: 1, auto: true });
    // Raw-HTML satu baris fisik + blank line (pola <figure> yang terbukti aman
    // terhadap aturan interupsi blok CommonMark).
    out += md.slice(prev, cut.offset) + `<span class="md-seg-anchor" id="${id}"></span>\n\n`;
    prev = cut.offset;
  });
  out += md.slice(prev);
  return { md: out, segments };
}

/**
 * Render Markdown ke HTML dengan markup khas Forge:
 * - heading → hierarki h3/h4/h5 ber-id + nomor § n. / n.m untuk TOC bertingkat
 *   (depth dinormalisasi terhadap depth terkecil — halaman Notion sering mulai
 *   dari heading_2)
 * - halaman tanpa heading → auto-segmentasi "Part I/II/…" (Layer 3)
 * - blockquote → .pull-quote
 * - code fence → .code-figure (highlight hljs; `html` dapat tab Preview/Code;
 *   `mermaid` dapat tab Diagram/Code, dirender klien)
 * - direktif :::callout / :::toggle / :::columns → blok Notion
 * - equation $…$ dan $$…$$ → KaTeX server-side
 * - tabel GFM & checklist `- [x]` didukung bawaan marked (gfm aktif default)
 */
export function renderMarkdown(md: string): { html: string; headings: HeadingItem[] } {
  const headings: HeadingItem[] = [];
  const seenSlugs = new Map<string, number>();
  // Normalisasi depth heading (di-set setelah pre-pass, dipakai renderer).
  let minDepth = 1;
  const levelOf = (depth: number): 1 | 2 | 3 =>
    Math.min(3, Math.max(1, depth - minDepth + 1)) as 1 | 2 | 3;
  // Counter penomoran § c1. / c1.c2 (urutan render = urutan dokumen).
  let c1 = 0;
  let c2 = 0;

  const marked = new Marked({
    extensions: [notionDirective, notionColumns, blockKatex, inlineKatex],
    renderer: {
      heading(token: Tokens.Heading) {
        const inline = this.parser.parseInline(token.tokens);
        const level = levelOf(token.depth);
        const text = plainText(token.tokens).trim();
        const id = slugify(text, seenSlugs);
        headings.push({ id, text, level });
        if (level === 1) {
          c1 += 1;
          c2 = 0;
          return `<h3 id="${id}"><span class="num">§ ${c1}.</span> ${inline}</h3>\n`;
        }
        if (level === 2) {
          c2 += 1;
          // Sub muncul sebelum ada level-1 → tanpa span nomor.
          const num = c1 > 0 ? `<span class="num">${c1}.${c2}</span> ` : "";
          return `<h4 id="${id}">${num}${inline}</h4>\n`;
        }
        return `<h5 id="${id}">${inline}</h5>\n`;
      },
      blockquote(token: Tokens.Blockquote) {
        const body = this.parser.parse(token.tokens);
        return `<blockquote class="pull-quote">${body}</blockquote>\n`;
      },
      link(token: Tokens.Link) {
        // Link eksternal buka tab baru; link internal (anchor/relatif) tidak.
        const text = this.parser.parseInline(token.tokens);
        const external = /^https?:\/\//i.test(token.href);
        const attrs = external ? ` target="_blank" rel="noopener noreferrer"` : "";
        return `<a href="${escapeHtml(token.href)}"${attrs}>${text}</a>`;
      },
      code(token: Tokens.Code) {
        const lang = (token.lang ?? "").trim().toLowerCase();
        return renderCodeBlock(token.text, lang);
      },
    },
  });

  let tokens = marked.lexer(md);
  const depths = collectHeadingDepths(tokens);
  if (depths.length > 0) {
    minDepth = Math.min(...depths);
  } else {
    // Layer 3: nol heading di seluruh dokumen → coba auto-segmentasi.
    const injected = injectSegmentAnchors(md, tokens, seenSlugs);
    if (injected) {
      tokens = marked.lexer(injected.md);
      headings.push(...injected.segments);
    }
  }

  const html = marked.parser(tokens);
  return { html, headings };
}
