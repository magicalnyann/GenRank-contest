import type { MetadataRoute } from "next";

import {
  BRAND_PAGES,
  CATEGORY_PAGES,
  QUESTION_PAGES,
} from "@/lib/genrank/pages";
import { loadWeek, newestDuel } from "@/lib/genrank/weekly";
import { SITE_URL } from "@/lib/site";

import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 사이트맵

   히든 스테이지는 넣지 않는다. 순위와 답변이 담긴 화면은
   GenRank 의 새 주간이 나온 날 바뀐 것으로 적는다.
======================================== */

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const duels = await loadWeek();
  const newest = newestDuel(duels)?.matchup.weekStart;

  const weekOf = (stageId: StageId) =>
    duels.find((duel) => duel.stage.id === stageId)?.matchup?.weekStart;

  const page = (
    path: string,
    options: {
      priority: number;
      week?: string;
      changeFrequency?: "daily" | "weekly" | "monthly";
      image?: string;
    }
  ): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: options.changeFrequency ?? "weekly",
    priority: options.priority,
    ...(options.week ? { lastModified: options.week } : {}),
    ...(options.image
      ? { images: [`${SITE_URL}/images/og/${options.image}.jpg`] }
      : {}),
  });

  return [
    page("", { priority: 1, week: newest, image: "default" }),
    page("/stages", { priority: 0.9, week: newest, image: "stages" }),

    ...duels.flatMap(({ stage }) => {
      const options = { week: weekOf(stage.id), image: `stage0${stage.id}` };

      return [
        page(`/stages/${stage.id}`, { priority: 0.9, ...options }),
        page(`/play/${stage.id}`, { priority: 0.8, ...options }),
      ];
    }),

    ...BRAND_PAGES.map(({ slug, stageId }) =>
      page(`/brands/${slug}`, {
        priority: 0.8,
        week: weekOf(stageId),
        image: `brands/${slug}`,
      })
    ),

    ...QUESTION_PAGES.map(({ slug, stageId }) =>
      page(`/questions/${slug}`, {
        priority: 0.8,
        week: weekOf(stageId),
        image: `questions/${slug}`,
      })
    ),

    ...CATEGORY_PAGES.map(({ key, stages }) =>
      page(`/categories/${key}`, {
        priority: 0.7,
        week: stages[0] && weekOf(stages[0].id),
        image: `categories/${key}`,
      })
    ),

    page("/ranking", { priority: 0.5, changeFrequency: "daily" }),
    page("/collection/endings", { priority: 0.3, changeFrequency: "monthly" }),
    page("/collection/taboos", { priority: 0.3, changeFrequency: "monthly" }),
  ];
}
