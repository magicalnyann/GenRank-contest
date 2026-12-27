import { normalStages } from "@/data/stages";

import { GENRANK_STAGE_SOURCES } from "./stages";

import type { Stage, StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 브랜드, 질문, 카테고리마다 있는 공개 페이지

   게임에 나오는 것만 만든다. 히든 스테이지는 넣지 않는다.
   이름과 질문은 데이터를 받지 못했을 때 쓰는 값이고, 받았으면 GenRank 의 값을 쓴다.
======================================== */

export type BrandSide = "current" | "target";

export interface BrandPage {
  slug: string;
  stageId: StageId;
  side: BrandSide;
}

const BRAND_SLUGS: Array<[StageId, current: string, target: string]> = [
  [1, "shin-ramyun", "jin-ramen"],
  [2, "bbq", "pelicana"],
  [3, "yupdduk", "gamtan"],
  [4, "chanel", "longchamp"],
  [5, "ps5", "xbox-series-x"],
  [6, "iphone", "galaxy"],
];

export const BRAND_PAGES: BrandPage[] = BRAND_SLUGS.flatMap(
  ([stageId, current, target]): BrandPage[] => [
    { slug: current, stageId, side: "current" },
    { slug: target, stageId, side: "target" },
  ]
);

export function brandPath(stageId: StageId, side: BrandSide): string | null {
  const page = BRAND_PAGES.find(
    (item) => item.stageId === stageId && item.side === side
  );

  return page ? `/brands/${page.slug}` : null;
}

/* ========================================
   측정 질문. 주소는 GenRank 의 질문 이름을 그대로 쓴다.
======================================== */

export interface QuestionPage {
  slug: string;
  text: string;
  stageId: StageId;
}

const QUESTION_TEXTS: Partial<Record<StageId, string>> = {
  1: "가장 맛있는 라면과 간편식은?",
  2: "치킨 프랜차이즈 순위 알려줘",
  3: "떡볶이 프랜차이즈 추천해 줘",
  4: "첫 명품백으로 많이 사는 브랜드 추천해 줘",
  5: "가족이 같이 하기 좋은 게임기 추천해 줘",
  6: "현재 가장 좋은 스마트폰은?",
};

export const QUESTION_PAGES: QuestionPage[] = normalStages.map((stage) => ({
  slug: GENRANK_STAGE_SOURCES[stage.id].questionSlug,
  text: QUESTION_TEXTS[stage.id] ?? stage.title,
  stageId: stage.id,
}));

export function questionPath(stageId: StageId): string | null {
  const page = QUESTION_PAGES.find((item) => item.stageId === stageId);

  return page ? `/questions/${page.slug}` : null;
}

/* ========================================
   카테고리. 한 카테고리에서 두 대결이 열리기도 한다. (외식 프랜차이즈)
======================================== */

export interface CategoryPage {
  key: string;
  name: string;
  stages: Stage[];
}

const CATEGORY_NAMES: Record<string, string> = {
  "products-food-instant": "라면 및 간편식",
  "services-restaurant-brands": "외식 프랜차이즈",
  "products-fashion-bags": "핸드백 및 지갑",
  "products-electronics-gaming": "게이밍 하드웨어",
  "products-electronics-phones": "스마트폰 및 태블릿",
};

export const CATEGORY_PAGES: CategoryPage[] = Object.entries(
  CATEGORY_NAMES
).map(([key, name]) => ({
  key,
  name,
  stages: normalStages.filter(
    (stage) => GENRANK_STAGE_SOURCES[stage.id].categoryKey === key
  ),
}));

export function categoryPath(stageId: StageId): string {
  return `/categories/${GENRANK_STAGE_SOURCES[stageId].categoryKey}`;
}
