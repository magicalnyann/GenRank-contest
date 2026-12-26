import { describe, expect, it } from "vitest";

import { createGenRankClient, GenRankError } from "@/lib/genrank/client";

import {
  answerText,
  historyBody,
  questionBody,
  rankingsBody,
  runsBody,
  WEEK,
} from "../helpers/genrank";

/* ========================================
   GenRank API 클라이언트

   실제 서버 대신 fetch 를 바꿔 끼워 요청과 응답 처리를 확인한다.
======================================== */

const API_KEY = "grk_test_secret_value";

interface Sent {
  url: URL;
  headers: Headers;
  init: RequestInit;
}

function json(
  body: unknown,
  init: { status?: number; headers?: Record<string, string> } = {}
): Response {
  return Response.json(body, {
    status: init.status ?? 200,
    headers: init.headers,
  });
}

function setup(
  respond: (sent: Sent) => Response | Promise<Response>,
  options: { timeoutMs?: number } = {}
) {
  const sent: Sent[] = [];

  const client = createGenRankClient({
    apiKey: API_KEY,
    ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
    fetch: (async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const request: Sent = {
        url: new URL(String(input)),
        headers: new Headers(init.headers),
        init,
      };

      sent.push(request);

      return respond(request);
    }) as typeof fetch,
  });

  return { client, sent };
}

async function errorOf(promise: Promise<unknown>): Promise<GenRankError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(GenRankError);

    return error as GenRankError;
  }

  throw new Error("오류가 발생해야 합니다.");
}

describe("요청", () => {
  it("키는 Authorization 헤더로만 보내고 language=ko 를 붙인다", async () => {
    const { client, sent } = setup(() =>
      json(rankingsBody("products-electronics-gaming"))
    );

    await client.categoryRankings("products-electronics-gaming", { week: WEEK });

    const [request] = sent;

    expect(request!.url.origin + request!.url.pathname).toBe(
      "https://www.genrank.com/api/v2/categories/products-electronics-gaming/rankings"
    );
    expect(Object.fromEntries(request!.url.searchParams)).toEqual({
      language: "ko",
      week: WEEK,
      limit: "100",
    });
    expect(request!.headers.get("authorization")).toBe(`Bearer ${API_KEY}`);
    expect(request!.url.href).not.toContain(API_KEY);
    expect(request!.init.method ?? "GET").toBe("GET");
    expect(request!.init.cache).toBe("no-store");
  });

  it("week 를 주지 않으면 쿼리에 넣지 않는다", async () => {
    const { client, sent } = setup(() => json(rankingsBody("orgs-sports")));

    await client.categoryRankings("orgs-sports");

    expect(sent[0]!.url.searchParams.has("week")).toBe(false);
  });

  it("여러 질문을 요청 한 번으로 읽는다", async () => {
    const { client, sent } = setup(() =>
      json({ results: [questionBody(2), questionBody(3)], missing: [] })
    );

    const results = await client.questionResults([
      "restaurant-brands-best-general",
      "restaurant-brands-best-general-4",
    ]);

    expect(sent).toHaveLength(1);
    expect(sent[0]!.url.pathname).toBe("/api/v2/questions/results");
    expect(sent[0]!.url.searchParams.get("slugs")).toBe(
      "restaurant-brands-best-general,restaurant-brands-best-general-4"
    );
    expect(results.map((item) => item.question.text)).toEqual([
      "치킨 프랜차이즈 순위 알려줘",
      "떡볶이 프랜차이즈 추천해 줘",
    ]);
  });

  it("읽을 질문이 없으면 요청하지 않는다", async () => {
    const { client, sent } = setup(() => json({ results: [] }));

    expect(await client.questionResults([])).toEqual([]);
    expect(sent).toHaveLength(0);
  });

  it("순위표에 없는 항목은 최근 두 주의 기록으로 읽는다", async () => {
    const entityId = "0bf8d9a3-dbc6-4496-94cc-6bbf5f36e9c0";

    const { client, sent } = setup(() =>
      json(historyBody("products-electronics-gaming", entityId))
    );

    const history = await client.categoryHistory(
      "products-electronics-gaming",
      entityId
    );

    expect(Object.fromEntries(sent[0]!.url.searchParams)).toEqual({
      language: "ko",
      entity: entityId,
      weeks: "2",
      top: "1",
    });
    expect(history.points).toContainEqual({
      week_start: WEEK,
      entity_id: entityId,
      rank: 50,
      score: 9.0206,
    });
  });
});

describe("응답", () => {
  it("브랜드 순서, 답변 원문, 인용 출처에서 쓰는 값만 남긴다", async () => {
    const { client } = setup(() => json({ results: [questionBody(5)] }));

    const [result] = await client.questionResults([
      "electronics-gaming-best-general-2",
    ]);

    expect(result!.responses[0]).toEqual({
      model_id: "anthropic/claude-haiku-5.5",
      entities: [
        { id: "fa3942b9-8c0a-4f5c-b772-af45fc0e1d37", rank: 1 },
        { id: "b78aa416-7b6c-4e0e-8020-14f049f48ccf", rank: 6 },
      ],
      response_text: answerText("PS5"),
      citations: [
        { url: "https://example.com/a", domain: "example.com", title: "A" },
        { url: "https://example.com/b", domain: "example.com", title: "B" },
        {
          url: "https://news.example.org/1",
          domain: "news.example.org",
          title: null,
        },
        { url: "javascript:alert(1)", domain: "bad.example", title: "X" },
      ],
    });
  });

  it("답변 원문이나 인용 출처가 없는 결과도 받는다", async () => {
    const body = questionBody(5);

    const { client } = setup(() =>
      json({
        results: [
          {
            ...body,
            responses: body.responses.map((item, index) => ({
              model_id: item.model_id,
              entities: item.entities,
              ...(index === 0 ? { response_text: null, citations: null } : {}),
            })),
          },
        ],
      })
    );

    const [result] = await client.questionResults([
      "electronics-gaming-best-general-2",
    ]);

    expect(result!.responses).toHaveLength(6);
    expect(result!.responses[0]!.response_text ?? null).toBeNull();
    expect(result!.responses[1]!.citations ?? null).toBeNull();
  });

  it("GenRank 명세에서 비어 있을 수 있는 값은 비어 있어도 받는다", async () => {
    const body = rankingsBody("products-electronics-gaming");

    const { client } = setup(() =>
      json({
        ...body,
        category: { ...body.category, name_ko: null },
        previous_week: null,
        methodology_version: null,
        rankings: [
          /* 다른 브랜드의 slug, 점수, 지난주 순위가 비어 있는 경우 */
          {
            id: "00000000-0000-4000-8000-00000000000a",
            slug: null,
            name: "이름만 있는 항목",
            rank: 1,
            score: null,
            previous_rank: null,
          },
          ...body.rankings,
        ],
      })
    );

    const rankings = await client.categoryRankings("products-electronics-gaming");

    expect(rankings.rankings).toHaveLength(3);
    expect(rankings.rankings[0]).toMatchObject({ slug: null, score: null });
    expect(rankings.category).toEqual({
      key: "products-electronics-gaming",
      name_ko: null,
      name_en: "English name",
    });
  });

  it("질문 하나의 형식이 어긋나도 나머지 질문은 돌려준다", async () => {
    const { client } = setup(() =>
      json({
        results: [
          questionBody(2),
          { question: { slug: "broken-question" } },

          /* 아직 측정된 적이 없는 질문 */
          {
            ...questionBody(3),
            week_start: null,
            methodology_version: null,
            cells_4w: { from_week: null, to_week: null, cells: [] },
          },
        ],
        missing: ["retired-question"],
      })
    );

    const results = await client.questionResults(["a", "b", "c", "d"]);

    expect(results.map((item) => [item.question.slug, item.week_start])).toEqual([
      ["restaurant-brands-best-general", WEEK],
      ["restaurant-brands-best-general-4", null],
    ]);
  });

  it("측정이 끝난 가장 최근 주를 고른다", async () => {
    const { client, sent } = setup(() =>
      json(runsBody("2026-12-20", "2026-12-27"))
    );

    /* 2026-12-27 주는 아직 측정 중이다. */
    expect(await client.latestCompletedWeek()).toBe("2026-12-20");
    expect(Object.fromEntries(sent[0]!.url.searchParams)).toEqual({
      language: "ko",
      scope: "national",
      weeks: "4",
    });
  });

  it("측정이 끝난 주가 없으면 null 이다", async () => {
    const { client } = setup(() => json(runsBody(null, "2026-12-27")));

    expect(await client.latestCompletedWeek()).toBeNull();
  });

  it("형식이 다른 응답은 오류로 처리한다", async () => {
    const { client } = setup(() => json({ rankings: "없음" }));

    const error = await errorOf(client.categoryRankings("orgs-sports"));

    expect(error.kind).toBe("invalid");
    expect(error.code).toBe("INVALID_RESPONSE");
  });

  it("JSON 이 아닌 응답도 오류로 처리한다", async () => {
    const { client } = setup(
      () => new Response("<html>Security Checkpoint</html>", { status: 200 })
    );

    expect((await errorOf(client.latestCompletedWeek())).kind).toBe("invalid");
  });
});

describe("오류", () => {
  it("GenRank 의 오류 코드와 기다릴 시간을 전달한다", async () => {
    const { client } = setup(() =>
      json(
        {
          error: "Too many requests this minute: this key allows 10 a minute.",
          code: "RATE_LIMITED",
          retry_after_seconds: 23,
        },
        { status: 429, headers: { "Retry-After": "23" } }
      )
    );

    const error = await errorOf(client.latestCompletedWeek());

    expect(error).toMatchObject({
      kind: "http",
      status: 429,
      code: "RATE_LIMITED",
      retryAfterMs: 23_000,
    });
  });

  it("Retry-After 헤더가 없으면 본문의 값을 쓴다", async () => {
    const { client } = setup(() =>
      json(
        { error: "quota", code: "QUOTA_EXCEEDED", retry_after_seconds: 3600 },
        { status: 429 }
      )
    );

    const error = await errorOf(client.latestCompletedWeek());

    expect(error.code).toBe("QUOTA_EXCEEDED");
    expect(error.retryAfterMs).toBe(3_600_000);
  });

  it("없는 카테고리나 측정되지 않은 주는 404 로 구분한다", async () => {
    const { client } = setup(() =>
      json(
        { error: "Nothing was measured for that week", code: "WEEK_NOT_MEASURED" },
        { status: 404 }
      )
    );

    const error = await errorOf(
      client.categoryRankings("orgs-sports", { week: "2020-01-05" })
    );

    expect(error).toMatchObject({ status: 404, code: "WEEK_NOT_MEASURED" });
    expect(error.retryAfterMs).toBeNull();
  });

  it("본문이 JSON 이 아닌 오류도 상태 코드를 남긴다", async () => {
    const { client } = setup(
      () => new Response("Bad Gateway", { status: 502 })
    );

    expect(await errorOf(client.latestCompletedWeek())).toMatchObject({
      kind: "http",
      status: 502,
      code: "HTTP_ERROR",
    });
  });

  it("연결에 실패하면 network 오류다", async () => {
    const { client } = setup(() => {
      throw new TypeError("fetch failed");
    });

    expect(await errorOf(client.latestCompletedWeek())).toMatchObject({
      kind: "network",
      code: "NETWORK",
      status: null,
    });
  });

  it("정해진 시간 안에 응답이 없으면 끊는다", async () => {
    const { client } = setup(
      ({ init }) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(init.signal!.reason)
          );
        }),
      { timeoutMs: 20 }
    );

    expect(await errorOf(client.latestCompletedWeek())).toMatchObject({
      kind: "network",
      code: "TIMEOUT",
    });
  });

  it("오류 메시지에 키가 들어가지 않는다", async () => {
    const { client } = setup(() =>
      json({ error: "unknown key", code: "UNAUTHORIZED" }, { status: 401 })
    );

    const error = await errorOf(client.latestCompletedWeek());

    expect(error.message).toContain("401 UNAUTHORIZED");
    expect(error.message).not.toContain(API_KEY);
    expect(String(error.cause ?? "")).not.toContain(API_KEY);
  });
});

describe("한도", () => {
  const headers = {
    "X-RateLimit-Limit": "10",
    "X-RateLimit-Remaining": "7",
    "X-RateLimit-Reset": "1798035180",
    "X-Quota-Limit": "100",
    "X-Quota-Remaining": "64",
    "X-Quota-Month-Limit": "10000",
    "X-Quota-Month-Remaining": "9964",
  };

  it("응답 헤더의 남은 한도를 기억한다", async () => {
    const { client } = setup(() => json(runsBody(WEEK), { headers }));

    expect(client.quota()).toBeNull();

    await client.latestCompletedWeek();

    expect(client.quota()).toEqual({
      minuteLimit: 10,
      minuteRemaining: 7,
      minuteResetAt: 1_798_035_180_000,
      dayLimit: 100,
      dayRemaining: 64,
      monthLimit: 10000,
      monthRemaining: 9964,
    });
  });

  it("오류 응답의 한도도 반영한다", async () => {
    const { client } = setup(() =>
      json(
        { error: "limit", code: "RATE_LIMITED" },
        {
          status: 429,
          headers: { ...headers, "X-RateLimit-Remaining": "0", "Retry-After": "5" },
        }
      )
    );

    await errorOf(client.latestCompletedWeek());

    expect(client.quota()?.minuteRemaining).toBe(0);
  });

  it("헤더가 없는 응답은 이전 값을 지우지 않는다", async () => {
    let call = 0;

    const { client } = setup(() =>
      json(runsBody(WEEK), (call += 1) === 1 ? { headers } : {})
    );

    await client.latestCompletedWeek();
    await client.latestCompletedWeek();

    expect(client.quota()?.dayRemaining).toBe(64);
  });
});
