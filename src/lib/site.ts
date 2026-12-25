export const SITE_NAME = "Master Inference";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://interference.eniyos.in"
).replace(/\/+$/, "");

export const SITE_AUTHOR = {
  name: "Eniyan Yosuva",
  username: "eniyos",
  handle: "@eniyos",
  websiteUrl: "https://www.eniyos.in",
  repoUrl: "https://github.com/eniyos/master-Inference",
  xUrl: "https://x.com/eniyos",
} as const;

export const SOURCE_BOOK = {
  title: "Inference Engineering",
  author: "Philip Kiely",
  publisher: "Baseten",
  url: "https://www.baseten.co/inference-engineering/",
} as const;
