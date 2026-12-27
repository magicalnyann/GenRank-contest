import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

/* 내부 API 만 막는다. 결과 화면은 개인의 기록이라 화면에 noindex 를 적어 두었고,
   검색 로봇이 그 표시를 읽을 수 있도록 여기서는 막지 않는다. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
