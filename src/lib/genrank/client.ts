import "server-only";

import { z } from "zod";

/* ========================================
   최애뺏기! - GenRank.com API 클라이언트

   문서: https://www.genrank.com/data/api (API v2)

   - 모든 요청은 GET 이고 Authorization: Bearer <키> 와 language 가 필요하다.
   - 키는 서버에서만 쓴다. GenRank 는 CORS 를 열어 두지 않는다.
   - GenRank 는 요청의 경로와 쿼리를 기록하므로
     플레이어의 입력이나 개인 정보를 쿼리에 넣지 않는다.
   - 한도(분·일·월)는 응답 헤더로 알려 준다. quota() 로 마지막 값을 볼 수 있다.

   게임이 쓰는 경로만 구현한다.
     GET /runs                         측정이 끝난 주 확인
     GET /categories/{key}/rankings    카테고리 순위와 점수
     GET /categories/{key}/history     순위표 첫 장에 없는 항목의 순위
     GET /questions/results            측정 질문에 대한 AI 서비스별 답변
======================================== */

export const GENRANK_API_URL = "https://www.genrank.com/api/v2";

/* 한국어 지수만 쓴다. 주 단위로 갱신된다. */
const LANGUAGE = "ko";

const DEFAULT_TIMEOUT_MS = 8_000;

/* 순위표 한 장의 크기 (API 최댓값) */
export const RANKINGS_PAGE_SIZE = 100;

/* ========================================
   오류
======================================== */

export type GenRankErrorKind =
  /* GenRank 가 오류 응답을 보냈다. status 와 code 가 채워진다. */
  | "http"
  /* 응답을 받지 못했다. (시간 초과, 연결 실패) */
  | "network"
  /* 응답 형식이 예상과 다르다. */
  | "invalid";

export class GenRankError extends Error {
  readonly kind: GenRankErrorKind;

  readonly status: number | null;

  /* GenRank 의 오류 코드. 예: RATE_LIMITED, QUOTA_EXCEEDED, NOT_FOUND */
  readonly code: string;

  /* 429, 503 일 때 다시 시도하기까지 기다려야 하는 시간 */
  readonly retryAfterMs: number | null;

  constructor(options: {
    kind: GenRankErrorKind;
    code: string;
    message: string;
    status?: number;
    retryAfterMs?: number | null;
    cause?: unknown;
  }) {
    super(options.message, { cause: options.cause });

    this.name = "GenRankError";
    this.kind = options.kind;
    this.code = options.code;
    this.status = options.status ?? null;
    this.retryAfterMs = options.retryAfterMs ?? null;
  }
}

/* ========================================
   한도
======================================== */

export interface GenRankQuota {
  minuteLimit: number | null;
  minuteRemaining: number | null;

  /* 분당 한도가 다시 채워지는 시각 (밀리초) */
  minuteResetAt: number | null;

  dayLimit: number | null;
  dayRemaining: number | null;
  monthLimit: number | null;
  monthRemaining: number | null;
}

function readNumber(headers: Headers, name: string): number | null {
  const raw = headers.get(name);

  if (raw === null || raw.trim() === "") return null;

  const value = Number(raw);

  return Number.isFinite(value) ? value : null;
}

function readQuota(headers: Headers): GenRankQuota | null {
  const minuteRemaining = readNumber(headers, "x-ratelimit-remaining");
  const dayRemaining = readNumber(headers, "x-quota-remaining");

  if (minuteRemaining === null && dayRemaining === null) return null;

  const reset = readNumber(headers, "x-ratelimit-reset");

  return {
    minuteLimit: readNumber(headers, "x-ratelimit-limit"),
    minuteRemaining,
    minuteResetAt: reset === null ? null : reset * 1000,
    dayLimit: readNumber(headers, "x-quota-limit"),
    dayRemaining,
    monthLimit: readNumber(headers, "x-quota-month-limit"),
    monthRemaining: readNumber(headers, "x-quota-month-remaining"),
  };
}

/* ========================================
   응답 형식

   게임이 쓰는 값만 검증하고 나머지는 버린다.
   AI 답변 원문은 브랜드가 나온 문장만 옮기고 보관하지 않는다. (excerpt.ts)

   GenRank 의 OpenAPI 명세(/api/v2/openapi.json)에서 null 이 될 수 있는 값은
   여기서도 null 을 받는다. 항목 하나의 값이 비었다고 응답 전체를 버리지 않는다.
======================================== */

const week = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const entity = z.object({
  id: z.string().min(1),
  slug: z.string().nullish(),
  name: z.string(),
});

const runsSchema = z.object({
  runs: z.array(
    z.object({
      week_start: week,
      status: z.string(),
      scope: z.string().nullish(),
      language: z.string().nullish(),
    })
  ),
});

const rankingsSchema = z.object({
  category: z.object({
    key: z.string().min(1),
    name_ko: z.string().nullish(),
    name_en: z.string().nullish(),
  }),

  /* 측정된 주가 없으면 null 이다. 그런 응답은 쓸 수 없으므로 오류로 본다. */
  week_start: week,
  previous_week: week.nullish(),
  methodology_version: z.string().nullish(),
  total: z.number().int().nonnegative(),
  rankings: z.array(
    entity.extend({
      rank: z.number().int().positive(),
      score: z.number().nullish(),
      previous_rank: z.number().int().positive().nullish(),
    })
  ),
});

const historySchema = z.object({
  weeks: z.array(
    z.object({
      week_start: week,
      methodology_version: z.string().nullish(),
    })
  ),
  entities: z.array(entity),
  points: z.array(
    z.object({
      week_start: week,
      entity_id: z.string().min(1),
      rank: z.number().int().positive(),
      score: z.number().nullish(),
    })
  ),
});

const questionResultSchema = z.object({
  question: z.object({
    slug: z.string().min(1),
    text: z.string().min(1),
  }),

  /* 아직 측정된 적이 없는 질문은 null 이다. */
  week_start: week.nullish(),
  methodology_version: z.string().nullish(),
  models: z.array(
    z.object({
      model_id: z.string().min(1),
      name: z.string(),
      weight: z.number().nullish(),
    })
  ),
  responses: z.array(
    z.object({
      model_id: z.string().min(1),
      entities: z.array(
        z.object({
          id: z.string().min(1),
          rank: z.number().nullish(),
        })
      ),
      response_text: z.string().nullish(),
      citations: z
        .array(
          z.object({
            url: z.string(),
            domain: z.string(),
            title: z.string().nullish(),
          })
        )
        .nullish(),
    })
  ),
  cells_4w: z.object({
    from_week: week.nullish(),
    to_week: week.nullish(),
    cells: z.array(
      z.object({
        entity_id: z.string().min(1),
        model_id: z.string().min(1),
        trials: z.number().int().nonnegative(),
        mentions: z.number().int().nonnegative(),
        mean_rank: z.number().nullish(),
      })
    ),
  }),
  entities: z.array(entity),
});

/* 질문 하나의 형식이 어긋나도 나머지 질문은 쓸 수 있게, 항목은 따로 검증한다. */
const bulkResultsSchema = z.object({
  results: z.array(z.unknown()),
});

const errorSchema = z.object({
  error: z.string().optional(),
  code: z.string().optional(),
  retry_after_seconds: z.number().optional(),
});

export type GenRankRankings = z.infer<typeof rankingsSchema>;
export type GenRankHistory = z.infer<typeof historySchema>;
export type GenRankQuestionResult = z.infer<typeof questionResultSchema>;

/* ========================================
   클라이언트
======================================== */

export interface GenRankClientConfig {
  apiKey: string;
  baseUrl?: string;
  timeoutMs?: number;

  /* 테스트에서 바꿔 끼운다. */
  fetch?: typeof fetch;
}

export interface GenRankClient {
  /* 측정이 끝나 숫자가 확정된 가장 최근 주. 없으면 null */
  latestCompletedWeek(): Promise<string | null>;

  /* 카테고리 순위표의 첫 장(100위까지). week 를 주지 않으면 가장 최근 주 */
  categoryRankings(
    categoryKey: string,
    options?: { week?: string }
  ): Promise<GenRankRankings>;

  /* 한 항목의 최근 두 주 순위와 점수. 순위표 첫 장에 없는 항목에 쓴다. */
  categoryHistory(
    categoryKey: string,
    entityId: string
  ): Promise<GenRankHistory>;

  /* 측정 질문들의 가장 최근 결과. 한 번의 요청으로 최대 50개까지 읽는다.
     하루·한 달 한도에서는 질문 수만큼 차감된다. */
  questionResults(slugs: string[]): Promise<GenRankQuestionResult[]>;

  /* 마지막 응답이 알려 준 한도. 아직 응답을 받지 못했으면 null */
  quota(): GenRankQuota | null;
}

function retryAfterMs(response: Response, body: unknown): number | null {
  const header = readNumber(response.headers, "retry-after");

  if (header !== null && header >= 0) return header * 1000;

  const parsed = errorSchema.safeParse(body);
  const seconds = parsed.success ? parsed.data.retry_after_seconds : undefined;

  return seconds !== undefined && seconds >= 0 ? seconds * 1000 : null;
}

export function createGenRankClient(config: GenRankClientConfig): GenRankClient {
  const baseUrl = (config.baseUrl ?? GENRANK_API_URL).replace(/\/+$/, "");
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  let lastQuota: GenRankQuota | null = null;

  async function request<T>(
    path: string,
    params: Record<string, string | number | undefined>,
    schema: z.ZodType<T>
  ): Promise<T> {
    const url = new URL(`${baseUrl}${path}`);

    url.searchParams.set("language", LANGUAGE);

    for (const [name, value] of Object.entries(params)) {
      if (value !== undefined) url.searchParams.set(name, String(value));
    }

    let response: Response;

    try {
      /* 전역 fetch 는 부르는 시점의 것을 쓴다. */
      response = await (config.fetch ?? fetch)(url.href, {
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (cause) {
      const timedOut =
        cause instanceof Error &&
        (cause.name === "TimeoutError" || cause.name === "AbortError");

      throw new GenRankError({
        kind: "network",
        code: timedOut ? "TIMEOUT" : "NETWORK",
        message: `GenRank ${path}: 응답을 받지 못했습니다.`,
        cause,
      });
    }

    lastQuota = readQuota(response.headers) ?? lastQuota;

    let body: unknown;

    try {
      body = await response.json();
    } catch {
      body = undefined;
    }

    if (!response.ok) {
      const parsed = errorSchema.safeParse(body);
      const code = (parsed.success && parsed.data.code) || "HTTP_ERROR";
      const detail = (parsed.success && parsed.data.error) || "";

      throw new GenRankError({
        kind: "http",
        status: response.status,
        code,
        retryAfterMs: retryAfterMs(response, body),
        message: `GenRank ${path}: ${response.status} ${code}${
          detail ? ` (${detail.slice(0, 200)})` : ""
        }`,
      });
    }

    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      throw new GenRankError({
        kind: "invalid",
        status: response.status,
        code: "INVALID_RESPONSE",
        message: `GenRank ${path}: 응답 형식이 예상과 다릅니다.`,
        cause: parsed.error,
      });
    }

    return parsed.data;
  }

  return {
    async latestCompletedWeek() {
      const { runs } = await request(
        "/runs",
        { scope: "national", weeks: 4 },
        runsSchema
      );

      const weeks = runs
        .filter(
          (run) =>
            run.status === "completed" &&
            (run.scope ?? "national") === "national" &&
            (run.language ?? LANGUAGE) === LANGUAGE
        )
        .map((run) => run.week_start)
        .sort();

      return weeks.at(-1) ?? null;
    },

    categoryRankings(categoryKey, options = {}) {
      return request(
        `/categories/${encodeURIComponent(categoryKey)}/rankings`,
        { week: options.week, limit: RANKINGS_PAGE_SIZE },
        rankingsSchema
      );
    },

    categoryHistory(categoryKey, entityId) {
      return request(
        `/categories/${encodeURIComponent(categoryKey)}/history`,
        { entity: entityId, weeks: 2, top: 1 },
        historySchema
      );
    },

    async questionResults(slugs) {
      if (slugs.length === 0) return [];

      const { results } = await request(
        "/questions/results",
        { slugs: slugs.join(",") },
        bulkResultsSchema
      );

      return results.flatMap((item) => {
        const parsed = questionResultSchema.safeParse(item);

        return parsed.success ? [parsed.data] : [];
      });
    },

    quota() {
      return lastQuota;
    },
  };
}
