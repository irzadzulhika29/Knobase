import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** Dashboard tidak dilarang di sini: mesin pencari harus bisa membukanya untuk membaca noindex. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/v1/"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
