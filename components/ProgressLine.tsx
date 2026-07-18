"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Garis progres baca di bawah masthead — mengikuti scroll pada section #chapter. */
export default function ProgressLine() {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const update = () => {
      const el = ref.current;
      if (!el) return;
      const chapter = document.getElementById("chapter");
      if (!chapter) {
        el.style.width = "0%";
        return;
      }
      const rect = chapter.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const scrolled = Math.max(0, -rect.top);
      const pct = total > 0 ? Math.max(0, Math.min(1, scrolled / total)) : 0;
      el.style.width = pct * 100 + "%";
    };

    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => window.removeEventListener("scroll", update);
  }, [pathname]);

  return <div className="progress-line" id="progress-line" ref={ref} />;
}
