import type { MetadataRoute } from "next";

/** Only the sign-in page is public; the app itself sits behind a session. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/$", "/sign-in"], disallow: ["/map", "/wells", "/detector", "/field", "/monitoring", "/impact", "/api/"] }],
    sitemap: undefined,
    host: "https://ch4nges.artoghrul.com",
  };
}
