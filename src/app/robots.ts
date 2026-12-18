import type { MetadataRoute } from "next";

// Demo: no indexar. En la Fase 4 (SEO) se abre y se agrega el sitemap.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
