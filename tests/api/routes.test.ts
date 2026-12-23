import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { POST as chatRoute } from "@/app/api/chat/route";
import { POST as gameRoute } from "@/app/api/game/route";

/* ========================================
   API 라우트

   클라이언트(src/store/gameStore.ts)가 보내는 요청 그대로 호출하고,
   클라이언트가 응답에서 확인하는 조건을 똑같이 검사한다.
======================================== */

type ApiResult =
  | { success: true; data: Record<string, unknown> }
  | {
      success: false;
      error: { code: string; message: string; retryable: boolean };
    };

let ip = 0;

async function call(
  route: (request: Request) => Promise<Response>,
  path: string,
  body: unknown,
  options: { raw?: string; ip?: string } = {}
) {
  const response = await route(
    new Request(`http://localhost${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": options.ip ?? `10.0.0.${ip}`,
      },
      body: options.raw ?? JSON.stringify(body),
    })
  );

  expect(response.headers.get("content-type")).toContain("application/json");
  expect(response.headers.get("cache-control")).toBe("no-store");

  return { status: response.status, result: (await response.json()) as ApiResult };
}

const game = (body: unknown) => call(gameRoute, "/api/game", body);
const chat = (body: unknown) => call(chatRoute, "/api/chat", body);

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

async function startStage5() {
  const { status, result } = await game({
    action: "start",
    stageId: 5,
    requestId: crypto.randomUUID(),
  });

  expect(status).toBe(200);

  return dataOf(result);
}

beforeAll(() => {
  vi.stubEnv("AI_PROVIDER", "mock");
});

beforeEach(() => {
  /* 테스트마다 다른 주소를 써서 요청 제한이 서로 영향을 주지 않게 한다. */
  ip += 1;

  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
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
    const broken = await call(gameRoute, "/api/game", null, { raw: "{" });
    const empty = await call(gameRoute, "/api/game", null, { raw: "" });
    const huge = await call(gameRoute, "/api/game", {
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
      persuasion: 28,
      persuasionChange: 28,
      remainingTurns: 6,
    });

    const again = await chat(body);

    expect(dataOf(again.result)).toEqual(dataOf(first.result));
  });

  it("message 필드로 보낸 발언도 받는다", async () => {
    const started = await startStage5();

    const { result } = await chat({
      sessionId: started.sessionId,
      message: "Xbox Series X 는 어때요?",
      requestId: crypto.randomUUID(),
    });

    expect(dataOf(result)).toMatchObject({ persuasion: 18, remainingTurns: 6 });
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
    expect(errorOf(blank.result).message).toBe("메시지를 입력해 주세요.");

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

    let limited: Awaited<ReturnType<typeof call>> | null = null;

    for (let count = 0; count < 130 && !limited; count += 1) {
      const response = await call(
        chatRoute,
        "/api/chat",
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
