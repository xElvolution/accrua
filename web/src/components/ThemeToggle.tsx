"use client";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export function ThemeToggle({ variant = "dark" }: { variant?: "dark" | "app" }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("accrua_theme");
      const isDark = saved === "dark";
      setDark(isDark);
      document.documentElement.dataset.theme = isDark ? "dark" : "light";
    } catch {
      // ignore
    }
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem("accrua_theme", next ? "dark" : "light");
    } catch {
      // ignore
    }
  }

  if (variant === "app") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
        title={dark ? "Switch to light mode" : "Switch to dark mode"}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--hair)] bg-[var(--surface-soft)] text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
      >
        {dark ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-white/10 text-[#d5ded9] transition-colors hover:bg-white/20 hover:text-[#d5f518]"
    >
      {dark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}
