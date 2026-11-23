"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={t(next === "light" ? "nav.themeLight" : "nav.themeDark")}
      className={cn("relative grid size-8 place-items-center rounded-lg text-dim transition-colors hover:bg-panel-hover hover:text-text", className)}
    >
      <Sun className={cn("size-4 transition duration-300", theme === "dark" ? "scale-0 opacity-0" : "scale-100")} />
      <Moon className={cn("absolute size-4 transition duration-300", theme === "dark" ? "scale-100" : "scale-0 opacity-0")} />
    </button>
  );
}
