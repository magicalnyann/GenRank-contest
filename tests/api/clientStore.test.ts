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
import { ALL_TABOOS } from "@/lib/server/characters";
import { getGameRepository } from "@/lib/server/repository";
import {
  queueFirstMessage,
  takeFirstMessage,
  useGameStore,
} from "@/store/gameStore";

import { snapshotOf } from "../helpers/genrank";
import { pointsOf } from "../helpers/stage";

import type { StageId } from "@/types/game";
import type { QuizChoice } from "@/types/quiz";

/* ========================================
   화면 스토어 ↔ 서버 규격

   실제 화면 스토어(src/store/gameStore.ts)의 요청을 실제 API 라우트로 넘긴다.
   스토어는 응답을 스스로 검사하고 맞지 않으면 오류 상태가 되므로,
   한쪽 규격만 바뀌면 여기서 드러난다.
   저장소는 메모리, AI 는 mock 이다.
======================================== */

/* STAGE 05 의 등급별 점수 */
const P5 = pointsOf(5);

/* 이번 주 GenRank 데이터는 STAGE 03 에만 있다. 나머지는 받지 못한 주와 같다. */
const P3 = pointsOf(3);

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

/* 기기 시계가 서버보다 빠른 만큼(ms). 서버 코드가 도는 동안에는 적용하지 않는다. */
let deviceAhead = 0;
let inServer = false;

/* 브라우저 대신 쿠키를 붙이고 라우트를 부른다. */
async function browserFetch(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const route = ROUTES[path];

  if (!route) throw new Error(`연결하지 않은 주소입니다: ${path}`);

  sent.push({ path, body: JSON.parse(String(init.body)) });

  inServer = true;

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
  ).finally(() => {
    inServer = false;
  });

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
async function reload(stageId: StageId = 5) {
  useGameStore.setState(useGameStore.getInitialState(), true);

  expect(await store().restoreSession(stageId)).toBe(true);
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

beforeAll(async () => {
  vi.stubEnv("AI_PROVIDER", "mock");
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("AI_DAILY_REQUEST_LIMIT", "0");
  vi.stubEnv("USER_DAILY_GAME_LIMIT", "0");
  vi.stubEnv("GAME_QUIZ_ENABLED", "true");
  vi.stubEnv("GENRANK_API_KEY", "");

  await getGameRepository().saveGenRankSnapshot(snapshotOf(3));
});

afterAll(() => {
  vi.unstubAllEnvs();
});

beforeEach(() => {
  visitor += 1;
  sent = [];
  cookie = "";
  loseNextResponse = false;
  deviceAhead = 0;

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
      persuasion: P5.veryEffective,
      persuasionChange: P5.veryEffective,
      remainingTurns: 6,
    });

    await reload();

    expect(store()).toMatchObject({
      error: null,
      persuasion: P5.veryEffective,
      persuasionChange: 0,
      remainingTurns: 6,
    });

    await store().quitGame();

    expect(store()).toMatchObject({ error: null, gameStatus: "idle" });
  });

  it("되풀이한 주장이라 점수가 오르지 않은 턴을 알린다", async () => {
    await store().startGame(5);
    await store().sendMessage("/grade effective");

    expect(store().repeatedArgument).toBe(false);

    await store().sendMessage("/grade effective repeat");

    expect(store()).toMatchObject({
      error: null,
      persuasion: P5.effective,
      persuasionChange: 0,
      repeatedArgument: true,
    });

    await store().sendMessage("/grade neutral");

    expect(store()).toMatchObject({
      error: null,
      persuasion: P5.effective + P5.neutral,
      repeatedArgument: false,
    });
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
      persuasion: P5.effective,
      remainingTurns: 6,
    });
  });
});

describe("판 열기", () => {
  const starts = () => sent.filter(({ body }) => body.action === "start");

  it("입력창을 누르고 바로 말을 보내도 판은 하나만 만든다", async () => {
    const opened = await Promise.all([
      store().ensureSession(5),
      store().ensureSession(5),
    ]);

    expect(opened).toEqual([true, true]);
    expect(await store().ensureSession(5)).toBe(true);
    expect(starts()).toHaveLength(1);
  });

  it("하던 판이 있으면 새로 만들지 않고 이어 간다", async () => {
    await store().startGame(5);
    await store().sendMessage("/grade effective");

    const { sessionId } = store();

    useGameStore.setState(useGameStore.getInitialState(), true);

    expect(await store().ensureSession(5)).toBe(true);
    expect(store()).toMatchObject({ sessionId, persuasion: P5.effective });
    expect(starts()).toHaveLength(1);
  });

  it("첫 화면에서 쓴 말은 그 상대의 화면에서 한 번만 꺼낸다", () => {
    queueFirstMessage(1, "요즘 야근이 많으세요?");

    expect(takeFirstMessage(2)).toBeNull();
    expect(takeFirstMessage(1)).toBe("요즘 야근이 많으세요?");
    expect(takeFirstMessage(1)).toBeNull();
  });

  it("서버에 닿지 못하면 까닭을 우리말로 알리고, 이어서 다시 할 수 있다", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("Failed to fetch");
    });

    expect(await store().ensureSession(5)).toBe(false);
    expect(store().error).toBe(
      "서버에 닿지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요."
    );

    vi.stubGlobal("fetch", browserFetch);

    expect(await store().ensureSession(5)).toBe(true);
    expect(store()).toMatchObject({ error: null, gameStatus: "playing" });
  });

  it("게임 서버가 아닌 곳의 응답을 화면에 그대로 옮기지 않는다", async () => {
    vi.stubGlobal(
      "fetch",
      async () =>
        new Response("<html>502 Bad Gateway</html>", {
          status: 502,
          headers: { "Content-Type": "text/html" },
        })
    );

    await store().startGame(5);

    expect(store().error).toMatch(/^게임 서버에 연결할 수 없습니다/);
  });

  it("방화벽이 막으면 1분 뒤에 하라고 알리고, 풀린 뒤 이어서 할 수 있다", async () => {
    vi.stubGlobal(
      "fetch",
      async () => new Response("Too Many Requests\n", { status: 429 })
    );

    expect(await store().ensureSession(5)).toBe(false);
    expect(store().error).toBe(
      "요청이 몰려 잠시 막혔습니다. 1분 뒤에 다시 시도해 주세요."
    );

    vi.stubGlobal("fetch", browserFetch);

    expect(await store().ensureSession(5)).toBe(true);
    expect(store()).toMatchObject({ error: null, gameStatus: "playing" });
  });
});

describe("AI 지원군", () => {
  const CLAUDE = "anthropic/claude-haiku-5.5";

  it("이번 주 대결을 받고, 붙인 답변의 점수가 더해진다", async () => {
    await store().startGame(3);

    expect(store()).toMatchObject({
      error: null,
      persuasion: 0,
      proofLimit: 90,
      usedAllies: [],
      matchup: { weekStart: "2026-12-20", maxCalls: 2 },
    });

    const ally = store().matchup!.allies.find(
      (item) => item.modelId === CLAUDE
    )!;

    await store().sendMessage("/grade effective", CLAUDE);

    expect(sent.at(-1)!.body.allyId).toBe(CLAUDE);
    expect(store()).toMatchObject({
      error: null,
      persuasion: P3.effective + ally.points,
      turnGain: { words: P3.effective, ally: ally.points, held: 0 },
      proofLimit: null,
      usedAllies: [{ modelId: CLAUDE, turn: 1 }],
      pendingAllyId: null,
    });

    await reload(3);

    expect(store()).toMatchObject({
      persuasion: P3.effective + ally.points,
      turnGain: null,
      usedAllies: [{ modelId: CLAUDE, turn: 1 }],
      matchup: { weekStart: "2026-12-20" },
    });
    expect(
      store().conversationHistory.find((item) => item.testimony)?.testimony
    ).toMatchObject({ modelId: CLAUDE, label: "클로드" });
  });

  it("붙이지 않은 말에는 지원군을 싣지 않는다", async () => {
    await store().startGame(3);
    await store().sendMessage("/grade effective");

    expect(sent.at(-1)!.body).not.toHaveProperty("allyId");
    expect(store()).toMatchObject({ usedAllies: [], proofLimit: 90 });
  });

  it("이미 부른 지원군은 까닭을 알리고, 대화를 줄이지 않는다", async () => {
    await store().startGame(3);
    await store().sendMessage("/grade effective", CLAUDE);

    const { remainingTurns } = store();

    await store().sendMessage("/grade effective", CLAUDE);

    expect(store()).toMatchObject({
      error: "클로드의 답변은 이미 내밀었습니다.",
      pendingMessage: null,
      pendingAllyId: null,
      remainingTurns,
    });

    await store().sendMessage("/grade neutral");

    expect(store()).toMatchObject({
      error: null,
      remainingTurns: remainingTurns - 1,
    });
  });

  it("응답을 잃으면 같은 지원군을 붙여 다시 보내고, 점수는 한 번만 오른다", async () => {
    await store().startGame(3);

    loseNextResponse = true;

    await store().sendMessage("/grade effective", CLAUDE);

    expect(store()).toMatchObject({
      pendingMessage: "/grade effective",
      pendingAllyId: CLAUDE,
      persuasion: 0,
    });
    expect(store().error).not.toBeNull();

    await store().retryMessage();

    expect(sent.at(-1)).toEqual(sent.at(-2));
    expect(store()).toMatchObject({ error: null, pendingAllyId: null });
    expect(store().usedAllies).toHaveLength(1);
    expect(store().persuasion).toBe(
      P3.effective + store().usedAllies[0]!.points
    );
  });

  it("GenRank 데이터를 받지 못한 판에는 지원군도 상한도 없다", async () => {
    await store().startGame(5);

    expect(store()).toMatchObject({
      error: null,
      matchup: null,
      proofLimit: null,
      usedAllies: [],
    });
  });
});

describe("역린과 속사정", () => {
  it("발동한 역린을 화면에 알리고, 다음 발언에서 지운다", async () => {
    await store().startGame(5);
    await store().sendMessage("/taboo S05_T03");

    expect(store()).toMatchObject({
      error: null,
      triggeredTabooId: "S05_T03",
      triggeredTaboo: { id: "S05_T03", collectionNumber: expect.any(Number) },
      isNewDiscovery: true,
    });
    expect(store().triggeredTaboo!.title.length).toBeGreaterThan(0);

    /* 연출이 끝나면 알림만 지우고 이번 판의 기록은 남긴다. */
    store().clearTabooEvent();

    expect(store()).toMatchObject({
      triggeredTabooId: null,
      triggeredTaboo: null,
      isNewDiscovery: false,
      triggeredTabooIds: ["S05_T03"],
    });

    await store().sendMessage("/grade effective chat");

    expect(store()).toMatchObject({ error: null, triggeredTaboo: null });
  });

  it("알아낸 속사정을 쌓고, 새로 고쳐도 알림 없이 이어 간다", async () => {
    await store().startGame(5);

    expect(store()).toMatchObject({
      clues: { total: 2, found: [] },
      newClueId: null,
    });

    await store().sendMessage("/need");

    const [first] = store().clues.found;

    expect(store()).toMatchObject({ error: null, newClueId: first!.id });
    expect(first!.title.length).toBeGreaterThan(0);
    expect(first!.description.length).toBeGreaterThan(0);

    store().clearNewClue();
    expect(store()).toMatchObject({ newClueId: null, clues: { found: [first] } });

    await reload();
    expect(store()).toMatchObject({ newClueId: null, clues: { found: [first] } });

    await store().sendMessage("/need");

    expect(store().clues.found).toHaveLength(2);
    expect(store().newClueId).toBe(store().clues.found[1]!.id);
  });
});

describe("기기 시계가 서버와 어긋나 있어도", () => {
  const MINUTE = 60_000;

  it.each([
    ["10분 빠를 때", 10 * MINUTE],
    ["2시간 빠를 때", 120 * MINUTE],
    ["10분 느릴 때", -10 * MINUTE],
  ])("남은 시간을 맞게 센다: %s", async (_, ahead) => {
    const now = Date.now.bind(Date);

    deviceAhead = ahead;
    vi.spyOn(Date, "now").mockImplementation(
      () => now() + (inServer ? 0 : deviceAhead)
    );

    await store().startGame(5);

    /* 세션은 60분 뒤에 끝난다. 시계가 10분 넘게 틀어진 것을 가려내면 되므로,
       컴퓨터가 바빠 몇 초 늦어지는 것은 봐준다. */
    expect(
      Math.abs(store().expiresAt! - Date.now() - 60 * MINUTE)
    ).toBeLessThan(MINUTE / 2);

    store().checkSession();
    expect(store()).toMatchObject({
      isSessionExpired: false,
      isExpirationWarning: false,
    });

    await store().sendMessage("/grade veryEffective");
    await store().sendMessage("/quiz Q01");
    await store().startQuiz();

    const { expiresAt, timeLimit } = store().quizSession!;

    expect(
      Math.abs(expiresAt! - Date.now() - timeLimit * 1000)
    ).toBeLessThan(MINUTE / 2);

    /* 제때 고른 답을 시간 초과로 보내지 않는다. */
    const answer = await correctAnswer();

    await store().submitQuizAnswer(answer);

    expect(sent.at(-1)!.body.selectedAnswer).toBe(answer);
    expect(store().quizSession?.currentIndex).toBe(1);

    /* 60분이 지나면 끝난 것으로 본다. */
    deviceAhead += 61 * MINUTE;
    store().checkSession();
    expect(store().isSessionExpired).toBe(true);
  });
});

describe("퀴즈", () => {
  /* veryEffective 한 번 뒤, 남은 대화 5회에서 퀴즈가 열린다. */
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
      persuasion: P5.veryEffective,
      remainingTurns: 5,
    });

    await store().finishQuiz();

    expect(store()).toMatchObject({
      quizError: null,
      quizPhase: "idle",
      quizSession: null,
      gameStatus: "playing",
      persuasion: P5.veryEffective + 40,
      persuasionChange: 40,
      remainingTurns: 5,
      npcMessage: "(mock) 5문제 중 5문제 맞혔네요.",
    });

    /* 대화가 이어진다. */
    await store().sendMessage("/grade effective");

    expect(store()).toMatchObject({
      error: null,
      gameStatus: "playing",
      persuasion: P5.veryEffective + 40 + P5.effective,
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

    /* 30 이 깎이지만 0 에서 멈춘다. */
    expect(store()).toMatchObject({ gameStatus: "playing", persuasion: 0 });
  });

  it("보상으로 설득이 완성되면 엔딩으로 넘어간다", async () => {
    await store().startGame(5);

    for (let turn = 0; turn < 3; turn += 1) {
      await store().sendMessage("/grade veryEffective");
    }

    await store().sendMessage("/quiz Q01");
    await store().startQuiz();

    /* 네 개를 맞혀 +30 */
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
      persuasion: P5.veryEffective + 30,
    });

    /* 끝난 퀴즈는 다시 열리지 않는다. */
    await reload();
    expect(store()).toMatchObject({
      error: null,
      quizPhase: "idle",
      quizUsed: true,
      persuasion: P5.veryEffective + 30,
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
    expect(store()).toMatchObject({
      quizPhase: "finished",
      persuasion: P5.veryEffective,
    });

    await store().finishQuiz();
    expect(store()).toMatchObject({
      quizError: null,
      gameStatus: "playing",
      persuasion: P5.veryEffective + 40,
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
      total: ALL_TABOOS.length,
      discoveredCount: 1,
    });
  });
});
