import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://blackarena.gh"
  ).replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/shop", "/product/", "/about", "/contact"],
        disallow: ["/admin", "/api/", "/checkout", "/order/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

