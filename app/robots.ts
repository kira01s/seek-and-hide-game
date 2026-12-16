import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// paginile care cer cont nu au ce cauta in motoarele de cautare
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/play", "/personaj", "/dosar", "/cont", "/reset", "/auth/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
