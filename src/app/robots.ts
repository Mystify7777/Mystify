import type { MetadataRoute } from "next";
import { publicOrigin } from "./site";
export default function robots(): MetadataRoute.Robots {
  const origin = publicOrigin(process.env);
  return origin
    ? {
        rules: { userAgent: "*", allow: "/", disallow: "/api/" },
        sitemap: new URL("/sitemap.xml", origin).href,
      }
    : { rules: { userAgent: "*", disallow: "/" } };
}
