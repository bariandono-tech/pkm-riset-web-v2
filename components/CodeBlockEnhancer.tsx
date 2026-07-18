"use client";

import { useEffect, useRef } from "react";

/**
 * Menghidupkan widget code block hasil renderMarkdown (lib/markdown.ts):
 * - tombol Copy pada semua .code-figure
 * - tab Preview/Code dan mode full page pada .html-embed
 * - facade video (lite-embed): klik → swap ke iframe autoplay
 *
 * Listener dipasang di level document (event delegation) supaya tetap bekerja
 * meski isi bacaan (dangerouslySetInnerHTML) di-render ulang. Cukup dipasang
 * sekali per halaman; tidak merender apa pun.
 *
 * CATATAN: handler postMessage untuk auto-resize tinggi iframe TELAH DIHAPUS.
 * Iframe preview HTML kini pakai tinggi tetap dari CSS (clamp 200–480px) dengan
 * scrolling internal. Auto-resize menyebabkan reflow seluruh halaman setiap kali
 * tinggi berubah → jitter scroll parah pada halaman dengan banyak HTML embed.
 * Mode full page (⛶) tetap tersedia untuk lihat konten penuh.
 */
export default function CodeBlockEnhancer() {
  // Pilihan tab per embed HTML, kunci = urutan figure di dokumen. Disimpan DI
  // LUAR DOM karena isi bacaan bisa ditulis ulang React kapan saja: tiap Server
  // Action (mis. write-back progres baca di milestone scroll) mengembalikan
  // payload RSC baru, dan URL file Notion yang ditandatangani berganti tiap
  // fetch — jadi string html tak pernah identik dan React membuang node lama.
  // Atribut `hidden` hasil klik user ikut hilang → tab balik ke default. Pola
  // sama dengan MermaidRenderer: simpan hasil, pasang ulang saat node baru.
  const tabChoice = useRef(new Map<number, string>());

  useEffect(() => {
    const htmlEmbeds = () => Array.from(document.querySelectorAll<HTMLElement>(".html-embed"));

    const applyTab = (fig: HTMLElement, which: string) => {
      fig.querySelectorAll<HTMLElement>("[data-embed-tab]").forEach((b) =>
        b.classList.toggle("active", b.getAttribute("data-embed-tab") === which)
      );
      fig.querySelectorAll<HTMLElement>("[data-embed-pane]").forEach((p) => {
        p.hidden = p.getAttribute("data-embed-pane") !== which;
      });
    };

    const setExpanded = (fig: HTMLElement, on: boolean) => {
      fig.classList.toggle("expanded", on);
      // Kunci scroll halaman selama overlay full page terbuka.
      document.body.style.overflow = document.querySelector(".html-embed.expanded")
        ? "hidden"
        : "";
      const btn = fig.querySelector("[data-embed-expand]");
      if (btn) {
        btn.textContent = on ? "✕" : "⛶";
        btn.setAttribute("aria-label", on ? "Close full page (Esc)" : "Open full page");
      }
    };

    // Facade video (lite-embed): klik → ganti tombol+thumbnail dengan iframe
    // asli (autoplay). Sampai diklik tak ada iframe cross-origin → tak ada
    // kedip hitam saat scroll di Chrome Android. Lihat embedHtml di lib/notion.ts.
    const EMBED_ALLOW =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    const mountEmbed = (facade: HTMLElement) => {
      const src = facade.getAttribute("data-embed-src");
      if (!src) return;
      const iframe = document.createElement("iframe");
      iframe.src = src;
      iframe.title = "Embedded content";
      iframe.setAttribute("allow", EMBED_ALLOW);
      iframe.setAttribute("allowfullscreen", "");
      iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      // Menggantikan tombol DI DALAM figure.md-embed → CSS ".md-embed iframe"
      // (aspect-ratio 16/9) berlaku, jadi tinggi sama = nol layout shift.
      facade.replaceWith(iframe);
    };

    const onClick = (e: MouseEvent) => {
      const facade = (e.target as HTMLElement).closest?.("[data-embed-facade]");
      if (facade instanceof HTMLElement) {
        mountEmbed(facade);
        return;
      }
      const target = (e.target as HTMLElement).closest?.(
        "[data-code-copy],[data-embed-tab],[data-embed-expand]"
      );
      if (!(target instanceof HTMLElement)) return;
      const fig = target.closest<HTMLElement>(".code-figure");
      if (!fig) return;

      if (target.hasAttribute("data-code-copy")) {
        // textContent pane Code = kode asli (highlight hanya membungkus span).
        const text = fig.querySelector("pre.code-block")?.textContent ?? "";
        navigator.clipboard
          ?.writeText(text)
          .then(() => {
            target.textContent = "✓ copied";
            setTimeout(() => {
              target.textContent = "Copy";
            }, 1500);
          })
          .catch(() => {
            /* clipboard di-block → biarkan senyap */
          });
      } else if (target.hasAttribute("data-embed-tab")) {
        const which = target.getAttribute("data-embed-tab");
        if (!which) return;
        // Ingat pilihan agar bertahan bila node figure ditulis ulang React.
        // Mermaid punya pemulihnya sendiri (MermaidRenderer) → hanya .html-embed.
        const idx = htmlEmbeds().indexOf(fig);
        if (idx !== -1) tabChoice.current.set(idx, which);
        applyTab(fig, which);
      } else if (target.hasAttribute("data-embed-expand")) {
        setExpanded(fig, !fig.classList.contains("expanded"));
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const open = document.querySelector<HTMLElement>(".html-embed.expanded");
      if (open) setExpanded(open, false);
    };

    // Pasang ulang pilihan tab setelah React menulis ulang isi bacaan. Di-debounce
    // per frame: satu penulisan innerHTML memicu banyak mutation record sekaligus.
    let frame = 0;
    const restore = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        htmlEmbeds().forEach((fig, i) => {
          const which = tabChoice.current.get(i);
          // Tulis hanya bila memang menyimpang → tak melawan klik user & tak
          // memicu mutation berantai dari observer ini sendiri.
          if (which && !fig.querySelector(`[data-embed-pane="${which}"]:not([hidden])`)) {
            applyTab(fig, which);
          }
        });
        // Overlay full page ikut hilang saat node ditulis ulang; lepas kunci
        // scroll body agar halaman tak membeku tanpa overlay yang terlihat.
        if (!document.querySelector(".html-embed.expanded")) {
          document.body.style.overflow = "";
        }
      });
    };
    const observer = new MutationObserver(restore);
    observer.observe(document.body, { childList: true, subtree: true });

    document.addEventListener("click", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("click", onClick);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, []);

  return null;
}
