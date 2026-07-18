"use client";

import { useEffect } from "react";

/**
 * Merender diagram Mermaid hasil renderMarkdown (figure [data-mermaid],
 * lihat renderCodeBlock di lib/markdown.ts). Mermaid ±1,5MB — diimpor
 * dynamic DI DALAM effect dan hanya bila halaman benar-benar punya diagram,
 * jadi chunk async-nya nol byte di halaman tanpa diagram.
 *
 * Dua pertahanan terhadap re-render React atas isi bacaan
 * (dangerouslySetInnerHTML bisa diganti ulang, mis. saat hidrasi/StrictMode):
 * 1. Elemen dicari SEGAR (via index) tepat sebelum tiap penulisan — bukan
 *    ditangkap sekali sebelum await (node lama yang terlepas membuat
 *    penulisan tak pernah terlihat; kejadian nyata pada verifikasi 13 Jul).
 * 2. SVG hasil render disimpan, dan MutationObserver memasang ulang bila
 *    target kembali berisi placeholder (konten ditimpa SETELAH render).
 *
 * Interaksi tab Diagram/Code + Copy sudah dihidupkan CodeBlockEnhancer
 * (event delegation pada data-embed-tab/data-code-copy). Komponen ini hanya
 * menyuntik SVG; gagal render → fail-soft ke tab Code, tidak pernah crash.
 */
export default function MermaidRenderer() {
  useEffect(() => {
    // Pass pertama: ambil SOURCE (string, aman disimpan lintas await) — bukan
    // elemen DOM-nya. Jumlah & urutan figure diasumsikan stabil meski node
    // fisiknya diganti React.
    const sources = Array.from(document.querySelectorAll<HTMLElement>("[data-mermaid]")).map(
      (fig) => fig.querySelector("pre.code-block")?.textContent ?? ""
    );
    if (sources.length === 0) return; // tanpa diagram → import tak pernah terjadi

    let cancelled = false;
    const svgs: (string | null)[] = sources.map(() => null);
    let observer: MutationObserver | null = null;

    const freshFigure = (i: number) => document.querySelectorAll<HTMLElement>("[data-mermaid]")[i];

    // Pasang SVG tersimpan ke figure ke-i bila targetnya belum berisi SVG.
    // Return true bila ada penulisan (dipakai observer untuk hindari loop).
    const applyOne = (i: number): boolean => {
      const svg = svgs[i];
      if (!svg) return false;
      const target = freshFigure(i)?.querySelector<HTMLElement>("[data-mermaid-target]");
      if (!target || target.querySelector("svg")) return false;
      target.innerHTML = svg;
      return true;
    };

    const applyAll = () => {
      for (let i = 0; i < svgs.length; i++) applyOne(i);
    };

    (async () => {
      let mermaid: typeof import("mermaid").default;
      try {
        mermaid = (await import("mermaid")).default;
      } catch (err) {
        if (process.env.NODE_ENV !== "production") console.error("[mermaid] gagal memuat chunk:", err);
        return; // chunk gagal termuat (offline dsb.) → placeholder tetap tampil
      }
      if (cancelled) return;

      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme:
          document.documentElement.getAttribute("data-theme") === "dim"
            ? "dark"
            : "neutral",
      });

      for (let i = 0; i < sources.length; i++) {
        if (cancelled) return;
        const source = sources[i];
        if (!source.trim()) continue;
        const renderId = `nanos-mermaid-${i + 1}`;
        try {
          const { svg } = await mermaid.render(renderId, source);
          if (cancelled) return;
          svgs[i] = svg;
          applyOne(i);
        } catch (err) {
          if (process.env.NODE_ENV !== "production") console.error("[mermaid] gagal render diagram:", err);
          // Elemen sementara yang kadang ditinggalkan mermaid saat gagal.
          document.getElementById(renderId)?.remove();
          document.getElementById(`d${renderId}`)?.remove();
          if (cancelled) return;
          // Fail-soft: catatan kecil + pindah ke tab Code.
          const fig = freshFigure(i);
          if (!fig) continue;
          const target = fig.querySelector<HTMLElement>("[data-mermaid-target]");
          if (target) target.textContent = "Diagram failed to render — see the Code tab.";
          fig.querySelectorAll("[data-embed-tab]").forEach((b) =>
            b.classList.toggle("active", b.getAttribute("data-embed-tab") === "code")
          );
          fig.querySelectorAll<HTMLElement>("[data-embed-pane]").forEach((p) => {
            p.hidden = p.getAttribute("data-embed-pane") !== "code";
          });
        }
      }

      // Jaga-jaga: bila React menimpa isi bacaan SETELAH diagram terpasang,
      // pasang ulang dari svgs. Debounce pakai setTimeout, BUKAN rAF — rAF
      // ditangguhkan saat dokumen hidden (tab background/pane tertutup) dan
      // pemasangan ulang tak boleh ikut tertunda tanpa batas. applyOne tak
      // menulis bila SVG masih ada, jadi observer tidak memicu dirinya sendiri.
      let debounce: ReturnType<typeof setTimeout> | null = null;
      observer = new MutationObserver(() => {
        if (debounce) return;
        debounce = setTimeout(() => {
          debounce = null;
          if (!cancelled) applyAll();
        }, 60);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    })();

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, []);

  return null;
}
