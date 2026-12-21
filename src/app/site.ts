import type { Metadata } from "next";

export function publicOrigin(env: Record<string, string | undefined>) {
  if (env.VERCEL_ENV && env.VERCEL_ENV !== "production") return undefined;
  const host = env.VERCEL_PROJECT_PRODUCTION_URL;
  const raw =
    env.SITE_URL?.trim() ||
    (env.VERCEL_ENV === "production" && host ? "https://" + host : undefined);
  if (!raw) return undefined;
  const url = new URL(raw);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  )
    throw new Error("Set SITE_URL to the public HTTPS origin.");
  return url;
}

export const siteTitle =
  "Aryan Kumar · Software Engineer | Mystify Observatory";
export const description =
  "Explore Aryan Kumar’s software projects, engineering decisions and case studies, including AquaVeda, HaloTask Pro, CyberShield and StockSphere.";
export function homeMetadata(origin: URL | undefined): Metadata {
  if (!origin) return { robots: { index: false, follow: false } };
  const image = {
    url: new URL("/share", origin),
    width: 1200,
    height: 630,
    alt: "Aryan Kumar, Software Engineer · Mystify Observatory",
  };
  return {
    metadataBase: origin,
    alternates: { canonical: origin },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName: "Mystify Observatory",
      url: origin,
      title: siteTitle,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: siteTitle,
      description,
      images: [image],
    },
  };
}
