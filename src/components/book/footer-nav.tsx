"use client";

import Link from "next/link";
import { useReadingTarget } from "@/components/book/reading-target";

export function FooterNav() {
  const { href: readHref } = useReadingTarget();

  return (
    <nav aria-label="Footer" className="dock-nav">
      <Link className="dock-link" href={readHref} transitionTypes={["nav-forward"]}>
        Read
      </Link>
      <Link className="dock-link" href="/" transitionTypes={["nav-back"]}>
        Home
      </Link>
      <Link
        className="dock-link"
        href="/chapters/glossary"
        transitionTypes={["nav-forward"]}
      >
        Glossary
      </Link>
      <Link
        className="dock-link"
        href="/chapters/reading"
        transitionTypes={["nav-forward"]}
      >
        Further reading
      </Link>
    </nav>
  );
}
