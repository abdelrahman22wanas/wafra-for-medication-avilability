import type { MetadataRoute } from "next";

/** Search engines may list the public pages, not the signed-in areas. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/app", "/pharmacy", "/admin", "/role", "/verify"] } };
}
