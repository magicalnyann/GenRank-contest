import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { POST as chatRoute } from "@/app/api/chat/route";
import { GET as taboosRoute } from "@/app/api/collection/taboos/route";
import { POST as gameRoute } from "@/app/api/game/route";
import { getGameRepository } from "@/lib/server/repository";
import { useGameStore } from "@/store/gameStore";

import type { QuizChoice } from "@/types/quiz";

/* ========================================
   화면 스토어 ↔ 서버 규격

   실제 화면 스토어(src/store/gameStore.ts)의 요청을 실제 API 라우트로 넘긴다.
   스토어는 응답을 스스로 검사하고 맞지 않으면 오류 상태가 되므로,
   한쪽 규격만 바뀌면 여기서 드러난다.
   저장소는 메모리, AI 는 mock 이다.
======================================== */

const ROUTES: Record<string, (request: Request) => Promise<Response>> = {
  "/api/game": gameRoute,
  "/api/chat": chatRoute,
};

interface SentRequest {
  path: string;
  body: Record<string, unknown>;
}

let sent: SentRequest[] = [];
let cookie = "";
let visitor = 0;

/* true 이면 서버는 요청을 처리하지만 응답이 화면에 닿지 않는다. */
let loseNextResponse = false;

/* 브라우저 대신 쿠키를 붙이고 라우트를 부른다. */
async function browserFetch(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const route = ROUTES[path];

  if (!route) throw new Error(`연결하지 않은 주소입니다: ${path}`);

  sent.push({ path, body: JSON.parse(String(init.body)) });

  const response = await route(
    new Request(`http://localhost${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": `10.1.0.${visitor}`,
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: String(init.body),
    })
  );

  cookie = response.headers.get("set-cookie")?.split(";")[0] ?? cookie;

  if (loseNextResponse) {
    loseNextResponse = false;

    throw new TypeError("Failed to fetch");
  }

  return response;
}

class FakeStorage {
  private readonly items = new Map<string, string>();

  getItem(key: string) {
    return this.items.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.items.set(key, value);
  }

  removeItem(key: string) {
    this.items.delete(key);
  }
}

const store = () => useGameStore.getState();

/* 새로 고침: 화면의 상태는 사라지고 localStorage 와 쿠키만 남는다. */
async function reload() {
  useGameStore.setState(useGameStore.getInitialState(), true);

  expect(await store().restoreSession(5)).toBe(true);
}

/* 지금 문제의 정답. 응답에는 없으므로 저장소에서 읽는다. */
async function correctAnswer(): Promise<QuizChoice> {
  const { sessionId, quizSession } = store();
  const stored = await getGameRepository().getSession(sessionId!);
  const question = quizSession!.questions[quizSession!.currentIndex]!;

  return stored!.quiz!.run.items.find((item) => item.id === question.id)!
    .correctAnswer;
}

/* 남은 문제를 모두 푼다. 앞에서부터 correctCount 개를 맞힌다. */
async function solve(correctCount: number) {
  while (store().quizPhase === "playing") {
    const index = store().quizSession!.currentIndex;
    const correct = await correctAnswer();

    await store().submitQuizAnswer(
      index < correctCount ? correct : (((correct % 4) + 1) as QuizChoice)
    );
  }
}

beforeAll(() => {
  vi.stubEnv("AI_PROVIDER", "mock");
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("AI_DAILY_REQUEST_LIMIT", "0");
  vi.stubEnv("USER_DAILY_GAME_LIMIT", "0");
  vi.stubEnv("GAME_QUIZ_ENABLED", "true");
  vi.stubEnv("GENRANK_API_KEY", "");
});

afterAll(() => {
  vi.unstubAllEnvs();
});

beforeEach(() => {
  visitor += 1;
  sent = [];
  cookie = "";
  loseNextResponse = false;

  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("localStorage", new FakeStorage());
  vi.stubGlobal("fetch", browserFetch);

  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});

  useGameStore.setState(useGameStore.getInitialState(), true);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("대화", () => {
  it("시작, 대화, 복구, 포기를 처리한다", async () => {
    await store().startGame(5);

    expect(store()).toMatchObject({
      error: null,
      gameStatus: "playing",
      remainingTurns: 7,
    });

    await store().sendMessage("/grade veryEffective");

    expect(store()).toMatchObject({
      error: null,
      persuasion: 28,
      persuasionChange: 28,
      remainingTurns: 6,
    });

    await reload();

    expect(store()).toMatchObject({
      error: null,
      persuasion: 28,
      persuasionChange: 0,
      remainingTurns: 6,
    });

    await store().quitGame();

    expect(store()).toMatchObject({ error: null, gameStatus: "idle" });
  });

  it("응답을 잃은 발언을 다시 보내도 턴이 두 번 줄지 않는다", async () => {
    await store().startGame(5);

    loseNextResponse = true;

    await store().sendMessage("/grade effective");

    expect(store()).toMatchObject({ persuasion: 0, remainingTurns: 7 });
    expect(store().error).not.toBeNull();

    await store().retryMessage();

    expect(store()).toMatchObject({
      error: null,
      persuasion: 18,
      remainingTurns: 6,
    });
  });
});

describe("퀴즈", () => {
  /* 설득도 28, 남은 대화 5회에서 퀴즈가 열린다. */
  async function openQuiz(trigger = "Q01") {
    await store().startGame(5);
    await store().sendMessage("/grade veryEffective");
    await store().sendMessage(`/quiz ${trigger}`);

    expect(store()).toMatchObject({
      error: null,
      gameStatus: "quiz",
      quizPhase: "ready",
      quizTriggerId: trigger,
    });
  }

  it.each([
    ["Q01", "worldHistory"],
    ["Q02", "americanHistory"],
    ["Q03", "driving"],
    ["Q04", "economics"],
    ["Q05", "romance"],
    ["Q06", "mathematics"],
    ["Q07", "psychology"],
    ["Q08", "politics"],
    ["Q09", "commonSense"],
  ])("도전부터 대화 복귀까지 이어진다: %s", async (trigger, category) => {
    await openQuiz(trigger);

    await store().startQuiz();

    expect(store()).toMatchObject({ quizError: null, quizPhase: "playing" });
    expect(store().quizSession?.category).toBe(category);

    for (let index = 0; index < 5; index += 1) {
      expect(store().quizSession?.currentIndex).toBe(index);
      expect(store().quizPhase).toBe("playing");

      await store().submitQuizAnswer(await correctAnswer());

      expect(store().quizError).toBeNull();
    }

    /* 결과 화면이 뜰 때까지 게임 점수는 그대로다. */
    expect(store()).toMatchObject({
      quizPhase: "finished",
      quizResult: { correctCount: 5, score: 100 },
      persuasion: 28,
      remainingTurns: 5,
    });

    await store().finishQuiz();

    expect(store()).toMatchObject({
      quizError: null,
      quizPhase: "idle",
      quizSession: null,
      gameStatus: "playing",
      persuasion: 68,
      persuasionChange: 40,
      remainingTurns: 5,
      npcMessage: "(mock) 5문제 중 5문제 맞혔네요.",
    });

    /* 대화가 이어진다. */
    await store().sendMessage("/grade effective");

    expect(store()).toMatchObject({
      error: null,
      gameStatus: "playing",
      persuasion: 86,
      remainingTurns: 4,
    });
  });

  it("시간이 끝나 고르지 못한 답도 받아 준다", async () => {
    await openQuiz();
    await store().startQuiz();

    for (let index = 0; index < 5; index += 1) {
      await store().submitQuizAnswer(null);

      expect(store().quizError).toBeNull();
    }

    expect(store()).toMatchObject({
      quizPhase: "finished",
      quizResult: { correctCount: 0, wrongCount: 5 },
    });

    await store().finishQuiz();

    /* 28 - 30 은 0 에서 멈춘다. */
    expect(store()).toMatchObject({ gameStatus: "playing", persuasion: 0 });
  });

  it("보상으로 설득이 완성되면 엔딩으로 넘어간다", async () => {
    await store().startGame(5);

    for (let turn = 0; turn < 3; turn += 1) {
      await store().sendMessage("/grade veryEffective");
    }

    await store().sendMessage("/quiz Q01");
    await store().startQuiz();

    /* 설득도 84 에서 네 개를 맞혀 +30 */
    await solve(4);
    await store().finishQuiz();

    expect(store()).toMatchObject({
      quizError: null,
      quizPhase: "idle",
      gameStatus: "success",
      endingId: "S05_E01",
      persuasion: 100,
    });
    expect(store().endingNarration.length).toBeGreaterThan(0);
  });

  it("단계마다 새로 고쳐도 이어진다", async () => {
    await openQuiz();

    await reload();
    expect(store()).toMatchObject({ error: null, quizPhase: "ready" });

    await store().startQuiz();
    await store().submitQuizAnswer(await correctAnswer());

    const playing = store().quizSession!;

    await reload();
    expect(store()).toMatchObject({ error: null, quizPhase: "playing" });

    const restored = store().quizSession!;

    /* 마감 시각은 화면이 기기 시계에 맞춰 바꿔 두면 응답마다 몇 ms 씩 달라진다. */
    expect(restored).toEqual({ ...playing, expiresAt: restored.expiresAt });
    expect(Math.abs(restored.expiresAt! - playing.expiresAt!)).toBeLessThan(1000);

    await solve(4);

    const result = store().quizResult;

    await reload();
    expect(store()).toMatchObject({ error: null, quizPhase: "finished" });
    expect(store().quizResult).toEqual(result);

    await store().finishQuiz();
    expect(store()).toMatchObject({
      quizError: null,
      gameStatus: "playing",
      persuasion: 58,
    });

    /* 끝난 퀴즈는 다시 열리지 않는다. */
    await reload();
    expect(store()).toMatchObject({
      error: null,
      quizPhase: "idle",
      quizUsed: true,
      persuasion: 58,
    });
  });

  it("응답을 잃어 다시 보내도 답과 보상이 한 번만 반영된다", async () => {
    await openQuiz();

    /* 시작 */
    loseNextResponse = true;
    await store().startQuiz();
    expect(store()).toMatchObject({ quizPhase: "ready" });
    expect(store().quizError).not.toBeNull();

    await store().startQuiz();
    expect(store()).toMatchObject({ quizError: null, quizPhase: "playing" });

    /* 첫 답안과 마지막 답안. 스토어는 답안 실패를 오류로도 던진다. */
    for (let index = 0; index < 5; index += 1) {
      const answer = await correctAnswer();

      if (index === 0 || index === 4) {
        loseNextResponse = true;
        await expect(store().submitQuizAnswer(answer)).rejects.toThrow();
        expect(store().quizSession?.currentIndex).toBe(index);
      }

      await store().submitQuizAnswer(answer);
      expect(store().quizError).toBeNull();
    }

    expect(store()).toMatchObject({
      quizPhase: "finished",
      quizResult: { correctCount: 5 },
    });

    /* 대화 복귀 */
    loseNextResponse = true;
    await store().finishQuiz();
    expect(store()).toMatchObject({ quizPhase: "finished", persuasion: 28 });

    await store().finishQuiz();
    expect(store()).toMatchObject({
      quizError: null,
      gameStatus: "playing",
      persuasion: 68,
      persuasionChange: 40,
    });

    /* 다시 보낸 요청은 처음과 같은 requestId 를 쓴다. */
    const continues = sent.filter(
      ({ body }) => body.action === "quiz_continue"
    );

    expect(continues).toHaveLength(2);
    expect(continues[1]).toEqual(continues[0]);
  });

  it("퀴즈 역린도 도감에 들어간다", async () => {
    await openQuiz();

    const response = await taboosRoute(
      new Request("http://localhost/api/collection/taboos", {
        headers: { Cookie: cookie },
      })
    );

    expect((await response.json()).data).toMatchObject({
      total: 36,
      discoveredCount: 1,
    });
  });
});
