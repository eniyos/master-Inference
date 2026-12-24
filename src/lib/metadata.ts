import type { Metadata } from "next";
import { SITE_AUTHOR, SITE_NAME } from "@/lib/site";

const SOCIAL_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Master Inference — an interactive guide to inference engineering",
};

export const NOT_FOUND_METADATA: Metadata = {
  title: "Page not found",
  description: "That page is not part of Master Inference.",
  alternates: { canonical: null },
};

export function pageMetadata({
  title,
  description,
  path,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
}): Metadata {
  const socialTitle = `${title} · ${SITE_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: socialTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: "en_US",
      type,
      images: [SOCIAL_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      creator: SITE_AUTHOR.handle,
      title: socialTitle,
      description,
      images: [SOCIAL_IMAGE],
    },
  };
}
