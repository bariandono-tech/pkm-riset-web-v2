"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Blok konten tiap section di luar hero (hero punya animasi masuk sendiri).
const TARGETS = "main section:not(.hero) > .wrap > *";

// Komponen tanpa UI: blok yang sudah terlihat saat mount langsung tampil;
// blok di bawah viewport ditandai .reveal (tersembunyi) lalu diberi
// .reveal-in oleh IntersectionObserver saat masuk viewport → fade+rise 0.65s.
export default function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.querySelectorAll<HTMLElement>(TARGETS).forEach((el) => {
        el.classList.add("reveal-in");
      });
      return;
    }

    const all = Array.from(document.querySelectorAll<HTMLElement>(TARGETS));
    if (all.length === 0) return;

    // IntersectionObserver untuk animasi smooth saat scroll masuk viewport
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("reveal-in");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    // Elemen yang sudah terlihat saat mount tampil langsung (kedua kelas
    // sekaligus → tanpa animasi; hindari fade seluruh layar tiap navigasi).
    // Elemen di bawah viewport hanya diberi state awal .reveal — .reveal-in
    // menyusul dari observer saat masuk viewport, sehingga transisi 0.65s
    // benar-benar main (audit F.1: memasang keduanya dalam satu tick membuat
    // browser tak pernah punya frame opacity:0 untuk ditransisikan).
    all.forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight) {
        el.classList.add("reveal", "reveal-in");
      } else {
        el.classList.add("reveal");
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
