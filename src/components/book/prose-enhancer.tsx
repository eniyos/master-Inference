"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/**
 * Presentation-only pass over rendered prose: lifts the leading section
 * numeral out of a subhead so it can hang in the margin. The text itself is
 * never touched.
 */
export function ProseEnhancer() {
  const pathname = usePathname();

  React.useEffect(() => {
    const root = document.querySelector(".prose-book");
    if (!root) return;

    for (const heading of root.querySelectorAll<HTMLElement>("h2, h3")) {
      if (heading.querySelector(".sec-num")) continue;
      const text = heading.textContent ?? "";
      const match = text.match(/^(\d+(?:\.\d+)*)\s+(.*)$/);
      if (!match) continue;

      const number = document.createElement("span");
      number.className = "sec-num";
      number.textContent = match[1];
      heading.replaceChildren(number, document.createTextNode(" " + match[2]));
    }
  }, [pathname]);

  return null;
}
