export const SITE_NAME = "Master Inference";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://master-inference.com"
).replace(/\/+$/, "");

export const SITE_AUTHOR = {
  name: "Eniyan Yosuva",
  username: "eniyos",
  handle: "@eniyos",
  email: "eniyanyosuva11@gmail.com",
  websiteUrl: "https://www.eniyos.in",
  repoUrl: "https://github.com/eniyos/Learn-Inference",
  xUrl: "https://x.com/eniyos",
  githubUrl: "https://github.com/eniyos",
  linkedinUrl: "https://linkedin.com/in/eniyos",
  discordUrl: "https://discord.com/users/eniyos",
  sponsorUrl: "https://github.com/sponsors/eniyos",
} as const;

export const SOURCE_BOOK = {
  title: "Inference Engineering",
  author: "Philip Kiely",
  publisher: "Baseten",
  url: "https://www.baseten.co/inference-engineering/",
} as const;
