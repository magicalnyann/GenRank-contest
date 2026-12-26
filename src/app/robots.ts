import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",

      /* 게임 화면은 열기만 해도 AI 를 부르고, 결과 화면은 개인의 기록이다. */
      disallow: ["/api/", "/play/", "/result/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
