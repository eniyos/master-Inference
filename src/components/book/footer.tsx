"use client";

import * as React from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { ArrowRightUpIcon, BrandLogo } from "@/components/icons";
import { useReducedMotion } from "@/components/book/stage";
import { SITE_AUTHOR, SITE_NAME, SOURCE_BOOK } from "@/lib/site";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const STEADY = { opacity: 0, y: 14, filter: "blur(6px)" };
const RISEN = { opacity: 1, y: 0, filter: "blur(0px)" };

const WORDMARK = SITE_NAME;

interface FooterLinkItem {
  label: string;
  href: string;
  external?: boolean;
}

const COLUMNS: Array<{
  title: string;
  links: FooterLinkItem[];
  wideOnMobile?: boolean;
}> = [
  {
    title: "Read",
    links: [
      { label: "Start here", href: "/chapters/inference" },
      { label: "All chapters", href: "/chapters" },
      { label: "Glossary", href: "/chapters/glossary" },
      { label: "Further reading", href: "/chapters/reading" },
    ],
  },
  {
    title: "Site",
    links: [
      { label: "About", href: "/about" },
      { label: "Developers", href: "/developers" },
      { label: "Privacy", href: "/privacy" },
    ],
  },
  {
    title: "Elsewhere",
    wideOnMobile: true,
    links: [
      { label: SITE_AUTHOR.handle, href: SITE_AUTHOR.xUrl, external: true },
      { label: "GitHub", href: SITE_AUTHOR.repoUrl, external: true },
      { label: "Sponsor", href: SITE_AUTHOR.sponsorUrl, external: true },
      { label: "Email", href: `mailto:${SITE_AUTHOR.email}` },
    ],
  },
];

function useRevealed(ref: React.RefObject<HTMLElement | null>) {
  const [revealed, setRevealed] = React.useState(false);

  React.useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      const frame = requestAnimationFrame(() => setRevealed(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return revealed;
}

function ColumnLink({ link }: { link: FooterLinkItem }) {
  const className =
    "group inline-flex min-h-6 items-center gap-1.5 py-1 text-sm text-muted-foreground transition-colors duration-200 hover:text-signal";
  const arrow = (
    <ArrowRightUpIcon className="size-3 opacity-60 transition-transform duration-300 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
  );

  if (link.href.startsWith("mailto:")) {
    return (
      <a href={link.href} className={className}>
        {link.label}
      </a>
    );
  }

  if (link.external) {
    return (
      <a href={link.href} target="_blank" rel="noreferrer" className={className}>
        {link.label}
        {arrow}
      </a>
    );
  }

  return (
    <Link
      href={link.href}
      transitionTypes={["nav-forward"]}
      className={className}
    >
      {link.label}
    </Link>
  );
}

function Reveal({
  as = "div",
  ariaLabel,
  delay = 0,
  shown,
  reduced,
  className,
  children,
}: {
  as?: "div" | "nav";
  ariaLabel?: string;
  delay?: number;
  shown: boolean;
  reduced: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const Component = as === "nav" ? motion.nav : motion.div;

  return (
    <Component
      aria-label={ariaLabel}
      initial={reduced ? false : STEADY}
      animate={reduced || shown ? RISEN : STEADY}
      transition={{
        duration: reduced ? 0 : 0.7,
        ease: EASE_OUT,
        delay: reduced ? 0 : delay,
      }}
      className={className}
    >
      {children}
    </Component>
  );
}

interface StripMetrics {
  width: number;
  height: number;
}

function WordmarkLetter({
  char,
  index,
  shown,
  reduced,
  pointerX,
  origins,
  metrics,
}: {
  char: string;
  index: number;
  shown: boolean;
  reduced: boolean;
  pointerX: MotionValue<number>;
  origins: React.RefObject<number[]>;
  metrics: React.RefObject<StripMetrics>;
}) {
  const lift = useTransform(pointerX, (pointer) => {
    if (!Number.isFinite(pointer)) return 0;
    const center = origins.current[index] ?? 0;
    const { width, height } = metrics.current;
    const radius = Math.max(140, width * 0.16);
    const distance = Math.abs(pointer - center);
    if (distance > radius) return 0;
    const falloff = 1 - distance / radius;
    return -height * 0.36 * falloff * falloff;
  });

  return (
    <motion.span
      className="inline-block [clip-path:inset(-2em_-1em_-0.3em_-1em)]"
      initial={reduced ? false : { y: "135%" }}
      animate={{ y: shown || reduced ? "0%" : "135%" }}
      transition={{
        duration: reduced ? 0 : 0.9,
        ease: EASE_OUT,
        delay: reduced ? 0 : 0.05 + index * 0.024,
      }}
    >
      {reduced ? (
        <span className="inline-block">{char}</span>
      ) : (
        <LiftedLetter char={char} lift={lift} />
      )}
    </motion.span>
  );
}

function LiftedLetter({
  char,
  lift,
}: {
  char: string;
  lift: MotionValue<number>;
}) {
  const spring = useSpring(lift, { stiffness: 260, damping: 22, mass: 0.6 });

  return (
    <motion.span className="inline-block will-change-transform" style={{ y: spring }}>
      {char}
    </motion.span>
  );
}

export function Footer() {
  const reduced = useReducedMotion();
  const footerRef = React.useRef<HTMLElement>(null);
  const stripRef = React.useRef<HTMLDivElement>(null);
  const revealed = useRevealed(footerRef);
  const shown = revealed || reduced;

  const pointerX = useMotionValue(Number.NEGATIVE_INFINITY);
  const origins = React.useRef<number[]>([]);
  const metrics = React.useRef<StripMetrics>({ width: 0, height: 0 });
  const letterRefs = React.useRef<Array<HTMLSpanElement | null>>([]);
  const letters = React.useMemo(() => Array.from(WORDMARK), []);

  const measure = React.useCallback(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const box = strip.getBoundingClientRect();
    metrics.current = { width: box.width, height: box.height };
    origins.current = letterRefs.current.map((node) =>
      node ? node.getBoundingClientRect().left - box.left + node.offsetWidth / 2 : 0
    );
  }, []);

  React.useLayoutEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(strip);
    void document.fonts?.ready.then(measure).catch(() => {});
    return () => observer.disconnect();
  }, [measure]);

  const release = () => pointerX.set(Number.NEGATIVE_INFINITY);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    pointerX.set(event.clientX - box.left);
  };

  return (
    <footer ref={footerRef} className="border-hairline relative border-t">
      <noscript>
        <style>{`.footer-reveal{opacity:1 !important;transform:none !important;filter:none !important}`}</style>
      </noscript>

      <div className="mx-auto w-full max-w-5xl px-5">
        <div className="grid gap-x-8 gap-y-12 pt-14 pb-12 sm:grid-cols-2 sm:pt-16 lg:grid-cols-[minmax(0,1.55fr)_repeat(3,minmax(0,1fr))_minmax(0,1.35fr)]">
          <Reveal
            shown={shown}
            reduced={reduced}
            className="footer-reveal col-span-2 flex max-w-sm flex-col items-start gap-4 lg:col-span-1"
          >
            <Link
              href="/"
              aria-label={`${SITE_NAME} home`}
              transitionTypes={["nav-back"]}
              className="hover:text-signal -mx-1 rounded-md px-1 py-1 transition-colors duration-200"
            >
              <BrandLogo />
            </Link>
            <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
              An interactive guide to inference engineering, with simulations you
              can drive instead of diagrams to read.
            </p>
            <p className="text-muted-foreground flex flex-col items-start gap-y-1 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
              <span>
                © {new Date().getFullYear()} {SITE_NAME}
              </span>
              <span aria-hidden className="text-hairline hidden sm:inline">
                /
              </span>
              <a
                href={SITE_AUTHOR.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-signal inline-flex min-h-6 items-center underline-offset-4 transition-colors duration-200 hover:underline"
              >
                Built by {SITE_AUTHOR.name}
              </a>
              <span aria-hidden className="text-hairline hidden sm:inline">
                /
              </span>
              <a
                href={SITE_AUTHOR.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-signal inline-flex min-h-6 items-center underline-offset-4 transition-colors duration-200 hover:underline"
              >
                MIT licensed
              </a>
            </p>
          </Reveal>

          {COLUMNS.map((column, index) => (
            <Reveal
              key={column.title}
              as="nav"
              ariaLabel={column.title}
              shown={shown}
              reduced={reduced}
              delay={0.06 + index * 0.06}
              className={cn(
                "footer-reveal flex flex-col gap-4",
                column.wideOnMobile && "col-span-2 sm:col-span-1"
              )}
            >
              <h2 className="label-mono flex items-center gap-2">
                <span aria-hidden className="bg-signal/70 h-px w-4" />
                <span className="sr-only">{column.title} links</span>
                <span aria-hidden>{column.title}</span>
              </h2>
              <ul
                className={cn(
                  "flex flex-col gap-2",
                  column.wideOnMobile && "flex-row flex-wrap gap-x-6 sm:flex-col"
                )}
              >
                {column.links.map((link) => (
                  <li key={link.label}>
                    <ColumnLink link={link} />
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}

          <Reveal
            shown={shown}
            reduced={reduced}
            delay={0.24}
            className="footer-reveal col-span-2 flex flex-col gap-4 sm:col-span-1"
          >
            <h2 className="label-mono flex items-center gap-2">
              <span aria-hidden className="bg-signal/70 h-px w-4" />
              Source
            </h2>
            <p className="text-muted-foreground max-w-[26ch] text-sm leading-relaxed">
              An independent companion to{" "}
              <a
                href={SOURCE_BOOK.url}
                target="_blank"
                rel="noreferrer"
                className="group text-foreground hover:text-signal inline-flex items-center gap-1 transition-colors duration-200"
              >
                <em>{SOURCE_BOOK.title}</em>
                <ArrowRightUpIcon className="size-3 opacity-60 transition-transform duration-300 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>{" "}
              by {SOURCE_BOOK.author} ({SOURCE_BOOK.publisher}).
            </p>
          </Reveal>
        </div>
      </div>

      <div
        ref={stripRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={release}
        onPointerCancel={release}
        aria-hidden="true"
        className="relative w-full overflow-x-clip pt-[8%] select-none"
      >
        <p
          className={cn(
            "flex justify-center font-serif font-medium whitespace-nowrap",
            "text-[12.9vw] leading-[0.9] tracking-[-0.045em]",
            "text-foreground/25 dark:text-foreground/15"
          )}
        >
          {letters.map((char, index) =>
            char === " " ? (
              <span key={index} className="inline-block w-[0.24em]" />
            ) : (
              <span
                key={index}
                ref={(node) => {
                  letterRefs.current[index] = node;
                }}
                className="inline-block"
              >
                <WordmarkLetter
                  char={char}
                  index={index}
                  shown={shown}
                  reduced={reduced}
                  pointerX={pointerX}
                  origins={origins}
                  metrics={metrics}
                />
              </span>
            )
          )}
        </p>
      </div>
    </footer>
  );
}
