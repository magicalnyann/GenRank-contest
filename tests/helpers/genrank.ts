import { GenRankError } from "@/lib/genrank/client";
import { GENRANK_STAGE_IDS, GENRANK_STAGE_SOURCES } from "@/lib/genrank/stages";

import type {
  GenRankClient,
  GenRankHistory,
  GenRankQuestionResult,
  GenRankQuota,
  GenRankRankings,
} from "@/lib/genrank/client";
import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { StageId } from "@/types/game";

/* ========================================
   테스트 공용: GenRank 응답과 가짜 클라이언트

   응답 형태는 실제 API(v2.13.1)에서 받은 것과 같다.
   STAGE 05 의 숫자는 2026-12-20 주의 실제 값이고, 나머지는 규칙으로 만든 값이다.
======================================== */

export const WEEK = "2026-12-20";
export const PREVIOUS_WEEK = "2026-12-13";
export const NEXT_WEEK = "2026-12-27";

const DAY_MS = 24 * 60 * 60 * 1000;

/* 주가 시작하는 시각 (일요일 00:00, 한국 시간) */
export function weekStartMs(week: string): number {
  return Date.parse(`${week}T00:00:00+09:00`);
}

export function weekBefore(week: string): string {
  return new Date(weekStartMs(week) + 9 * 60 * 60 * 1000 - 7 * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/* 한국어 지수의 AI 서비스 6곳. API 가 주는 순서 그대로다. */
export const PANEL = [
  { model_id: "anthropic/claude-haiku-5.5", name: "Claude Haiku 5.5", weight: 0.19 },
  { model_id: "google/gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", weight: 0.16 },
  { model_id: "openai/gpt-6-luna", name: "GPT-6 Luna", weight: 0.25 },
  { model_id: "serpapi/google-ai-overview", name: "Google AI Overviews", weight: 0.09 },
  { model_id: "serpapi/naver-ai-mode", name: "Naver AI Tab", weight: 0.08 },
  { model_id: "serpapi/naver-ai-overview", name: "Naver AI Briefing", weight: 0.23 },
];

const CATEGORY_NAMES: Record<string, { name: string; total: number }> = {
  "products-food-instant": { name: "라면 및 간편식", total: 441 },
  "services-restaurant-brands": { name: "외식 프랜차이즈", total: 236 },
  "products-fashion-bags": { name: "핸드백 및 지갑", total: 626 },
  "products-electronics-gaming": { name: "게이밍 하드웨어", total: 286 },
  "products-electronics-phones": { name: "스마트폰 및 태블릿", total: 306 },
  "orgs-sports": { name: "스포츠 조직", total: 87 },
};

const QUESTION_TEXTS: Record<StageId, string> = {
  1: "가장 맛있는 라면과 간편식은?",
  2: "치킨 프랜차이즈 순위 알려줘",
  3: "떡볶이 프랜차이즈 추천해 줘",
  4: "첫 명품백으로 많이 사는 브랜드 추천해 줘",
  5: "가족이 같이 하기 좋은 게임기 추천해 줘",
  6: "현재 가장 좋은 스마트폰은?",
  7: "프로야구에서 팬이 가장 많은 구단은 어디야?",
};

const ENTITY_NAMES: Record<StageId, { current: string; target: string }> = {
  1: { current: "농심 신라면", target: "오뚜기 진라면" },
  2: { current: "BBQ", target: "페리카나" },
  3: { current: "동대문 엽기떡볶이", target: "감탄떡볶이" },
  4: { current: "Chanel", target: "Longchamp" },
  5: { current: "플레이스테이션 5", target: "Xbox Series X" },
  6: { current: "애플 아이폰 18 프로 맥스", target: "삼성 갤럭시 S26 울트라" },
  7: { current: "롯데 자이언츠", target: "삼성 라이온즈" },
};

interface Standing {
  rank: number;
  score: number;
  previousRank: number | null;
}

/* 기준 주(WEEK)의 순위. 다른 주는 순위가 한 칸씩 밀린 것으로 만든다. */
const STANDINGS: Record<StageId, { current: Standing; target: Standing }> = {
  1: {
    current: { rank: 1, score: 118.7111, previousRank: 2 },
    target: { rank: 23, score: 28.6617, previousRank: 25 },
  },
  2: {
    current: { rank: 5, score: 87.5914, previousRank: 6 },
    target: { rank: 39, score: 28.5029, previousRank: 28 },
  },
  3: {
    current: { rank: 4, score: 89.4034, previousRank: 3 },
    target: { rank: 87, score: 6.8111, previousRank: 85 },
  },
  4: {
    current: { rank: 8, score: 73.9083, previousRank: 7 },
    target: { rank: 11, score: 57.4249, previousRank: 12 },
  },
  5: {
    current: { rank: 8, score: 41.1365, previousRank: 8 },
    target: { rank: 50, score: 9.0206, previousRank: 42 },
  },
  6: {
    current: { rank: 2, score: 100.6338, previousRank: 2 },
    target: { rank: 1, score: 183.1452, previousRank: 1 },
  },
  7: {
    current: { rank: 13, score: 43.3068, previousRank: 12 },
    target: { rank: 8, score: 69.0433, previousRank: 6 },
  },
};

function standingOf(
  stageId: StageId,
  side: "current" | "target",
  week: string
): Standing {
  const base = STANDINGS[stageId][side];

  if (week === WEEK) return base;

  /* 다른 주: 순위가 한 칸 내려가고 직전 순위가 기준 주의 순위다. */
  return { rank: base.rank + 1, score: base.score - 1, previousRank: base.rank };
}

/* STAGE 05 의 측정 질문 집계 (실제 값). [언급 횟수, 평균 순서] */
const STAGE5_CELLS: Record<
  "current" | "target",
  Record<string, [number, number | null]>
> = {
  current: {
    "anthropic/claude-haiku-5.5": [4, 5.25],
    "google/gemini-3.5-flash-lite": [3, 9],
    "openai/gpt-6-luna": [4, 5.25],
    "serpapi/google-ai-overview": [0, null],
    "serpapi/naver-ai-mode": [1, 1],
    "serpapi/naver-ai-overview": [2, 5],
  },
  target: {
    "anthropic/claude-haiku-5.5": [2, 5],
    "google/gemini-3.5-flash-lite": [0, null],
    "openai/gpt-6-luna": [0, null],
    "serpapi/google-ai-overview": [0, null],
    "serpapi/naver-ai-mode": [0, null],
    "serpapi/naver-ai-overview": [1, 5],
  },
};

/* 기준 주의 답변에서 언급된 순서 */
const STAGE5_LATEST: Record<"current" | "target", Record<string, number>> = {
  current: { "anthropic/claude-haiku-5.5": 6, "openai/gpt-6-luna": 6 },
  target: {},
};

/* 답변 원문(마크다운)과, 거기서 뽑아야 하는 STAGE 05 의 발췌 */
export function answerText(name: string): string {
  return [
    "**1순위는 스위치 2**예요. 가족이 함께 즐기기 좋아요.",
    "",
    `- **대안:** 화면이 중요하다면 *${name}*도 괜찮아요. ([example.com](https://example.com/a))`,
  ].join("\n");
}

export const STAGE5_QUOTE = "대안: 화면이 중요하다면 PS5도 괜찮아요.";

const CITATIONS = [
  { url: "https://example.com/a", domain: "example.com", title: "A", type: "other" },
  { url: "https://example.com/b", domain: "example.com", title: "B", type: "other" },
  { url: "https://news.example.org/1", domain: "news.example.org", title: null, type: "media" },
  { url: "javascript:alert(1)", domain: "bad.example", title: "X", type: "other" },
];

const OTHER_ENTITY = {
  id: "fa3942b9-8c0a-4f5c-b772-af45fc0e1d37",
  slug: "switch-2",
  name: "Switch 2",
};

export function stagesOfCategory(categoryKey: string): StageId[] {
  return GENRANK_STAGE_IDS.filter(
    (stageId) => GENRANK_STAGE_SOURCES[stageId].categoryKey === categoryKey
  );
}

/* GET /categories/{key}/rankings 응답 */
export function rankingsBody(
  categoryKey: string,
  week: string = WEEK,
  options: {
    /* 순위표 첫 장에서 빼는 항목 (100위 밖으로 밀려난 상황) */
    hidden?: ReadonlySet<string>;
  } = {}
) {
  const category = CATEGORY_NAMES[categoryKey];

  if (!category) throw new Error(`테스트에 없는 카테고리: ${categoryKey}`);

  const rows = stagesOfCategory(categoryKey).flatMap((stageId) =>
    (["current", "target"] as const).map((side) => {
      const ref = GENRANK_STAGE_SOURCES[stageId][side];
      const standing = standingOf(stageId, side, week);

      return {
        id: ref.id,
        slug: ref.slug,
        name: ENTITY_NAMES[stageId][side],
        rank: standing.rank,
        score: standing.score,
        previous_rank: standing.previousRank,
      };
    })
  );

  return {
    meta: { api_version: "v2", language: "ko", week_start: week },
    category: {
      key: categoryKey,
      name_ko: category.name,
      name_en: "English name",
      name_ja: null,
      level: 3,
      geo_mode: null,
    },
    week_start: week,
    previous_week: weekBefore(week),
    methodology_version: "7.2",
    total: category.total,
    offset: 0,
    rankings: rows
      .filter((row) => !options.hidden?.has(row.id))
      .sort((a, b) => a.rank - b.rank),
  };
}

/* GET /categories/{key}/history?entity=...&weeks=2&top=1 응답 */
export function historyBody(
  categoryKey: string,
  entityId: string,
  week: string = WEEK
) {
  const previous = weekBefore(week);

  for (const stageId of stagesOfCategory(categoryKey)) {
    for (const side of ["current", "target"] as const) {
      const ref = GENRANK_STAGE_SOURCES[stageId][side];

      if (ref.id !== entityId) continue;

      const now = standingOf(stageId, side, week);

      return {
        meta: { api_version: "v2", language: "ko", week_start: week },
        category: { key: categoryKey, name_ko: CATEGORY_NAMES[categoryKey]!.name },
        weeks: [
          { week_start: previous, methodology_version: "7.1" },
          { week_start: week, methodology_version: "7.2" },
        ],
        entities: [
          { ...OTHER_ENTITY, current_rank: 1 },
          {
            id: ref.id,
            slug: ref.slug,
            name: ENTITY_NAMES[stageId][side],
            current_rank: now.rank,
          },
        ],
        points: [
          { week_start: previous, entity_id: OTHER_ENTITY.id, rank: 1, score: 60 },
          ...(now.previousRank === null
            ? []
            : [
                {
                  week_start: previous,
                  entity_id: ref.id,
                  rank: now.previousRank,
                  score: now.score + 1,
                },
              ]),
          { week_start: week, entity_id: OTHER_ENTITY.id, rank: 1, score: 65 },
          { week_start: week, entity_id: ref.id, rank: now.rank, score: now.score },
        ],
      };
    }
  }

  throw new Error(`테스트에 없는 항목: ${entityId}`);
}

/* GET /questions/results 응답의 results 항목 하나 */
export function questionBody(stageId: StageId, week: string = WEEK) {
  const source = GENRANK_STAGE_SOURCES[stageId];
  const names = ENTITY_NAMES[stageId];

  const entities = [
    OTHER_ENTITY,
    { ...source.current, name: names.current },
    { ...source.target, name: names.target },
  ];

  const cellOf = (side: "current" | "target", modelId: string) =>
    stageId === 5
      ? STAGE5_CELLS[side][modelId]!
      : /* 나머지 스테이지: 현재 브랜드는 늘 1번째, 목표 브랜드는 절반만 4번째 */
        ((side === "current" ? [4, 1] : [2, 4]) as [number, number | null]);

  const latestOf = (side: "current" | "target", modelId: string) =>
    stageId === 5
      ? STAGE5_LATEST[side][modelId]
      : side === "current"
        ? 1
        : undefined;

  return {
    question: {
      id: `question-${stageId}`,
      slug: source.questionSlug,
      text: QUESTION_TEXTS[stageId],
      status: "active",
      replaced_by: null,
      region_id: null,
      intent: "best",
      topic: null,
      categories: [source.categoryKey],
    },
    week_start: week,
    methodology_version: "7.2",
    models: PANEL.map((model) => ({
      ...model,
      provider: model.model_id.split("/")[0],
      web_search: true,
      collection: "api",
    })),
    responses: PANEL.map((model) => ({
      model_id: model.model_id,
      measured_at: `${weekBefore(week)}T15:37:42.825+00:00`,
      week_start: week,
      route: "direct",
      search_location: null,
      response_text: answerText(source.current.names[0]!),
      entities: [
        { ...OTHER_ENTITY, rank: 1, role: "answer" },
        ...(["current", "target"] as const).flatMap((side) => {
          const rank = latestOf(side, model.model_id);

          return rank === undefined
            ? []
            : [{ ...source[side], name: names[side], rank, role: "answer" }];
        }),
      ],
      citations: CITATIONS,
      status: "ok",
    })),
    cells_4w: {
      from_week: weekBefore(weekBefore(weekBefore(week))),
      to_week: week,
      cells: PANEL.flatMap((model) => [
        {
          entity_id: OTHER_ENTITY.id,
          model_id: model.model_id,
          trials: 4,
          mentions: 4,
          mean_rank: 1,
          cited: null,
        },
        ...(["current", "target"] as const).map((side) => {
          const [mentions, meanRank] = cellOf(side, model.model_id);

          return {
            entity_id: source[side].id,
            model_id: model.model_id,
            trials: 4,
            mentions,
            mean_rank: meanRank,
            cited: null,
          };
        }),
      ]),
    },
    entities,
  };
}

/* GET /runs 응답 */
export function runsBody(completedWeek: string | null, runningWeek?: string) {
  const run = (week: string, status: string) => ({
    id: `run-${week}`,
    week_start: week,
    scope: "national",
    language: "ko",
    trigger_type: "scheduled",
    status,
    questions_total: 2938,
    questions_completed: status === "completed" ? 2938 : 120,
    started_at: `${week}T00:10:00+09:00`,
    completed_at: status === "completed" ? `${week}T01:32:00+09:00` : null,
  });

  return {
    meta: { api_version: "v2", language: "ko" },
    runs: [
      ...(runningWeek ? [run(runningWeek, "running")] : []),
      ...(completedWeek
        ? [run(completedWeek, "completed"), run(weekBefore(completedWeek), "completed")]
        : []),
    ],
  };
}

/* ========================================
   가짜 클라이언트
======================================== */

export function rateLimited(retryAfterMs = 30_000): GenRankError {
  return new GenRankError({
    kind: "http",
    status: 429,
    code: "RATE_LIMITED",
    retryAfterMs,
    message: "GenRank: 429 RATE_LIMITED",
  });
}

export function notFound(): GenRankError {
  return new GenRankError({
    kind: "http",
    status: 404,
    code: "NOT_FOUND",
    message: "GenRank: 404 NOT_FOUND",
  });
}

export class FakeGenRank implements GenRankClient {
  /* 측정이 끝난 가장 최근 주 */
  latestWeek: string | null = WEEK;

  /* 호출 기록. 예: "runs", "questions:slug-a,slug-b", "rankings:key:2026-12-20" */
  readonly calls: string[] = [];

  /* 순위표 첫 장에 나오지 않는 항목의 id */
  readonly hidden = new Set<string>();

  /* GenRank 에서 사라진 항목의 id (기록 조회가 404) */
  readonly gone = new Set<string>();

  /* 측정 질문의 가장 최근 결과가 속한 주. 기본은 latestWeek */
  questionWeek: string | null = null;

  quotaValue: GenRankQuota | null = null;

  /* 호출 직전에 실행한다. 오류를 던지면 그 호출이 실패한다. */
  before: (call: string) => void | Promise<void> = () => {};

  private async record(call: string) {
    this.calls.push(call);

    await this.before(call);
  }

  countOf(prefix: string): number {
    return this.calls.filter((call) => call.startsWith(prefix)).length;
  }

  async latestCompletedWeek(): Promise<string | null> {
    await this.record("runs");

    return this.latestWeek;
  }

  async categoryRankings(
    categoryKey: string,
    options: { week?: string } = {}
  ): Promise<GenRankRankings> {
    await this.record(`rankings:${categoryKey}:${options.week ?? ""}`);

    return rankingsBody(categoryKey, options.week ?? this.latestWeek ?? WEEK, {
      hidden: this.hidden,
    });
  }

  async categoryHistory(
    categoryKey: string,
    entityId: string
  ): Promise<GenRankHistory> {
    await this.record(`history:${categoryKey}:${entityId}`);

    if (this.gone.has(entityId)) throw notFound();

    return historyBody(categoryKey, entityId, this.latestWeek ?? WEEK);
  }

  async questionResults(slugs: string[]): Promise<GenRankQuestionResult[]> {
    await this.record(`questions:${slugs.join(",")}`);

    const week = this.questionWeek ?? this.latestWeek ?? WEEK;

    return GENRANK_STAGE_IDS.filter((stageId) =>
      slugs.includes(GENRANK_STAGE_SOURCES[stageId].questionSlug)
    ).map((stageId) => questionBody(stageId, week));
  }

  quota(): GenRankQuota | null {
    return this.quotaValue;
  }
}

export function quotaOf(overrides: Partial<GenRankQuota> = {}): GenRankQuota {
  return {
    minuteLimit: 30,
    minuteRemaining: 29,
    minuteResetAt: null,
    dayLimit: 1000,
    dayRemaining: 900,
    monthLimit: 10000,
    monthRemaining: 9000,
    ...overrides,
  };
}

/* ========================================
   완성된 스냅샷 (STAGE 05, 2026-12-20 주의 실제 값)
======================================== */

export function stage5Snapshot(
  overrides: Partial<GenRankStageSnapshot> = {}
): GenRankStageSnapshot {
  const source = GENRANK_STAGE_SOURCES[5];

  const answers = (side: "current" | "target") =>
    [...PANEL]
      .sort((a, b) => b.weight - a.weight)
      .map((model) => {
        const [mentions, meanRank] = STAGE5_CELLS[side][model.model_id]!;

        return {
          modelId: model.model_id,
          name: model.name,
          trials: 4,
          mentions,
          meanRank,
          latestRank: STAGE5_LATEST[side][model.model_id] ?? null,
        };
      });

  return {
    stageId: 5,
    weekStart: WEEK,
    methodologyVersion: "7.2",
    fetchedAt: "2026-12-23T03:00:00.000Z",
    category: {
      key: "products-electronics-gaming",
      name: "게이밍 하드웨어",
      total: 286,
    },
    question: {
      slug: source.questionSlug,
      text: QUESTION_TEXTS[5],
      fromWeek: "2026-11-29",
      toWeek: WEEK,
    },
    current: {
      entityId: source.current.id,
      slug: source.current.slug,
      name: "플레이스테이션 5",
      rank: 8,
      score: 41.1365,
      previousRank: 8,
      answers: answers("current"),
    },
    target: {
      entityId: source.target.id,
      slug: source.target.slug,
      name: "Xbox Series X",
      rank: 50,
      score: 9.0206,
      previousRank: 42,
      answers: answers("target"),
    },
    evidence: [...PANEL]
      .sort((a, b) => b.weight - a.weight)
      .map((model) => ({
        modelId: model.model_id,
        name: model.name,
        currentQuote:
          model.model_id in STAGE5_LATEST.current ? STAGE5_QUOTE : null,
        targetQuote: null,

        /* 같은 사이트는 한 번만, 링크로 쓸 수 없는 주소는 뺀다. */
        sourceCount: 3,
        sources: [
          { title: "A", domain: "example.com", url: "https://example.com/a" },
          {
            title: "news.example.org",
            domain: "news.example.org",
            url: "https://news.example.org/1",
          },
        ],
      })),
    ...overrides,
  };
}

/* 같은 답변 집계를 다른 스테이지의 브랜드로 옮긴 스냅샷 */
export function snapshotOf(stageId: StageId): GenRankStageSnapshot {
  const source = GENRANK_STAGE_SOURCES[stageId];
  const base = stage5Snapshot();

  return {
    ...base,
    stageId,
    category: { ...base.category, key: source.categoryKey },
    question: { ...base.question!, slug: source.questionSlug },
    current: {
      ...base.current,
      entityId: source.current.id,
      slug: source.current.slug,
      name: ENTITY_NAMES[stageId].current,
    },
    target: {
      ...base.target,
      entityId: source.target.id,
      slug: source.target.slug,
      name: ENTITY_NAMES[stageId].target,
    },
  };
}
