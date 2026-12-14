"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { hasStandaloneSections, resolveChapterPath } from "@/lib/curriculum";

export interface PositionAnchor {
  id: string;
  label: string;
}

interface ReadingPositionContextValue {
  anchors: PositionAnchor[];
  active: string | undefined;
  pin: (id: string) => void;
}

const ReadingPositionContext = React.createContext<ReadingPositionContextValue>(
  {
    anchors: [],
    active: undefined,
    pin: () => {},
  }
);

function useScrollSpy(ids: string[]) {
  const [active, setActive] = React.useState<string | undefined>(ids[0]);
  const lockedUntilRef = React.useRef(0);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  const pin = React.useCallback((id: string) => {
    setActive(id);
    lockedUntilRef.current = performance.now() + 900;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      lockedUntilRef.current = 0;
    }, 900);
  }, []);

  React.useEffect(() => () => clearTimeout(timerRef.current), []);

  React.useEffect(() => {
    if (ids.length === 0) return;
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const visible = new Map<string, boolean>();
    const update = () => {
      if (performance.now() < lockedUntilRef.current) return;
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2
      ) {
        setActive(ids[ids.length - 1]);
        return;
      }
      const firstVisible = ids.find((id) => visible.get(id));
      if (firstVisible) {
        setActive(firstVisible);
        return;
      }
      const passed = elements.filter((el) => el.getBoundingClientRect().top < 0);
      if (passed.length > 0) {
        setActive(passed[passed.length - 1].id);
      } else {
        setActive(ids[0]);
      }
    };

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visible.set(entry.target.id, entry.isIntersecting);
        }
        update();
      },
      { rootMargin: "-88px 0px -75% 0px", threshold: 0 }
    );

    for (const el of elements) obs.observe(el);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    return () => {
      obs.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [ids]);

  const resolvedActive = active && ids.includes(active) ? active : ids[0];
  return { active: resolvedActive, pin };
}

export function ReadingPositionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const anchors = React.useMemo<PositionAnchor[]>(() => {
    const { chapter, section } = resolveChapterPath(pathname);
    if (!chapter) return [];
    if (section) {
      return (section.subsections ?? []).map((s) => ({
        id: s.id,
        label: s.title,
      }));
    }
    if (hasStandaloneSections(chapter)) return [];
    return chapter.sections.flatMap((s) => [
      { id: s.id, label: s.title },
      ...(s.subsections ?? []).map((sub) => ({
        id: sub.id,
        label: sub.title,
      })),
    ]);
  }, [pathname]);

  const ids = React.useMemo(() => anchors.map((a) => a.id), [anchors]);
  const { active, pin } = useScrollSpy(ids);

  const value = React.useMemo(
    () => ({ anchors, active, pin }),
    [anchors, active, pin]
  );

  return (
    <ReadingPositionContext.Provider value={value}>
      {children}
    </ReadingPositionContext.Provider>
  );
}

export function useReadingPosition() {
  return React.useContext(ReadingPositionContext);
}
