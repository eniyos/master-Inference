"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { MoonIcon, SunIcon } from "@/components/icons";
import { SoundEffects } from "@/components/sound-effects";
import { playClick } from "@/lib/sounds";
import { cn } from "@/lib/utils";

function ThemeShortcut() {
  const { resolvedTheme, setTheme } = useTheme();

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() !== "d") return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      playClick("soft");
      setTheme(resolvedTheme === "dark" ? "light" : "dark");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [resolvedTheme, setTheme]);

  return null;
}

const subscribeEmpty = () => () => {};

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    subscribeEmpty,
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === "dark";

  const toggle = () => {
    playClick("soft");
    setTheme(isDark ? "light" : "dark");
  };

  const iconBase =
    "absolute size-[15px] transition-[opacity,transform] duration-300 ease-[var(--ease-out)] motion-reduce:transition-none";

  return (
    <button
      type="button"
      data-no-sound
      onClick={toggle}
      aria-pressed={isDark}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Light mode (D to toggle)" : "Dark mode (D to toggle)"}
      className={cn(
        "text-muted-foreground hover:text-foreground hover:bg-muted/60 -m-1.5 relative inline-flex size-11 shrink-0 items-center justify-center rounded-md transition-colors duration-200 ease-[var(--ease-out)]",
        className
      )}
    >
      <SunIcon
        aria-hidden="true"
        className={cn(
          iconBase,
          isDark ? "rotate-45 scale-50 opacity-0" : "rotate-0 scale-100 opacity-100"
        )}
      />
      <MoonIcon
        aria-hidden="true"
        className={cn(
          iconBase,
          isDark
            ? "rotate-0 scale-100 opacity-100"
            : "-rotate-45 scale-50 opacity-0"
        )}
      />
    </button>
  );
}

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      {...props}
    >
      <ThemeShortcut />
      <SoundEffects />
      {children}
    </NextThemesProvider>
  );
}
