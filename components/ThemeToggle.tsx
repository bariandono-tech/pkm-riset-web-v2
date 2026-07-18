"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dim";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const saved = localStorage.getItem("forge-theme");
    if (saved === "dim" || saved === "light") {
      setTheme(saved);
      document.documentElement.setAttribute("data-theme", saved);
    }
  }, []);

  const toggle = () => {
    const next: Theme = theme === "dim" ? "light" : "dim";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("forge-theme", next);
  };

  return (
    <button className="theme-toggle" id="theme-toggle" aria-label="Toggle theme" onClick={toggle}>
      <span data-theme-label>{theme === "dim" ? "light" : "dim"}</span>
    </button>
  );
}
