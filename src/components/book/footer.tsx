import Link from "next/link";
import { ArrowRightUpIcon, BrandLogo } from "@/components/icons";
import { SITE_AUTHOR, SITE_NAME, SOURCE_BOOK } from "@/lib/site";
import { cn } from "@/lib/utils";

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

const LINK_CLASS =
  "inline-flex min-h-6 items-center gap-1 py-0.5 text-sm text-muted-foreground transition-colors duration-200 hover:text-signal";

function ColumnLink({ link }: { link: FooterLinkItem }) {
  if (link.href.startsWith("mailto:")) {
    return (
      <a href={link.href} className={LINK_CLASS}>
        {link.label}
      </a>
    );
  }

  if (link.external) {
    return (
      <a href={link.href} target="_blank" rel="noreferrer" className={LINK_CLASS}>
        {link.label}
        <ArrowRightUpIcon className="size-3 opacity-60" />
      </a>
    );
  }

  return (
    <Link href={link.href} transitionTypes={["nav-forward"]} className={LINK_CLASS}>
      {link.label}
    </Link>
  );
}

export function Footer() {
  return (
    <footer className="border-hairline border-t">
      <div className="mx-auto w-full max-w-5xl px-5">
        <div className="grid grid-cols-2 gap-x-8 gap-y-9 pt-12 pb-10 md:grid-cols-4 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))_minmax(0,1.4fr)] lg:gap-x-10">
          <div className="col-span-2 flex max-w-sm flex-col items-start gap-3 md:col-span-4 lg:col-span-1">
            <Link
              href="/"
              aria-label={`${SITE_NAME} home`}
              transitionTypes={["nav-back"]}
              className="hover:text-signal -mx-1 rounded-md px-1 py-0.5 transition-colors duration-200"
            >
              <BrandLogo />
            </Link>
            <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
              An interactive guide to inference engineering, with simulations you
              can drive instead of diagrams to read.
            </p>
          </div>

          {COLUMNS.map((column) => (
            <nav
              key={column.title}
              aria-label={column.title}
              className={cn(
                "flex flex-col gap-3",
                column.wideOnMobile && "col-span-2 md:col-span-1"
              )}
            >
              <h2 className="label-mono flex items-center gap-2">
                <span aria-hidden className="bg-signal/70 h-px w-4" />
                {column.title}
              </h2>
              <ul
                className={cn(
                  "flex flex-col gap-1",
                  column.wideOnMobile && "flex-row flex-wrap gap-x-6 md:flex-col"
                )}
              >
                {column.links.map((link) => (
                  <li key={link.label}>
                    <ColumnLink link={link} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 flex flex-col gap-3 md:col-span-1">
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
                className="text-foreground hover:text-signal underline-offset-4 transition-colors duration-200 hover:underline"
              >
                <em>{SOURCE_BOOK.title}</em>
              </a>{" "}
              by {SOURCE_BOOK.author} ({SOURCE_BOOK.publisher}).
            </p>
          </div>
        </div>

        <div className="border-hairline text-muted-foreground flex flex-col gap-1.5 border-t py-6 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <p>
            © {new Date().getFullYear()} {SITE_NAME}
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <a
              href={SITE_AUTHOR.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-signal inline-flex min-h-6 items-center underline-offset-4 transition-colors duration-200 hover:underline"
            >
              Built by {SITE_AUTHOR.name}
            </a>
            <span aria-hidden className="text-hairline">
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
        </div>
      </div>
    </footer>
  );
}
