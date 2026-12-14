"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getTransitionType, resolveChapterPath } from "@/lib/curriculum";

function slugFromHref(href: string): string {
  return href.split("/")[2]?.split("#")[0] ?? "";
}

export function BodyLink({
  href,
  ...props
}: React.ComponentProps<typeof Link> & { href: string }) {
  const pathname = usePathname();
  const { chapter } = resolveChapterPath(pathname ?? "");
  const targetSlug = slugFromHref(href);

  return (
    <Link
      href={href}
      transitionTypes={[getTransitionType(chapter?.slug, targetSlug)]}
      {...props}
    />
  );
}
