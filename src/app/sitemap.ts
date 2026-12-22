import type { MetadataRoute } from "next";
import { publicOrigin } from "./site";
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = publicOrigin(process.env);
  return origin ? [{ url: origin.href }] : [];
}
