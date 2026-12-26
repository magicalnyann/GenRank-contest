import type { MetadataRoute } from "next";

import { normalStages } from "@/data/stages";
import { SITE_URL } from "@/lib/site";

/* 히든 스테이지는 넣지 않는다. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, priority: 1 },
    { url: `${SITE_URL}/stages`, priority: 0.8 },

    /* GenRank 데이터가 주마다 바뀐다. */
    ...normalStages.map((stage) => ({
      url: `${SITE_URL}/stages/${stage.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.9,
      images: [`${SITE_URL}/images/og/stage0${stage.id}.jpg`],
    })),

    { url: `${SITE_URL}/ranking`, changeFrequency: "daily", priority: 0.5 },
  ];
}
