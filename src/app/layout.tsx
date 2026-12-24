import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Literata } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { SITE_AUTHOR, SITE_URL } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const literata = Literata({
  subsets: ["latin"],
  variable: "--font-literata",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0b09" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Master Inference: inference engineering, explained interactively",
    template: "%s · Master Inference",
  },
  description:
    "An interactive guide to inference engineering: how generative AI models are served in production, from attention kernels to multi-cloud capacity.",
  applicationName: "Master Inference",
  authors: [{ name: SITE_AUTHOR.name, url: SITE_AUTHOR.xUrl }],
  creator: SITE_AUTHOR.name,
  publisher: SITE_AUTHOR.name,
  alternates: {
    canonical: "/",
  },
  keywords: [
    "inference engineering",
    "LLM inference",
    "GPU inference",
    "KV cache",
    "speculative decoding",
    "quantization",
    "vLLM",
    "SGLang",
    "roofline model",
    "model serving",
  ],
  openGraph: {
    title: "Master Inference: inference engineering, explained interactively",
    description:
      "An interactive guide to inference engineering: how generative AI models are served in production, from attention kernels to multi-cloud capacity.",
    url: "/",
    siteName: "Master Inference",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    creator: SITE_AUTHOR.handle,
    title: "Master Inference: inference engineering, explained interactively",
    description:
      "An interactive guide to inference engineering: how generative AI models are served in production, from attention kernels to multi-cloud capacity.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased font-sans",
        inter.variable,
        literata.variable,
        geistMono.variable
      )}
    >
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
