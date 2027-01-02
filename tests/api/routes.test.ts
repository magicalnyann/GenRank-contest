import { revalidateTag } from "next/cache";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { POST as chatRoute } from "@/app/api/chat/route";
import { GET as endingsRoute } from "@/app/api/collection/endings/route";
import {
  GET as taboosRoute,
  POST as actionRoute,
} from "@/app/api/collection/taboos/route";
import { GET as resultRoute } from "@/app/api/game/[id]/result/route";
import { POST as gameRoute } from "@/app/api/game/route";
import { GET as stageGenRankRoute } from "@/app/api/genrank/[stageId]/route";
import { GET as cleanupRoute } from "@/app/api/internal/cleanup/route";
import {
  GET as genRankSyncRoute,
  POST as genRankSyncPostRoute,
} from "@/app/api/internal/genrank/sync/route";
import { GET as progressRoute } from "@/app/api/progress/route";
import { GET as rankingRoute } from "@/app/api/ranking/route";
import { GET as statsRoute } from "@/app/api/stats/route";
import { GENRANK_STAGE_IDS, GENRANK_STAGE_SOURCES } from "@/lib/genrank/stages";
import { ALL_TABOOS, isQuizTaboo } from "@/lib/server/characters";
import { getGameRepository } from "@/lib/server/repository";
import { SITE_URL } from "@/lib/site";

import {
  historyBody,
  NEXT_WEEK,
  questionBody,
  rankingsBody,
  runsBody,
  WEEK,
} from "../helpers/genrank";
import { pointsOf } from "../helpers/stage";

/* 화면을 다시 만드는 함수는 Next.js 서버 안에서만 동작한다.
   응답을 보낸 뒤로 미룬 일은 모아 두고 테스트가 끝나기를 기다린다. */
const { afterTasks } = vi.hoisted(() => ({
  afterTasks: [] as Array<Promise<unknown>>,
}));

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("next/server", () => ({
  after: (task: () => Promise<unknown>) => void afterTasks.push(task()),
}));

/* ========================================
   API 라우트

   클라이언트(src/store/gameStore.ts)가 보내는 요청 그대로 호출하고,
   클라이언트가 응답에서 확인하는 조건을 똑같이 검사한다.
   저장소는 메모리, AI 는 mock 이다.
======================================== */

/* STAGE 05 의 등급별 점수 */
const P5 = pointsOf(5);

/* 이 테스트는 퀴즈를 끈 채 돌아서, 퀴즈로 이어지는 역린은 도감에 나오지 않는다. */
const SHOWN_TABOOS = ALL_TABOOS.filter((taboo) => !isQuizTaboo(taboo));

type ApiResult =
  | { success: true; data: Record<string, unknown> }
  | {
      success: false;
      error: { code: string; message: string; retryable: boolean };
    };

interface CallOptions {
  raw?: string;
  ip?: string;

  /* ntr_uid 쿠키 값 */
  user?: string | null;
}

let ip = 0;

function headersOf(options: CallOptions): Record<string, string> {
  return {
    "x-forwarded-for": options.ip ?? `10.0.0.${ip}`,
    ...(options.user ? { Cookie: `theme=dark; ntr_uid=${options.user}` } : {}),
  };
}

async function read(response: Response) {
  expect(response.headers.get("content-type")).toContain("application/json");
  expect(response.headers.get("cache-control")).toBe("no-store");

  return {
    status: response.status,
    result: (await response.json()) as ApiResult,
    cookie: response.headers.get("set-cookie"),
  };
}

async function post(
  route: (request: Request) => Promise<Response>,
  path: string,
  body: unknown,
  options: CallOptions = {}
) {
  return read(
    await route(
      new Request(`http://localhost${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headersOf(options) },
        body: options.raw ?? JSON.stringify(body),
      })
    )
  );
}

async function get(
  route: (request: Request) => Promise<Response>,
  path: string,
  options: CallOptions = {}
) {
  return read(
    await route(
      new Request(`http://localhost${path}`, { headers: headersOf(options) })
    )
  );
}

const game = (body: unknown, options?: CallOptions) =>
  post(gameRoute, "/api/game", body, options);

const chat = (body: unknown, options?: CallOptions) =>
  post(chatRoute, "/api/chat", body, options);

function dataOf(result: ApiResult) {
  if (!result.success) {
    throw new Error(`실패 응답: ${result.error.code} ${result.error.message}`);
  }

  return result.data;
}

function errorOf(result: ApiResult) {
  if (result.success) throw new Error("성공 응답이 왔습니다.");

  return result.error;
}

/* gameStore.ts requestGameApi 의 응답 검사와 같은 조건 */
function expectStoreAccepts(data: Record<string, unknown>) {
  expect(typeof data.sessionId).toBe("string");
  expect(Array.isArray(data.conversationHistory)).toBe(true);
  expect(Array.isArray(data.triggeredTabooIds)).toBe(true);
  expect(Number.isFinite(data.persuasion)).toBe(true);
  expect(Number.isInteger(data.remainingTurns)).toBe(true);
  expect(Number.isFinite(data.expiresAt)).toBe(true);
}

/* Set-Cookie 헤더에서 사용자 ID 를 꺼낸다. */
function userOf(cookie: string | null): string {
  const match = /(?:^|\s)ntr_uid=([^;]+)/.exec(cookie ?? "");

  if (!match?.[1]) throw new Error(`ntr_uid 쿠키가 없습니다: ${cookie}`);

  return match[1];
}

async function startStage(stageId: number, user: string | null = null) {
  const { status, result, cookie } = await game(
    { action: "start", stageId, requestId: crypto.randomUUID() },
    { user }
  );

  expect(status).toBe(200);

  return { data: dataOf(result), user: userOf(cookie) };
}

async function startStage5() {
  return (await startStage(5)).data;
}

async function say(sessionId: unknown, playerMessage: string) {
  const { status, result } = await chat({
    sessionId,
    playerMessage,
    requestId: crypto.randomUUID(),
  });

  expect(status).toBe(200);

  return dataOf(result);
}

/* 한 판을 성공으로 끝낸다. STAGE 05 는 veryEffective 네 번이면 100 이다. */
async function clearStage5(user: string | null = null) {
  const started = await startStage(5, user);

  let last = started.data;

  for (let turn = 0; turn < 4; turn += 1) {
    last = await say(started.data.sessionId, "/grade veryEffective");
  }

  expect(last.gameStatus).toBe("success");

  return { ...started, last };
}

beforeAll(() => {
  vi.stubEnv("AI_PROVIDER", "mock");

  /* 개발자 셸에 값이 있어도 테스트는 메모리 저장소만 쓴다. */
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("AI_DAILY_REQUEST_LIMIT", "0");
  vi.stubEnv("USER_DAILY_GAME_LIMIT", "0");
  vi.stubEnv("GAME_QUIZ_ENABLED", "false");

  /* GenRank 는 해당 테스트에서만 켠다. 켜도 실제 서버는 부르지 않는다. */
  vi.stubEnv("GENRANK_API_KEY", "");
  vi.stubEnv("GENRANK_API_URL", "");
});

afterAll(() => {
  vi.unstubAllEnvs();
});

beforeEach(() => {
  /* 테스트마다 다른 주소를 써서 요청 제한이 서로 영향을 주지 않게 한다. */
  ip += 1;

  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
});

describe("POST /api/game", () => {
  it("게임을 시작한다", async () => {
    const data = await startStage5();

    expectStoreAccepts(data);

    expect(data).toMatchObject({
      stageId: 5,
      gameStatus: "playing",
      remainingTurns: 7,
      maxTurns: 7,
    });
  });

  it("진행 중인 게임을 복구하고 포기한다", async () => {
    const started = await startStage5();

    const restored = await game({
      action: "restore",
      sessionId: started.sessionId,
      stageId: 5,
      requestId: crypto.randomUUID(),
    });

    expect(restored.status).toBe(200);
    expectStoreAccepts(dataOf(restored.result));
    expect(dataOf(restored.result).sessionId).toBe(started.sessionId);

    const quit = await game({
      action: "quit",
      sessionId: started.sessionId,
      requestId: crypto.randomUUID(),
    });

    expect(quit.status).toBe(200);
    expect(quit.result.success).toBe(true);

    const gone = await game({
      action: "restore",
      sessionId: started.sessionId,
      stageId: 5,
      requestId: crypto.randomUUID(),
    });

    expect(gone.status).toBe(404);
    expect(errorOf(gone.result)).toMatchObject({
      code: "INVALID_SESSION",
      retryable: false,
    });
  });

  it("응답마다 지금 서버 시각을 싣는다", async () => {
    const expectNow = async (call: () => Promise<{ result: ApiResult }>) => {
      const before = Date.now();
      const data = dataOf((await call()).result);

      expect(data.serverTime).toBeGreaterThanOrEqual(before);
      expect(data.serverTime).toBeLessThanOrEqual(Date.now());

      return data;
    };

    const { sessionId } = await expectNow(() =>
      game({ action: "start", stageId: 5, requestId: crypto.randomUUID() })
    );

    await expectNow(() =>
      game({ action: "restore", sessionId, requestId: crypto.randomUUID() })
    );

    await expectNow(() =>
      chat({
        sessionId,
        playerMessage: "/grade neutral",
        requestId: crypto.randomUUID(),
      })
    );
  });

  it.each([
    ["없는 action", { action: "cheat", stageId: 5, requestId: "12345678" }],
    ["없는 스테이지", { action: "start", stageId: 8, requestId: "12345678" }],
    ["문자열 스테이지", { action: "start", stageId: "5", requestId: "12345678" }],
    ["requestId 누락", { action: "start", stageId: 5 }],
    ["sessionId 누락", { action: "restore", requestId: "12345678" }],
    ["객체가 아닌 본문", "start"],
  ])("잘못된 요청을 거부한다: %s", async (_label, body) => {
    const { status, result } = await game(body);

    expect(status).toBe(400);
    expect(errorOf(result)).toMatchObject({
      code: "INVALID_INPUT",
      retryable: false,
    });
  });

  it("JSON 이 아니거나 너무 큰 본문을 거부한다", async () => {
    const broken = await game(null, { raw: "{" });
    const empty = await game(null, { raw: "" });
    const huge = await game({
      action: "start",
      stageId: 5,
      requestId: "x".repeat(10_000),
    });

    for (const response of [broken, empty, huge]) {
      expect(response.status).toBe(400);
      expect(errorOf(response.result).code).toBe("INVALID_INPUT");
    }
  });
});

describe("익명 사용자 쿠키", () => {
  it("처음 시작하면 httpOnly 쿠키로 사용자 ID 를 발급한다", async () => {
    const { cookie, result } = await game({
      action: "start",
      stageId: 5,
      requestId: crypto.randomUUID(),
    });

    expect(cookie).toMatch(
      /^ntr_uid=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}; Path=\/; Max-Age=31536000; HttpOnly; SameSite=Lax$/
    );

    /* 사용자 ID 는 응답 본문에 싣지 않는다. */
    expect(JSON.stringify(result)).not.toContain(userOf(cookie));
  });

  it("쿠키가 있으면 같은 사용자로 이어 간다", async () => {
    const first = await startStage(5);
    const second = await startStage(3, first.user);

    expect(second.user).toBe(first.user);

    /* 다른 방문자는 다른 ID 를 받는다. */
    expect((await startStage(5)).user).not.toBe(first.user);
  });

  it("형식이 다른 쿠키는 버리고 새로 발급한다", async () => {
    const started = await startStage(5, "'; drop table users; --");

    expect(started.user).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("프로덕션에서는 Secure 속성을 붙인다", async () => {
    const { userCookie } = await import("@/lib/server/identity");

    vi.stubEnv("NODE_ENV", "production");

    try {
      expect(userCookie("abc")).toBe(
        "ntr_uid=abc; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax; Secure"
      );
    } finally {
      vi.stubEnv("NODE_ENV", "test");
    }
  });
});

describe("POST /api/chat", () => {
  it("발언을 처리하고, 같은 요청에는 같은 결과를 준다", async () => {
    const started = await startStage5();
    const requestId = crypto.randomUUID();

    const body = {
      sessionId: started.sessionId,
      stageId: 5,
      playerMessage: "/grade veryEffective",
      requestId,
    };

    const first = await chat(body);

    expect(first.status).toBe(200);
    expectStoreAccepts(dataOf(first.result));

    expect(dataOf(first.result)).toMatchObject({
      sessionId: started.sessionId,
      requestId,
      eventType: "normal",
      persuasion: P5.veryEffective,
      persuasionChange: P5.veryEffective,
      remainingTurns: 6,
    });

    const again = await chat(body);

    /* 서버 시각만 다시 보낸 때의 것으로 바뀐다. */
    expect(dataOf(again.result)).toEqual({
      ...dataOf(first.result),
      serverTime: expect.any(Number),
    });
  });

  it("message 필드로 보낸 발언도 받는다", async () => {
    const started = await startStage5();

    const { result } = await chat({
      sessionId: started.sessionId,
      message: "Xbox Series X 는 어때요?",
      requestId: crypto.randomUUID(),
    });

    expect(dataOf(result)).toMatchObject({
      persuasion: P5.effective,
      remainingTurns: 6,
    });
  });

  it("빈 발언과 500자를 넘는 발언을 거부한다", async () => {
    const started = await startStage5();

    const base = {
      sessionId: started.sessionId,
      stageId: 5,
      requestId: crypto.randomUUID(),
    };

    const blank = await chat({ ...base, playerMessage: "   " });
    const long = await chat({ ...base, playerMessage: "가".repeat(501) });
    const limit = await chat({ ...base, playerMessage: "가".repeat(500) });

    expect(blank.status).toBe(400);
    expect(errorOf(blank.result).message).toBe("할 말을 적어 주세요.");

    expect(long.status).toBe(400);
    expect(errorOf(long.result).message).toContain("500자");

    expect(limit.status).toBe(200);
  });

  it("AI 오류는 다시 보낼 수 있는 오류로 알린다", async () => {
    const started = await startStage5();

    const { status, result } = await chat({
      sessionId: started.sessionId,
      stageId: 5,
      playerMessage: "/error timeout",
      requestId: crypto.randomUUID(),
    });

    expect(status).toBe(504);
    expect(errorOf(result)).toMatchObject({
      code: "AI_TIMEOUT",
      retryable: true,
    });
  });

  it("없는 세션은 404 로 알린다", async () => {
    const { status, result } = await chat({
      sessionId: crypto.randomUUID(),
      stageId: 5,
      playerMessage: "안녕하세요",
      requestId: crypto.randomUUID(),
    });

    expect(status).toBe(404);
    expect(errorOf(result).code).toBe("INVALID_SESSION");
  });

  it("같은 주소에서 요청이 몰리면 제한한다", async () => {
    const started = await startStage5();
    const address = "203.0.113.7";

    let limited: Awaited<ReturnType<typeof post>> | null = null;

    for (let count = 0; count < 130 && !limited; count += 1) {
      const response = await chat(
        {
          sessionId: started.sessionId,
          stageId: 5,
          playerMessage: "   ",
          requestId: crypto.randomUUID(),
        },
        { ip: address }
      );

      if (response.status === 429) limited = response;
    }

    expect(limited).not.toBeNull();
    expect(errorOf(limited!.result)).toMatchObject({
      code: "RATE_LIMIT",
      retryable: true,
    });
  });
});

describe("GET /api/progress", () => {
  it("처음 온 방문자는 기록이 없다", async () => {
    const { status, result, cookie } = await get(progressRoute, "/api/progress");

    expect(status).toBe(200);

    /* 조회만으로는 쿠키를 만들지 않는다. */
    expect(cookie).toBeNull();

    const data = dataOf(result);

    expect(data).toMatchObject({
      clearedStageIds: [],
      normalClearedCount: 0,
      hiddenUnlocked: false,
      taboos: { discovered: 0, total: SHOWN_TABOOS.length },
      endings: { unlocked: 0, total: 34 },
    });

    expect(data.stages).toHaveLength(7);
    expect((data.stages as unknown[])[4]).toEqual({
      stageId: 5,
      plays: 0,
      cleared: false,
      bestTurns: null,
      discoveredTaboos: 0,
      totalTaboos: SHOWN_TABOOS.filter(({ stageId }) => stageId === 5).length,
      unlockedEndings: 0,
      totalEndings: 4,
    });
  });

  it("클리어한 스테이지와 수집한 도감을 돌려준다", async () => {
    const { user, data: started } = await startStage(5);

    await say(started.sessionId, "/taboo S05_T03");

    for (let turn = 0; turn < 4; turn += 1) {
      await say(started.sessionId, "/grade veryEffective");
    }

    /* 한 판 더: 특수 엔딩 */
    const second = await startStage(5, user);

    await say(second.data.sessionId, "/taboo S05_T05");

    const data = dataOf(
      (await get(progressRoute, "/api/progress", { user })).result
    );

    expect(data).toMatchObject({
      clearedStageIds: [5],
      normalClearedCount: 1,
      hiddenUnlocked: false,
      taboos: { discovered: 2, total: SHOWN_TABOOS.length },
      endings: { unlocked: 2, total: 34 },
    });

    expect((data.stages as unknown[])[4]).toEqual({
      stageId: 5,
      plays: 2,
      cleared: true,
      bestTurns: 5,
      discoveredTaboos: 2,
      totalTaboos: SHOWN_TABOOS.filter(({ stageId }) => stageId === 5).length,
      unlockedEndings: 2,
      totalEndings: 4,
    });
  });

  it("일반 스테이지를 모두 클리어하면 히든 스테이지가 열린다", async () => {
    const user = crypto.randomUUID();
    const repo = getGameRepository();

    /* 저장소에 결과를 직접 넣는다. */
    for (const stageId of [1, 2, 3, 4, 5, 6] as const) {
      const before = dataOf(
        (await get(progressRoute, "/api/progress", { user })).result
      );

      expect(before.hiddenUnlocked).toBe(false);

      const { data } = await startStage(stageId, user);
      const session = await repo.getSession(String(data.sessionId));

      await repo.saveSession(session!, {
        outcome: {
          outcome: "success",
          endingId: `S0${stageId}_E01`,
          turnsUsed: 3,
          maxTurns: 10,
          finalPersuasion: 100,
          tabooCount: 0,
          quizCorrect: null,
          durationMs: 1_000,
        },
      });
    }

    const data = dataOf(
      (await get(progressRoute, "/api/progress", { user })).result
    );

    expect(data).toMatchObject({
      clearedStageIds: [1, 2, 3, 4, 5, 6],
      normalClearedCount: 6,
      hiddenUnlocked: true,
    });
  });
});

describe("GET /api/collection", () => {
  it("발견하지 못한 역린은 번호만 보여 준다", async () => {
    const { user, data: started } = await startStage(5);

    /* S05_T03 은 반복해서 발동하는 역린이다. */
    await say(started.sessionId, "/taboo S05_T03");
    await say(started.sessionId, "/taboo S05_T03");

    const { status, result } = await get(taboosRoute, "/api/collection/taboos", {
      user,
    });

    expect(status).toBe(200);

    const data = dataOf(result);
    const items = data.items as Array<Record<string, unknown>>;

    expect(data).toMatchObject({ total: SHOWN_TABOOS.length, discoveredCount: 1 });
    expect(items.map((item) => item.collectionNumber)).toEqual(
      SHOWN_TABOOS.map((taboo) => taboo.collectionNumber)
    );

    expect(items.find((item) => item.id === "S05_T03")).toMatchObject({
      collectionNumber: 23,
      stageId: 5,
      discovered: true,
      title: expect.any(String),
      level: expect.any(String),
      description: expect.any(String),
      discoveredAt: expect.any(Number),
      triggerCount: 2,
    });

    expect(items.find((item) => item.id === "S05_T01")).toEqual({
      id: "S05_T01",
      collectionNumber: 21,
      stageId: 5,
      discovered: false,
      title: null,
      level: null,
      description: null,
      discoveredAt: null,
      triggerCount: 0,
    });

    /* 판정 기준이나 페널티 같은 공략 정보는 내려가지 않는다. */
    const body = JSON.stringify(data);

    expect(body).not.toContain("triggerDescription");
    expect(body).not.toContain("penalty");
    expect(body).not.toContain("S05_T06");
  });

  it("본 엔딩만 제목과 그림을 보여 준다", async () => {
    const { user } = await clearStage5();

    const data = dataOf(
      (await get(endingsRoute, "/api/collection/endings", { user })).result
    );

    const items = data.items as Array<Record<string, unknown>>;

    expect(data).toMatchObject({ total: 34, unlockedCount: 1 });
    expect(items).toHaveLength(28);

    expect(items.find((item) => item.id === "S05_E01")).toMatchObject({
      collectionNumber: 13,
      stageId: 5,
      type: "success",
      unlocked: true,
      title: "도전 과제가 잠금 해제되었습니다",
      achievementTitle: "업적 사냥꾼",
      imagePath: "/images/endings/stage05_success.webp",
      unlockedAt: expect.any(Number),
      unlockCount: 1,
    });

    expect(items.find((item) => item.id === "S05_E03")).toEqual({
      id: "S05_E03",
      collectionNumber: 15,
      stageId: 5,
      type: "special",
      unlocked: false,
      title: null,
      description: null,
      achievementTitle: null,
      imagePath: null,
      unlockedAt: null,
      unlockCount: 0,
    });

    expect(JSON.stringify(data)).not.toContain("aiDialogueGuide");
  });

  it("쿠키가 없으면 모두 잠긴 도감을 준다", async () => {
    const taboos = dataOf(
      (await get(taboosRoute, "/api/collection/taboos")).result
    );
    const endings = dataOf(
      (await get(endingsRoute, "/api/collection/endings")).result
    );

    expect(taboos).toMatchObject({ total: SHOWN_TABOOS.length, discoveredCount: 0 });
    expect(endings).toMatchObject({ total: 34, unlockedCount: 0 });
  });

  it("주인공 엔딩은 번호와 종류만 보여 주다가, 열리면 내용을 준다", async () => {
    const { user, data: started } = await startStage(5);
    const repo = getGameRepository();
    const session = await repo.getSession(String(started.sessionId));

    const endingsOf = async () => {
      const data = dataOf(
        (await get(endingsRoute, "/api/collection/endings", { user })).result
      );

      return { data, items: data.playerItems as Array<Record<string, unknown>> };
    };

    const before = await endingsOf();

    expect(before.items.map((item) => item.collectionNumber)).toEqual([
      29, 30, 31, 32, 33, 34,
    ]);
    expect(before.items[0]).toEqual({
      id: "player_normal",
      collectionNumber: 29,
      type: "노멀 엔딩",
      unlocked: false,
      title: null,
      description: null,
      achievementTitle: null,
      imagePath: null,
      unlockedAt: null,
    });

    await repo.saveSession(session!, {
      outcome: {
        outcome: "success",
        endingId: "S05_E01",
        secretEndings: [{ id: "player_normal", type: "player" }],
        turnsUsed: 4,
        maxTurns: 7,
        finalPersuasion: 100,
        tabooCount: 0,
        quizCorrect: null,
        durationMs: 1_000,
      },
    });

    const after = await endingsOf();

    expect(after.data).toMatchObject({ total: 34, unlockedCount: 2 });
    expect(after.items[0]).toMatchObject({
      unlocked: true,
      title: "평범한 회사원입니다",
      achievementTitle: "월급의 노예",
      imagePath: "/images/endings/player_normal.webp",
      unlockedAt: expect.any(Number),
    });

    /* 여는 방법은 어느 때에도 내려가지 않는다. */
    expect(JSON.stringify(after.data)).not.toContain("condition");
  });
});

/* ========================================
   숨은 엔딩의 조건이 되는 행동
======================================== */

describe("POST /api/collection/taboos", () => {
  const act = (body: unknown, user: string | null = null) =>
    post(actionRoute, "/api/collection/taboos", body, { user });

  const actionsOf = async (user: string) =>
    (await getGameRepository().getEndingFacts(user, 7)).actions;

  it("고양이 역린을 찾은 사람이 카드를 열면 센다", async () => {
    const { user, data: started } = await startStage(5);

    const early = await act({ action: "catView" }, user);

    expect(early.status).toBe(400);
    expect(errorOf(early.result).code).toBe("INVALID_INPUT");

    await say(started.sessionId, "/taboo S05_T07");

    const { status, result } = await act({ action: "catView" }, user);

    /* 몇 번째인지는 알려 주지 않는다. */
    expect(status).toBe(200);
    expect(dataOf(result)).toEqual({ saved: true });
    expect(await actionsOf(user)).toEqual({ catView: 1, stadiumClick: 0 });
  });

  it("STAGE 7 을 하고 있는 사람이 배경을 누르면 센다", async () => {
    const { user, data: started } = await startStage(7);
    const click = { action: "stadiumClick", sessionId: started.sessionId };

    expect((await act(click, user)).status).toBe(200);
    expect(await actionsOf(user)).toEqual({ catView: 0, stadiumClick: 1 });

    /* 남의 판, 다른 스테이지의 판, 그만둔 판에서는 세지 않는다. */
    const other = await startStage(5);

    for (const [body, owner] of [
      [click, other.user],
      [{ ...click, sessionId: other.data.sessionId }, other.user],
      [{ ...click, sessionId: "no-such-session" }, user],
    ] as const) {
      expect((await act(body, owner)).status).toBe(404);
    }

    await game({ action: "quit", sessionId: started.sessionId }, { user });

    expect((await act(click, user)).status).toBe(404);
    expect(await actionsOf(user)).toEqual({ catView: 0, stadiumClick: 1 });
    expect(await actionsOf(other.user)).toEqual({ catView: 0, stadiumClick: 0 });
  });

  it("쿠키가 없거나 모르는 행동이면 거부한다", async () => {
    expect((await act({ action: "catView" })).status).toBe(404);

    for (const body of [{}, { action: "jump" }, { action: "stadiumClick" }]) {
      const { status, result } = await act(body, crypto.randomUUID());

      expect(status).toBe(400);
      expect(errorOf(result).code).toBe("INVALID_INPUT");
    }
  });
});

describe("GET /api/ranking, /api/stats", () => {
  it("성공 기록을 순위대로 보여 주고 내 기록을 표시한다", async () => {
    const mine = await clearStage5();
    const other = await clearStage5();

    const { status, result } = await get(rankingRoute, "/api/ranking?stageId=5", {
      user: mine.user,
    });

    expect(status).toBe(200);

    const data = dataOf(result);
    const entries = data.entries as Array<Record<string, unknown>>;

    expect(data.stageId).toBe(5);
    expect(entries.length).toBeGreaterThanOrEqual(2);
    expect(entries.map((entry) => entry.rank)).toEqual(
      entries.map((_, index) => index + 1)
    );

    for (const entry of entries) {
      expect(entry.name).toMatch(/^[가-힣]+( [가-힣]+){1,2} #\d{4}$/);
      expect(entry.title).toBe("업적 사냥꾼");
      expect(entry.clearedCount).toBe(1);
    }

    /* 높은 점수가 앞에 온다. */
    const scores = entries.map((entry) => Number(entry.score));

    expect(scores).toEqual([...scores].sort((a, b) => b - a));

    const me = entries.filter((entry) => entry.isMe);

    expect(me).toHaveLength(1);
    expect(data.me).toEqual(me[0]);

    /* 난이도 4 × 1000 + 7턴 가운데 3턴을 남긴 보너스 429 */
    expect(me[0]).toMatchObject({
      score: 4429,
      turnsUsed: 4,
      durationMs: expect.any(Number),
    });

    /* 사용자 ID 는 내려가지 않는다. */
    const body = JSON.stringify(data);

    expect(body).not.toContain(mine.user);
    expect(body).not.toContain(other.user);

    const limited = dataOf(
      (await get(rankingRoute, "/api/ranking?stageId=5&limit=1")).result
    );

    expect(limited.entries).toHaveLength(1);
    expect(limited.me).toBeNull();
    expect(limited.totalPlayers).toBe(data.totalPlayers);
    expect((limited.entries as Array<Record<string, unknown>>)[0]?.isMe).toBe(
      false
    );
  });

  it("스테이지를 정하지 않으면 전체 랭킹이다", async () => {
    const mine = await clearStage5();

    const data = dataOf(
      (await get(rankingRoute, "/api/ranking", { user: mine.user })).result
    );

    expect(data.stageId).toBeNull();
    expect(data.me).toMatchObject({
      score: 4429,
      clearedCount: 1,
      title: "업적 사냥꾼",
      isMe: true,
    });
    expect(data.entries).toContainEqual(data.me);
  });

  it.each(["?stageId=0", "?stageId=8", "?stageId=abc", "?limit=0", "?limit=101"])(
    "잘못된 랭킹 조회를 거부한다: %s",
    async (query) => {
      const { status, result } = await get(rankingRoute, `/api/ranking${query}`);

      expect(status).toBe(400);
      expect(errorOf(result).code).toBe("INVALID_INPUT");
    }
  );

  it("스테이지별 통계를 준다", async () => {
    await clearStage5();

    const failed = await startStage5();

    await say(failed.sessionId, "/taboo S05_T05");

    const data = dataOf((await get(statsRoute, "/api/stats")).result);
    const stages = data.stages as Array<Record<string, number | null>>;

    expect(stages.map((stage) => stage.stageId)).toEqual([1, 2, 3, 4, 5, 6, 7]);

    const stage5 = stages[4]!;

    expect(stage5.plays).toBe(
      (stage5.successes ?? 0) + (stage5.failures ?? 0) + (stage5.specials ?? 0)
    );
    expect(stage5.successes).toBeGreaterThanOrEqual(1);
    expect(stage5.specials).toBeGreaterThanOrEqual(1);
    expect(stage5.clearRate).toBeCloseTo(
      (stage5.successes ?? 0) / (stage5.plays ?? 1),
      3
    );

    /* 같은 파일의 다른 테스트가 남긴 기록도 섞여 있다. STAGE 05 는 최대 7턴이다. */
    expect(stage5.averageSuccessTurns).toBeGreaterThanOrEqual(1);
    expect(stage5.averageSuccessTurns).toBeLessThanOrEqual(7);

    /* 끝난 판이 없는 스테이지 */
    expect(stages[6]).toEqual({
      stageId: 7,
      plays: 0,
      successes: 0,
      failures: 0,
      specials: 0,
      clearRate: null,
      averageSuccessTurns: null,
    });

    expect(data.totalPlays).toBe(
      stages.reduce((sum, stage) => sum + (stage.plays ?? 0), 0)
    );
  });
});

describe("GET /api/game/:id/result", () => {
  const resultOf = async (id: unknown) =>
    read(
      await resultRoute(new Request(`http://localhost/api/game/${id}/result`), {
        params: Promise.resolve({ id: String(id) }),
      })
    );

  it("끝난 판의 결과를 준다", async () => {
    const { user, data: started } = await startStage(5);

    await say(started.sessionId, "/taboo S05_T03");

    for (let turn = 0; turn < 4; turn += 1) {
      await say(started.sessionId, "/grade veryEffective");
    }

    const { status, result: body } = await resultOf(started.sessionId);

    expect(status).toBe(200);

    expect(dataOf(body)).toMatchObject({
      sessionId: started.sessionId,
      stageId: 5,
      gameStatus: "success",
      endingType: "success",
      ending: {
        id: "S05_E01",
        collectionNumber: 13,
        title: "도전 과제가 잠금 해제되었습니다",
        achievementTitle: "업적 사냥꾼",
        imagePath: "/images/endings/stage05_success.webp",
        bgmPath: "/audio/bgm/victory.mp3",
        isNew: true,
      },
      npcMessage: "(mock) success 엔딩 대사입니다.",
      turnsUsed: 5,
      maxTurns: 7,
      finalPersuasion: 100,
      quiz: null,
      taboos: [
        {
          id: "S05_T03",
          collectionNumber: 23,
          title: expect.any(String),
          level: expect.any(String),
          description: expect.any(String),
          isNew: true,
        },
      ],
    });

    expect(dataOf(body).narration).toHaveLength(2);

    /* 같은 엔딩과 역린을 다시 보면 새 발견이 아니다. */
    const second = await startStage(5, user);

    await say(second.data.sessionId, "/taboo S05_T03");

    for (let turn = 0; turn < 4; turn += 1) {
      await say(second.data.sessionId, "/grade veryEffective");
    }

    const again = await resultOf(second.data.sessionId);

    expect(dataOf(again.result)).toMatchObject({
      ending: { id: "S05_E01", isNew: false },
      taboos: [{ id: "S05_T03", isNew: false }],
    });
  });

  it("히든 엔딩과 이 판으로 열린 주인공 엔딩을 함께 준다", async () => {
    const { user } = await startStage(1);

    for (const tabooId of ["S01_T04", "S01_T05"]) {
      const { data } = await startStage(1, user);

      await say(data.sessionId, `/taboo ${tabooId}`);
    }

    /* 다른 상대의 엔딩은 이미 모두 봤다고 적어 둔다. */
    const repo = getGameRepository();
    const facts = vi.spyOn(repo, "getEndingFacts");

    facts.mockImplementation(async (userId, stageId) => {
      facts.mockRestore();

      const found = await repo.getEndingFacts(userId, stageId);

      return {
        ...found,
        endingIds: [
          ...found.endingIds,
          ...[2, 3, 4, 5, 6, 7].map((id) => `S0${id}_E01`),
        ],
      };
    });

    const win = async () => {
      const { data } = await startStage(1, user);

      let last = data;

      while (last.gameStatus === "playing") {
        last = await say(data.sessionId, "/grade veryEffective");
      }

      return dataOf((await resultOf(data.sessionId)).result);
    };

    const first = await win();

    expect(first).toMatchObject({
      gameStatus: "success",
      endingType: "hidden",
      ending: {
        id: "stage01_hidden",
        title: "사모님 몰래 대주주",
        imagePath: "/images/endings/stage01_hidden.webp",
        isNew: true,
      },

      /* 이긴 판이므로 점수도 받는다. */
      score: expect.any(Number),
    });

    expect(first.playerEndings).toEqual([
      {
        id: "player_normal",
        collectionNumber: 29,
        type: "노멀 엔딩",
        title: "평범한 회사원입니다",
        description: expect.any(String),
        achievementTitle: "월급의 노예",
        imagePath: "/images/endings/player_normal.webp",
        bgmPath: "/audio/bgm/normalED.mp3",
      },
    ]);

    /* 다음 판에서는 다시 알리지 않는다. */
    expect(await win()).toMatchObject({
      endingType: "hidden",
      ending: { id: "stage01_hidden", isNew: false },
      playerEndings: [],
    });
  });

  it("끝나지 않은 판과 없는 판은 결과가 없다", async () => {
    const started = await startStage5();

    const playing = await resultOf(started.sessionId);

    expect(playing.status).toBe(400);
    expect(errorOf(playing.result)).toMatchObject({
      code: "INVALID_INPUT",
      message: "아직 끝나지 않은 판입니다.",
    });

    const missing = await resultOf("none");

    expect(missing.status).toBe(404);
    expect(errorOf(missing.result).code).toBe("INVALID_SESSION");
  });
});

/* 퀴즈를 끝까지 푸는 흐름은 tests/api/clientStore.test.ts 에서
   실제 화면 스토어로 확인한다. */
describe("POST /api/game 퀴즈", () => {
  const answerBody = {
    action: "quiz_answer",
    sessionId: "12345678",
    stageId: 5,
    requestId: "12345678",
    quizSessionId: "12345678",
    questionId: "q1",
    selectedAnswer: 1,
  };

  const without = (key: keyof typeof answerBody) =>
    Object.fromEntries(
      Object.entries(answerBody).filter(([name]) => name !== key)
    );

  it.each([
    ["없는 action", { ...answerBody, action: "quiz_skip" }],
    ["sessionId 누락", { action: "quiz_start", stageId: 5, requestId: "12345678" }],
    ["범위를 벗어난 답", { ...answerBody, selectedAnswer: 5 }],
    ["답 누락", without("selectedAnswer")],
    ["문제 누락", without("questionId")],
    ["퀴즈 ID 없는 답안", without("quizSessionId")],
    [
      "퀴즈 ID 없는 복귀",
      { action: "quiz_continue", sessionId: "12345678", requestId: "12345678" },
    ],
  ])("잘못된 요청을 거부한다: %s", async (_label, body) => {
    const { status, result } = await game(body);

    expect(status).toBe(400);
    expect(errorOf(result)).toMatchObject({
      code: "INVALID_INPUT",
      message: "보낸 내용을 읽지 못했습니다. 새로 고침한 뒤 다시 해 주세요.",
    });
  });

  it("퀴즈가 열리지 않은 판에서는 쓸 수 없다", async () => {
    const started = await startStage5();
    const ids = { sessionId: started.sessionId, stageId: 5 };

    const requests = [
      { ...ids, action: "quiz_start", requestId: crypto.randomUUID() },
      { ...answerBody, ...ids, requestId: crypto.randomUUID() },
      {
        ...ids,
        action: "quiz_continue",
        requestId: crypto.randomUUID(),
        quizSessionId: crypto.randomUUID(),
      },
    ];

    for (const body of requests) {
      const { status, result } = await game(body);

      expect(status).toBe(400);
      expect(errorOf(result)).toMatchObject({
        code: "INVALID_INPUT",
        message: "진행 중인 퀴즈가 없습니다.",
        retryable: false,
      });
    }

    const missing = await game({
      ...ids,
      action: "quiz_start",
      sessionId: crypto.randomUUID(),
      requestId: crypto.randomUUID(),
    });

    expect(missing.status).toBe(404);
  });
});

/* ========================================
   GenRank

   실제 GenRank 서버 대신 fetch 를 바꿔 끼운다.
   라우트 → 서비스 → 클라이언트 → 저장소까지 실제 코드가 돈다.
======================================== */

describe("GenRank 데이터", () => {
  const API_KEY = "grk_routes_test_key";

  /* 가짜 GenRank 서버의 상태 */
  const genrank = {
    latestWeek: WEEK,
    requests: [] as string[],

    /* 정기 갱신이 열어 본 우리 사이트의 화면 */
    opened: [] as string[],

    authorizations: new Set<string | null>(),
    status: 200,
  };

  function respond(url: URL): unknown {
    const path = url.pathname.replace("/api/v2", "");
    const week = url.searchParams.get("week") ?? genrank.latestWeek;

    if (path === "/runs") return runsBody(genrank.latestWeek);

    if (path === "/questions/results") {
      const slugs = (url.searchParams.get("slugs") ?? "").split(",");

      return {
        results: GENRANK_STAGE_IDS.filter((stageId) =>
          slugs.includes(GENRANK_STAGE_SOURCES[stageId].questionSlug)
        ).map((stageId) => questionBody(stageId, genrank.latestWeek)),
        missing: [],
      };
    }

    const [, key, kind] = /^\/categories\/([^/]+)\/(rankings|history)$/.exec(path) ?? [];

    if (key && kind === "rankings") return rankingsBody(key, week);

    if (key && kind === "history") {
      return historyBody(key, url.searchParams.get("entity") ?? "", week);
    }

    throw new Error(`테스트에 없는 GenRank 경로: ${path}`);
  }

  /* 서버 인스턴스가 기억해 둔 값(스냅샷 메모, 클라이언트)을 비운다.
     저장소에 보관한 스냅샷은 남는다. */
  function restartGenRank() {
    const scope = globalThis as Record<symbol, unknown>;

    delete scope[Symbol.for("ntr.genRankService")];
    delete scope[Symbol.for("ntr.genRankClient")];
  }

  const stageGenRank = async (stage: unknown, query = "") => {
    const response = await stageGenRankRoute(
      new Request(`http://localhost/api/genrank/${stage}${query}`, {
        headers: headersOf({}),
      }),
      { params: Promise.resolve({ stageId: String(stage) }) }
    );

    return {
      status: response.status,
      cacheControl: response.headers.get("cache-control"),
      result: (await response.json()) as ApiResult,
    };
  };

  const sync = async (
    options: { authorization?: string; query?: string; method?: "GET" | "POST" } = {}
  ) => {
    const route = options.method === "POST" ? genRankSyncPostRoute : genRankSyncRoute;

    return read(
      await route(
        new Request(
          `http://localhost/api/internal/genrank/sync${options.query ?? ""}`,
          {
            method: options.method ?? "GET",
            headers: options.authorization
              ? { Authorization: options.authorization }
              : {},
          }
        )
      )
    );
  };

  beforeAll(() => {
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));

      /* 정기 갱신이 우리 사이트의 화면을 미리 열어 본다. */
      if (url.origin === SITE_URL) {
        genrank.opened.push(url.pathname);

        return new Response("");
      }

      if (url.origin !== "https://www.genrank.com") {
        throw new Error(`테스트에서 외부로 나가는 요청: ${url.origin}`);
      }

      genrank.requests.push(`${url.pathname.replace("/api/v2", "")}${url.search}`);
      genrank.authorizations.add(new Headers(init?.headers).get("authorization"));

      if (genrank.status !== 200) {
        return Response.json(
          { error: "unavailable", code: "UNAVAILABLE" },
          { status: genrank.status }
        );
      }

      return Response.json(respond(url), {
        headers: {
          "X-RateLimit-Limit": "30",
          "X-RateLimit-Remaining": "25",
          "X-Quota-Limit": "1000",
          "X-Quota-Remaining": "900",
          "X-Quota-Month-Limit": "10000",
          "X-Quota-Month-Remaining": "9000",
        },
      });
    });
  });

  afterAll(() => {
    vi.unstubAllGlobals();
    vi.stubEnv("GENRANK_API_KEY", "");
    vi.stubEnv("CRON_SECRET", "");

    restartGenRank();
  });

  beforeEach(() => {
    genrank.requests.length = 0;
    genrank.opened.length = 0;
    genrank.status = 200;
    vi.mocked(revalidateTag).mockClear();

    vi.stubEnv("GENRANK_API_KEY", "");
    vi.stubEnv("CRON_SECRET", "test-cron-secret");

    restartGenRank();
  });

  it("받아 온 데이터가 없으면 비어 있다고 알리고 게임은 그대로 진행된다", async () => {
    const { status, cacheControl, result } = await stageGenRank(5);

    expect(status).toBe(200);
    expect(cacheControl).toBe("no-store");
    expect(dataOf(result)).toEqual({
      stageId: 5,
      genRank: null,
      detail: null,
      attribution: { text: "출처: GenRank.com", url: "https://www.genrank.com" },
    });

    const started = await startStage5();

    expect(started.gameStatus).toBe("playing");
    expect((await say(started.sessionId, "/grade effective")).persuasion).toBe(
      P5.effective
    );

    /* 키가 없으면 GenRank 를 부르지 않는다. */
    expect(genrank.requests).toEqual([]);
  });

  it("없는 스테이지와 형식이 틀린 값을 거부한다", async () => {
    for (const stage of [0, 8, "abc", "5.5", ""]) {
      const { status, result } = await stageGenRank(stage);

      expect(status, String(stage)).toBe(400);
      expect(errorOf(result).code).toBe("INVALID_INPUT");
    }

    /* 세션 ID 로 볼 수 없는 값 */
    const { status, result } = await stageGenRank(5, "?sessionId=abc");

    expect(status).toBe(400);
    expect(errorOf(result).code).toBe("INVALID_INPUT");
  });

  it("정기 갱신은 CRON_SECRET 으로만 실행할 수 있다", async () => {
    vi.stubEnv("GENRANK_API_KEY", API_KEY);

    expect((await sync()).status).toBe(401);
    expect((await sync({ authorization: "Bearer wrong" })).status).toBe(401);
    expect((await sync({ authorization: "test-cron-secret" })).status).toBe(401);

    vi.stubEnv("CRON_SECRET", "");

    expect((await sync({ authorization: "Bearer test-cron-secret" })).status).toBe(503);
    expect((await sync({ authorization: "Bearer " })).status).toBe(503);

    expect(genrank.requests).toEqual([]);
  });

  it("GENRANK_API_KEY 가 없으면 정기 갱신은 아무것도 하지 않는다", async () => {
    const { status, result } = await sync({
      authorization: "Bearer test-cron-secret",
    });

    expect(status).toBe(200);
    expect(dataOf(result)).toEqual({
      configured: false,
      latestWeek: null,
      stages: [],
      quota: null,
    });
    expect(genrank.requests).toEqual([]);
  });

  it("GenRank 가 응답하지 않으면 정기 갱신은 오류를 보고하고 보관한 것을 지우지 않는다", async () => {
    vi.stubEnv("GENRANK_API_KEY", API_KEY);

    genrank.status = 503;

    const { status, result } = await sync({
      authorization: "Bearer test-cron-secret",
    });

    expect(status).toBe(200);
    expect(dataOf(result)).toMatchObject({
      configured: true,
      latestWeek: null,
      stages: [],
      error: expect.stringContaining("503 UNAVAILABLE"),
    });
    expect(JSON.stringify(result)).not.toContain(API_KEY);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("정기 갱신이 전 스테이지를 받아 오고, 그 뒤로는 보관한 값을 준다", async () => {
    vi.stubEnv("GENRANK_API_KEY", API_KEY);

    const { status, result } = await sync({
      authorization: "Bearer test-cron-secret",
      method: "POST",
    });

    expect(status).toBe(200);
    expect(dataOf(result)).toMatchObject({
      configured: true,
      latestWeek: WEEK,
      stages: [1, 2, 3, 4, 5, 6, 7].map((stageId) => ({
        stageId,
        status: "updated",
        weekStart: WEEK,
      })),
      quota: { minuteRemaining: 25, dayRemaining: 900, monthRemaining: 9000 },
    });

    /* 미리 만든 화면은 지우지 않고 낡은 것으로만 표시한 뒤,
       사이트맵의 화면을 한 번씩 열어 새 데이터로 다시 만들게 한다. */
    expect(vi.mocked(revalidateTag).mock.calls).toEqual([["db", "max"]]);

    await Promise.all(afterTasks);

    expect(genrank.opened).toEqual(
      expect.arrayContaining([
        "/",
        "/stages",
        "/stages/1",
        "/play/6",
        "/brands/shin-ramyun",
        "/ranking",

        /* 사이트맵에 없는 히든 스테이지 */
        "/play/7",
      ])
    );
    expect(new Set(genrank.opened).size).toBe(genrank.opened.length);

    /* 요청 8번: 새 주간 확인, 질문 묶음, 카테고리 순위표 여섯 장 */
    expect(genrank.requests).toHaveLength(8);
    expect(genrank.requests[0]).toBe("/runs?language=ko&scope=national&weeks=4");
    expect(genrank.requests[1]).toContain("/questions/results?language=ko&slugs=");
    expect(genrank.requests.slice(2).every((path) => path.includes(`week=${WEEK}`))).toBe(
      true
    );

    /* 키는 Authorization 헤더로만 나간다. */
    expect([...genrank.authorizations]).toEqual([`Bearer ${API_KEY}`]);
    expect(genrank.requests.join(" ")).not.toContain(API_KEY);

    genrank.requests.length = 0;
    genrank.opened.length = 0;

    const stage = await stageGenRank(5);

    expect(stage.status).toBe(200);
    expect(stage.cacheControl).toBe("public, max-age=60, s-maxage=300");

    expect(dataOf(stage.result)).toMatchObject({
      stageId: 5,
      genRank: {
        category: "게이밍 하드웨어",
        currentBrand: { name: "플레이스테이션 5", rank: 8, score: 41.1 },
        targetBrand: { name: "Xbox Series X", rank: 50, score: 9 },
        referenceDate: WEEK,
        sourceUrl: "https://www.genrank.com/ko-kr/c/products-electronics-gaming",
      },
      detail: {
        weekStart: WEEK,
        methodologyVersion: "7.2",
        question: { text: "가족이 같이 하기 좋은 게임기 추천해 줘" },
        current: { brand: "PS5", previousRank: 8 },
        target: { brand: "Xbox Series X", previousRank: 42 },
      },
      attribution: { text: "출처: GenRank.com" },
    });

    /* AI 답변 원문과 키는 응답에 없다. */
    const text = JSON.stringify(stage.result);

    expect(text).not.toContain("보관하지 않는 AI 답변 원문");
    expect(text).not.toContain(API_KEY);

    const hidden = dataOf((await stageGenRank(7)).result);

    expect(hidden.genRank).toMatchObject({
      category: "스포츠 조직",
      currentBrand: { name: "롯데 자이언츠", rank: 13 },
      targetBrand: { name: "삼성 라이온즈", rank: 8 },
    });

    /* 화면 요청은 GenRank 를 부르지 않는다. */
    expect(genrank.requests).toEqual([]);

    /* 한 번 더 실행하면 새 주간 확인만 한다. */
    const again = await sync({ authorization: "Bearer test-cron-secret" });

    expect(
      (dataOf(again.result).stages as Array<{ status: string }>).map(
        (item) => item.status
      )
    ).toEqual(Array(7).fill("current"));
    expect(genrank.requests).toEqual(["/runs?language=ko&scope=national&weeks=4"]);

    /* 바뀐 것이 없으면 화면을 그대로 둔다. */
    expect(revalidateTag).toHaveBeenCalledTimes(1);
    expect(genrank.opened).toEqual([]);
  });

  it("키를 지워도 보관한 데이터는 계속 보여 준다", async () => {
    const { result } = await stageGenRank(1);

    expect(dataOf(result).genRank).toMatchObject({
      category: "라면 및 간편식",
      currentBrand: { name: "농심 신라면", rank: 1 },
      targetBrand: { name: "오뚜기 진라면", rank: 23 },
    });
    expect(genrank.requests).toEqual([]);
  });

  it("판을 시작할 때의 데이터를 고정하고, 새 주간이 나와도 그 판은 바뀌지 않는다", async () => {
    vi.stubEnv("GENRANK_API_KEY", API_KEY);

    const started = await startStage5();
    const pinned = () => stageGenRank(5, `?sessionId=${started.sessionId}`);

    const before = await pinned();

    expect(before.status).toBe(200);
    expect(before.cacheControl).toBe("no-store");
    expect(dataOf(before.result).genRank).toMatchObject({
      referenceDate: WEEK,
      currentBrand: { rank: 8 },
    });

    /* 다음 주간의 측정이 끝났다. */
    genrank.latestWeek = NEXT_WEEK;

    try {
      const synced = await sync({
        authorization: "Bearer test-cron-secret",
        query: "?force=1",
      });

      expect(dataOf(synced.result)).toMatchObject({ latestWeek: NEXT_WEEK });

      expect(dataOf((await stageGenRank(5)).result).genRank).toMatchObject({
        referenceDate: NEXT_WEEK,
        currentBrand: { rank: 9 },
      });

      /* 진행 중인 판은 시작할 때의 주간 그대로다. */
      await say(started.sessionId, "/grade neutral");

      expect(dataOf((await pinned()).result).genRank).toMatchObject({
        referenceDate: WEEK,
        currentBrand: { rank: 8 },
      });

      /* 새로 시작한 판은 새 주간을 쓴다. */
      const next = await startStage5();
      const fresh = await stageGenRank(5, `?sessionId=${next.sessionId}`);

      expect(dataOf(fresh.result).genRank).toMatchObject({
        referenceDate: NEXT_WEEK,
      });
    } finally {
      genrank.latestWeek = WEEK;
    }
  });

  it("다른 스테이지의 판, 포기한 판, 없는 판의 데이터는 주지 않는다", async () => {
    const started = await startStage5();

    const wrongStage = await stageGenRank(2, `?sessionId=${started.sessionId}`);

    expect(wrongStage.status).toBe(404);
    expect(errorOf(wrongStage.result).code).toBe("INVALID_SESSION");

    const missing = await stageGenRank(5, `?sessionId=${crypto.randomUUID()}`);

    expect(missing.status).toBe(404);

    const quit = await game({
      action: "quit",
      sessionId: started.sessionId,
      requestId: crypto.randomUUID(),
    });

    expect(quit.status).toBe(200);

    const abandoned = await stageGenRank(5, `?sessionId=${started.sessionId}`);

    expect(abandoned.status).toBe(404);
    expect(abandoned.cacheControl).toBe("no-store");
  });
});

describe("GET /api/internal/cleanup", () => {
  const cleanup = (authorization?: string) =>
    cleanupRoute(
      new Request("http://localhost/api/internal/cleanup", {
        headers: authorization ? { Authorization: authorization } : {},
      })
    );

  it("CRON_SECRET 이 없으면 실행하지 않는다", async () => {
    vi.stubEnv("CRON_SECRET", "");

    const response = await cleanup("Bearer anything");

    expect(response.status).toBe(503);
  });

  it("비밀 값이 맞을 때만 정리한다", async () => {
    vi.stubEnv("CRON_SECRET", "test-cron-secret");

    try {
      expect((await cleanup()).status).toBe(401);
      expect((await cleanup("Bearer wrong")).status).toBe(401);
      expect((await cleanup("test-cron-secret")).status).toBe(401);

      const started = await startStage5();
      const response = await cleanup("Bearer test-cron-secret");

      expect(response.status).toBe(200);

      const body = (await response.json()) as ApiResult;

      expect(dataOf(body)).toMatchObject({
        removedSessions: 0,
        retentionDays: 30,
      });

      /* 방금 만든 세션은 보관 기간 안이라 남아 있다. */
      const restored = await game({
        action: "restore",
        sessionId: started.sessionId,
        requestId: crypto.randomUUID(),
      });

      expect(restored.status).toBe(200);
    } finally {
      vi.stubEnv("CRON_SECRET", "");
    }
  });
});

describe("AI 설정 오류", () => {
  it("키가 없으면 시작할 수 없다고 알린다", async () => {
    vi.stubEnv("AI_PROVIDER", "openai");
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("OPENAI_MODEL", "");

    try {
      const { status, result } = await game({
        action: "start",
        stageId: 5,
        requestId: crypto.randomUUID(),
      });

      expect(status).toBe(500);
      expect(errorOf(result)).toMatchObject({
        code: "INTERNAL_ERROR",
        retryable: false,
      });
      expect(errorOf(result).message).toContain("AI 설정");
    } finally {
      vi.stubEnv("AI_PROVIDER", "mock");
    }
  });
});
