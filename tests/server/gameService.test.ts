import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { mockProvider } from "@/lib/ai/mock";
import { AIError } from "@/lib/ai/types";
import { MAX_ALLIES, PROOF_LIMIT } from "@/lib/game/allies";
import { DAY_MS, SESSION_TTL_MS } from "@/lib/server/config";
import { GameError } from "@/lib/server/errors";
import { createGameService } from "@/lib/server/gameService";
import { MemoryGameRepository } from "@/lib/server/repository/memory";

import { NEXT_WEEK, stage5Snapshot } from "../helpers/genrank";
import { pointsOf } from "../helpers/stage";

import type { EndingInput, NpcAIProvider, TurnInput } from "@/lib/ai/types";
import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { GameLimits } from "@/lib/server/config";
import type { GameResponse } from "@/lib/server/contracts";
import type { GameService } from "@/lib/server/gameService";
import type { GameServerResponse } from "@/store/gameStore";
import type { AIErrorCode } from "@/types/ai";
import type { StageId } from "@/types/game";
import type { QuizChoice, QuizSession } from "@/types/quiz";

/* ========================================
   게임 서비스 흐름

   AI 는 명령으로 판정을 지정하는 mock 을 쓴다. (src/lib/ai/mock.ts)
   대부분 최대 7턴인 STAGE 05 에서 확인한다.
======================================== */

/* STAGE 05 의 등급별 점수 */
const P5 = pointsOf(5);

/* STAGE 05 의 GenRank 데이터에 나오는 AI 서비스 */
const CLAUDE = "anthropic/claude-haiku-5.5";
const NAVER = "serpapi/naver-ai-overview";
const GOOGLE = "serpapi/google-ai-overview";

/* 2026-12-23 12:00 (한국 시간) */
const START_TIME = Date.UTC(2026, 11, 23, 3, 0, 0);

interface Harness {
  service: GameService;

  /* 설정하면 AI 를 준비할 때 이 오류가 난다. (키 누락 등) */
  aiSetupError: GameError | null;
  repo: MemoryGameRepository;
  calls: { analyze: number; ending: number; reaction: number };
  ai: NpcAIProvider;
  limits: GameLimits;

  /* 가장 최근에 AI 로 보낸 요청 */
  last: { turn: TurnInput | null; ending: EndingInput | null };

  /* GenRank 서비스 대역: 돌려줄 스냅샷과 요청받은 스테이지 */
  genRank: {
    snapshot: GenRankStageSnapshot | null;
    error: Error | null;
    calls: StageId[];
  };

  now(): number;
  advance(ms: number): void;
  setQuiz(enabled: boolean): void;
}

function createHarness(): Harness {
  let time = START_TIME;
  let nextId = 0;
  let quizEnabled = false;

  const calls = { analyze: 0, ending: 0, reaction: 0 };
  const last: Harness["last"] = { turn: null, ending: null };
  const limits: GameLimits = {
    dailyAIRequests: 0,
    dailyGamesPerUser: 0,
    dailyChatsPerIp: 0,
    dailyGamesPerIp: 0,
  };
  const genRank: Harness["genRank"] = { snapshot: null, error: null, calls: [] };

  const ai: NpcAIProvider = {
    name: "test",

    analyzeTurn(request, options) {
      calls.analyze += 1;
      last.turn = request;

      return mockProvider.analyzeTurn(request, options);
    },

    generateEnding(request, options) {
      calls.ending += 1;
      last.ending = request;

      return mockProvider.generateEnding(request, options);
    },

    generateQuizReaction(request, options) {
      calls.reaction += 1;

      return mockProvider.generateQuizReaction(request, options);
    },
  };

  const now = () => time;
  const repo = new MemoryGameRepository(now);

  const service = createGameService({
    repo,
    getAI: () => {
      if (harness.aiSetupError) throw harness.aiSetupError;

      return ai;
    },
    now,
    newId: () => `id-${(nextId += 1)}`,

    /* 속사정은 언제나 앞의 두 개(N01, N02)가 뽑힌다. */
    random: () => 0,
    quizEnabled: () => quizEnabled,
    limits: () => limits,
    genRank: async (stageId) => {
      genRank.calls.push(stageId);

      if (genRank.error) throw genRank.error;

      return genRank.snapshot;
    },
  });

  const harness: Harness = {
    service,
    aiSetupError: null,
    repo,
    calls,
    ai,
    limits,
    last,
    genRank,
    now,
    advance(ms) {
      time += ms;
    },
    setQuiz(enabled) {
      quizEnabled = enabled;
    },
  };

  return harness;
}

async function expectGameError(
  promise: Promise<unknown>,
  code: AIErrorCode
): Promise<GameError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(GameError);
    expect((error as GameError).code).toBe(code);

    return error as GameError;
  }

  throw new Error(`${code} 오류가 발생해야 합니다.`);
}

let h: Harness;
let requestCount = 0;

const rid = () => `request-${(requestCount += 1)}`;

async function start(stageId = 5, userId: string | null = null) {
  const started = await h.service.start({ stageId, requestId: rid(), userId });

  return started.response;
}

function say(session: GameServerResponse, playerMessage: string, id = rid()) {
  return h.service.chat({
    sessionId: session.sessionId,
    stageId: session.stageId,
    playerMessage,
    requestId: id,
  });
}

beforeEach(() => {
  h = createHarness();

  /* 오류 흐름에서 나오는 서버 로그는 테스트 출력에서 숨긴다. */
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("게임 시작", () => {
  it("첫 대사와 초기 상태를 돌려준다", async () => {
    const { response: started, userId } = await h.service.start({
      stageId: 5,
      requestId: "start-1",
      userId: null,
    });

    /* 처음 온 사용자에게 새 ID 를 발급한다. */
    expect(userId).toBe("id-1");

    expect(started).toMatchObject({
      sessionId: "id-2",
      requestId: "start-1",
      stageId: 5,
      gameStatus: "playing",
      eventType: "normal",
      persuasion: 0,
      persuasionChange: 0,
      currentTurn: 0,
      remainingTurns: 7,
      maxTurns: 7,
      triggeredTabooId: null,
      isNewDiscovery: false,
      triggeredTabooIds: [],
      quizTriggerId: null,
      quizUsed: false,
      endingId: null,
      endingType: null,
    });

    /* 받아 둔 순위가 없으면 숫자 없이 말을 건다. */
    expect(started.npcMessage).toContain("저 지금 PS5로 게임하는 중인데요");
    expect(started.expiresAt - started.lastActivityAt).toBe(SESSION_TTL_MS);
    expect(started.endingNarration).toBeUndefined();

    expect(started.conversationHistory).toEqual([
      expect.objectContaining({
        id: "m0",
        role: "npc",
        content: started.npcMessage,
        emotion: "normal",
      }),
    ]);

    /* 시작할 때는 AI 를 부르지 않는다. */
    expect(h.calls).toEqual({ analyze: 0, ending: 0, reaction: 0 });
  });

  it("없는 스테이지는 거부한다", async () => {
    await expectGameError(
      h.service.start({ stageId: 9, requestId: "start-1", userId: null }),
      "INVALID_STAGE"
    );

    expect(h.repo.sessionCount).toBe(0);
  });

  it("AI 설정 오류는 첫 발언을 받기 전에 알린다", async () => {
    h.aiSetupError = new GameError("INTERNAL_ERROR", { retryable: false });

    const error = await expectGameError(start(), "INTERNAL_ERROR");

    expect(error.retryable).toBe(false);
    expect(h.repo.sessionCount).toBe(0);
  });

  it.each([1, 2, 3, 4, 6, 7])("STAGE %i 도 시작할 수 있다", async (stageId) => {
    const started = await start(stageId);

    expect(started.stageId).toBe(stageId);
    expect(started.remainingTurns).toBe(started.maxTurns);
  });
});

describe("GenRank 데이터", () => {
  it("시작할 때의 데이터를 세션에 고정하고 NPC 에게 전달한다", async () => {
    h.genRank.snapshot = stage5Snapshot();

    const started = await start();

    expect((await h.repo.getSession(started.sessionId))?.genRank).toEqual(
      stage5Snapshot()
    );

    await say(started, "/grade neutral");

    expect(h.last.turn?.genRankData).toMatchObject({
      category: "게이밍 하드웨어 (순위에 오른 항목 286개)",
      query: "가족이 같이 하기 좋은 게임기 추천해 줘",
      collectedAt: "2026-12-20",
      currentBrand: { brandName: "PS5 (GenRank 항목: 플레이스테이션 5)", rank: 8, score: 41.1 },
      targetBrand: { brandName: "Xbox Series X", rank: 50, score: 9 },
    });
  });

  it("첫 대사가 이번 주 순위를 말한다", async () => {
    h.genRank.snapshot = stage5Snapshot();

    const started = await start();

    expect(started.npcMessage).toContain("PS5가 8위");
    expect(started.npcMessage).toContain("Xbox Series X는 50위");
    expect(started.conversationHistory[0]?.content).toBe(started.npcMessage);
  });

  it("화면에 보여 줄 대결 정보와 지원군을 준다", async () => {
    h.genRank.snapshot = stage5Snapshot();

    const started = await start();

    expect(started.matchup).toMatchObject({
      weekStart: "2026-12-20",
      current: { brand: "PS5", rank: 8 },
      target: { brand: "Xbox Series X", rank: 50, previousRank: 42 },
      proofLimit: PROOF_LIMIT,
      maxCalls: MAX_ALLIES,
    });

    expect(started.matchup?.allies.map((ally) => ally.modelId)).toEqual([
      CLAUDE,
      NAVER,
    ]);

    expect(started.usedAllies).toEqual([]);
    expect(started.proofLimit).toBe(PROOF_LIMIT);
    expect(started.turnGain).toBeNull();
  });

  it("진행 중에 새 주간이 나와도 그 판의 데이터는 바뀌지 않는다", async () => {
    h.genRank.snapshot = stage5Snapshot();

    const first = await start();

    await say(first, "/grade neutral");

    /* 다음 주간의 측정 결과가 나왔다. */
    const next = stage5Snapshot({ weekStart: NEXT_WEEK });

    next.current = { ...next.current, rank: 12, previousRank: 8 };
    h.genRank.snapshot = next;

    const later = await say(first, "/grade neutral");

    expect(later.matchup).toMatchObject({
      weekStart: "2026-12-20",
      current: { rank: 8 },
    });

    expect(h.last.turn?.genRankData).toMatchObject({
      collectedAt: "2026-12-20",
      currentBrand: { rank: 8 },
    });

    /* 게임을 시작할 때만 GenRank 서비스를 찾는다. */
    expect(h.genRank.calls).toEqual([5]);

    /* 새로 시작한 판은 새 주간을 쓴다. PS5 가 떨어진 만큼 앞에서 시작한다. */
    const second = await start();

    expect(first.persuasion).toBe(0);
    expect(second.persuasion).toBe(3);

    await say(second, "/grade neutral");

    expect(h.last.turn?.genRankData).toMatchObject({
      collectedAt: NEXT_WEEK,
      currentBrand: { rank: 12 },
    });
  });

  it("GenRank 와 저장소가 모두 응답하지 않으면 지원군 없이 대화만 한다", async () => {
    h.genRank.error = new Error("GenRank: 503 UNAVAILABLE");

    const started = await start();

    expect(started).toMatchObject({
      gameStatus: "playing",
      matchup: null,
      proofLimit: null,
      persuasion: 0,
    });

    expect((await h.repo.getSession(started.sessionId))?.genRank).toBeNull();

    await say(started, "/grade neutral");

    expect(h.last.turn?.genRankData).toBeNull();
  });

  it("없는 스테이지는 GenRank 를 찾지 않는다", async () => {
    await expectGameError(
      h.service.start({ stageId: 9, requestId: rid(), userId: null }),
      "INVALID_STAGE"
    );

    expect(h.genRank.calls).toEqual([]);
  });
});

describe("AI 지원군", () => {
  beforeEach(() => {
    h.genRank.snapshot = stage5Snapshot();
  });

  const call = (
    session: GameServerResponse,
    allyId: string,
    playerMessage = "/grade neutral",
    requestId = rid()
  ) =>
    h.service.chat({
      sessionId: session.sessionId,
      stageId: session.stageId,
      playerMessage,
      requestId,
      allyId,
    });

  it("답변을 붙이면 점수가 더해지고, NPC 와 대화 기록에 전달된다", async () => {
    const started = await start();
    const ally = started.matchup!.allies[0]!;
    const next = await call(started, CLAUDE);

    expect(next.turnGain).toEqual({
      words: P5.neutral,
      ally: ally.points,
      held: 0,
    });

    expect(next.persuasion).toBe(P5.neutral + ally.points);
    expect(next.persuasionChange).toBe(P5.neutral + ally.points);

    expect(next.usedAllies).toEqual([
      { modelId: CLAUDE, points: ally.points, turn: 1 },
    ]);

    /* 증거를 한 번이라도 내밀면 상한이 풀린다. */
    expect(next.proofLimit).toBeNull();

    expect(h.last.turn?.testimony).toMatchObject({
      service: "클로드",
      question: "가족이 같이 하기 좋은 게임기 추천해 줘",
      trials: 4,
      mentions: 2,
      meanRank: 5,
      week: "2026-12-20",
    });

    expect(next.conversationHistory.at(-2)).toMatchObject({
      role: "player",
      testimony: { modelId: CLAUDE, label: "클로드", points: ally.points },
    });
  });

  it("같은 요청을 다시 보내도 점수가 두 번 오르지 않는다", async () => {
    const started = await start();
    const first = await call(started, CLAUDE, "/grade neutral", "ally-1");
    const again = await call(started, CLAUDE, "/grade neutral", "ally-1");

    expect(again.persuasion).toBe(first.persuasion);
    expect(again.usedAllies).toEqual(first.usedAllies);
    expect(h.calls.analyze).toBe(1);
  });

  it("이미 내민 답변과 이번 주에 없는 지원군은 거부하고 턴을 쓰지 않는다", async () => {
    const started = await start();

    await call(started, CLAUDE);

    const used = await expectGameError(call(started, CLAUDE), "INVALID_ALLY");

    expect(used.message).toBe("클로드의 답변은 이미 내밀었습니다.");

    /* GPT 는 이번 주에 Xbox 를 꺼내지 않았다. */
    await expectGameError(call(started, "openai/gpt-6-luna"), "INVALID_ALLY");

    expect(h.calls.analyze).toBe(1);
    expect((await h.repo.getSession(started.sessionId))?.state.currentTurn).toBe(1);
  });

  it("한 판에 두 곳까지만 부를 수 있다", async () => {
    /* 구글까지 Xbox 를 꺼낸 주 */
    const snapshot = stage5Snapshot();

    snapshot.target.answers = snapshot.target.answers.map((answer) =>
      answer.modelId === GOOGLE
        ? { ...answer, mentions: 1, meanRank: 4 }
        : answer
    );
    h.genRank.snapshot = snapshot;

    const started = await start();

    expect(started.matchup?.allies).toHaveLength(3);

    await call(started, CLAUDE);
    await call(started, NAVER);

    const error = await expectGameError(call(started, GOOGLE), "INVALID_ALLY");

    expect(error.message).toBe("AI 지원군은 한 판에 두 곳까지 부를 수 있습니다.");
  });

  it("역린을 건드린 발언에 붙인 지원군은 쓰지 않고 남긴다", async () => {
    const started = await start();
    const next = await call(started, CLAUDE, "/taboo S05_T03");

    expect(next.usedAllies).toEqual([]);
    expect(next.conversationHistory.at(-2)?.testimony).toBeUndefined();
    expect((await call(started, CLAUDE)).usedAllies).toHaveLength(1);
  });

  it("지원군 없이는 90 을 넘지 못하고, 부르면 끝낼 수 있다", async () => {
    let session = await start();

    for (let count = 0; count < 4; count += 1) {
      session = await say(session, "/grade veryEffective");
    }

    expect(session).toMatchObject({
      gameStatus: "playing",
      persuasion: PROOF_LIMIT,
      proofLimit: PROOF_LIMIT,
    });

    expect(session.turnGain).toEqual({
      words: 100 - 3 * P5.veryEffective,
      ally: 0,
      held: 100 - PROOF_LIMIT,
    });

    /* 말만 되풀이해서는 끝나지 않는다. */
    session = await say(session, "/grade effective");

    expect(session.persuasion).toBe(PROOF_LIMIT);
    expect(h.last.turn?.gameContext.needsProof).toBe(true);

    /* 권하는 말이 없어도 답변을 내밀면 권한 것으로 본다. */
    session = await call(session, CLAUDE, "/grade effective chat");

    expect(session).toMatchObject({ gameStatus: "success", persuasion: 100 });
  });

  it("끝난 판에 무엇이 마음을 움직였는지, AI 의 답변과 견줘 남긴다", async () => {
    const snapshot = stage5Snapshot();

    snapshot.evidence = snapshot.evidence?.map((item) =>
      item.modelId === CLAUDE
        ? { ...item, targetQuote: "가족이라면 Xbox Series X도 좋습니다." }
        : item
    );
    h.genRank.snapshot = snapshot;

    let session = await start();

    for (let count = 0; count < 3; count += 1) {
      session = await say(session, "/grade veryEffective");
    }

    session = await call(session, CLAUDE, "/grade veryEffective");

    expect(session.gameStatus).toBe("success");

    expect(h.last.ending?.aiAnswers).toEqual([
      { service: "클로드", quote: "가족이라면 Xbox Series X도 좋습니다." },
    ]);

    /* 결과 화면이 "가장 많이 올린 말"로 보여 주는 그 한마디를 견준다. */
    expect(h.last.ending?.bestLine).toBe("/grade veryEffective");

    expect((await h.repo.getSession(session.sessionId))?.state.verdict).toEqual({
      turningPoint: "(mock) 마음을 움직인 이유",
      sameAsAI: false,
      sameService: null,
    });
  });

  it("순위 이야기를 한 지 얼마나 됐는지 AI 에게 알린다", async () => {
    const started = await start();

    await say(started, "/grade neutral");

    /* 첫 대사가 순위 이야기였다. */
    expect(h.last.turn?.gameContext.turnsSinceRankTalk).toBe(0);

    await say(started, "/grade neutral");
    await say(started, "/grade neutral");

    expect(h.last.turn?.gameContext.turnsSinceRankTalk).toBe(2);
  });
});

describe("사용자 기록", () => {
  it("쿠키의 사용자 ID 를 그대로 쓰고, 다시 도전하면 AI 에게 알려 준다", async () => {
    const first = await h.service.start({
      stageId: 5,
      requestId: rid(),
      userId: "user-a",
    });

    const attemptOf = async (session: GameServerResponse) => {
      await say(session, "/grade neutral");

      return h.last.turn?.gameContext.attempt;
    };

    expect(first.userId).toBe("user-a");
    expect(await attemptOf(first.response)).toBe(1);
    expect(await attemptOf(await start(5, "user-a"))).toBe(2);

    /* 다른 스테이지와 다른 사용자는 따로 센다. */
    expect(await attemptOf(await start(3, "user-a"))).toBe(1);
    expect(await attemptOf(await start(5, "user-b"))).toBe(1);
  });

  it("이전 판에서 발견한 역린은 새 발견으로 표시하지 않는다", async () => {
    const first = await start(5, "user-a");

    expect((await say(first, "/taboo S05_T03")).isNewDiscovery).toBe(true);

    const second = await start(5, "user-a");
    const again = await say(second, "/taboo S05_T03");

    expect(again.triggeredTabooId).toBe("S05_T03");
    expect(again.isNewDiscovery).toBe(false);

    /* 다른 사용자에게는 여전히 새 발견이다. */
    const other = await start(5, "user-b");

    expect((await say(other, "/taboo S05_T03")).isNewDiscovery).toBe(true);

    const progress = await h.repo.getProgress("user-a");

    expect(progress.taboos).toEqual([
      expect.objectContaining({
        id: "S05_T03",
        stageId: 5,
        count: 2,
        firstSessionId: first.sessionId,
      }),
    ]);
  });

  it("턴마다 판정 기록을 남긴다", async () => {
    const session = await start();

    await say(session, "/grade veryEffective");
    await say(session, "/taboo S05_T03");
    await say(session, "/rebuttal S05_R01");

    expect(h.repo.turns).toEqual([
      expect.objectContaining({
        sessionId: session.sessionId,
        turn: 1,
        playerMessage: "/grade veryEffective",
        decisionType: "normal",
        persuasionGrade: "veryEffective",
        tabooId: null,
        persuasionBefore: 0,
        persuasionAfter: P5.veryEffective,
      }),
      expect.objectContaining({
        turn: 2,
        decisionType: "taboo",
        persuasionGrade: null,
        tabooId: "S05_T03",
        persuasionBefore: P5.veryEffective,
        persuasionAfter: P5.veryEffective - 20,
      }),
      expect.objectContaining({
        turn: 3,
        decisionType: "rebuttal",
        rebuttalId: "S05_R01",
      }),
    ]);
  });

  it("끝난 판의 결과와 엔딩을 기록한다", async () => {
    const session = await start(5, "user-a");

    await say(session, "/taboo S05_T03");

    h.advance(90_000);

    for (let turn = 0; turn < 4; turn += 1) {
      await say(session, "/grade veryEffective");
    }

    expect(h.repo.results).toEqual([
      expect.objectContaining({
        sessionId: session.sessionId,
        userId: "user-a",
        stageId: 5,
        outcome: "success",
        endingId: "S05_E01",
        turnsUsed: 5,
        maxTurns: 7,
        finalPersuasion: 100,
        tabooCount: 1,
        quizCorrect: null,
        durationMs: 90_000,
      }),
    ]);

    const progress = await h.repo.getProgress("user-a");

    expect(progress.endings).toEqual([
      expect.objectContaining({ id: "S05_E01", count: 1 }),
    ]);
    expect(progress.stages).toEqual([
      { stageId: 5, plays: 1, successes: 1, bestTurns: 5 },
    ]);
  });
});

describe("숨은 엔딩", () => {
  /* STAGE 01 의 히든 엔딩은 두 역린을 모두 밟아 본 사람이 이기면 열린다. */
  async function stepOnBoth(userId: string) {
    for (const tabooId of ["S01_T04", "S01_T05"]) {
      await say(await start(1, userId), `/taboo ${tabooId}`);
    }
  }

  async function win(session: GameServerResponse) {
    let last: GameServerResponse = session;

    while (last.gameStatus === "playing") {
      last = await say(session, "/grade veryEffective");
    }

    expect(last.gameStatus).toBe("success");

    return last;
  }

  const countsOf = async (userId: string) =>
    Object.fromEntries(
      (await h.repo.getProgress(userId)).endings.map(({ id, count }) => [
        id,
        count,
      ])
    );

  it("조건을 채우고 이기면 히든 엔딩으로 끝나고 성공 엔딩도 함께 남는다", async () => {
    await stepOnBoth("user-a");

    const before = await countsOf("user-a");
    const last = await win(await start(1, "user-a"));

    /* 승패는 그대로 성공이고 엔딩만 바뀐다. */
    expect(last).toMatchObject({
      gameStatus: "success",
      endingType: "success",
      endingId: "stage01_hidden",
    });

    /* AI 는 히든 엔딩의 연출 지침으로 장면을 쓴다. */
    expect(h.last.ending?.ending).toMatchObject({
      type: "hidden",
      title: "사모님 몰래 대주주",
    });

    expect(await countsOf("user-a")).toEqual({
      ...before,
      S01_E01: 1,
      stage01_hidden: 1,
    });

    expect(h.repo.results.at(-1)).toMatchObject({
      outcome: "success",
      endingId: "S01_E01",
    });
  });

  it("조건을 채우지 못했거나 지면 열리지 않는다", async () => {
    await say(await start(1, "user-a"), "/taboo S01_T04");

    expect((await win(await start(1, "user-a"))).endingId).toBe("S01_E01");
    expect(h.last.ending?.ending.type).toBe("success");

    /* 두 역린을 모두 밟았지만 설득하지 못했다. */
    const lost = await say(await start(1, "user-a"), "/taboo S01_T05");

    expect(lost.endingType).not.toBe("success");
    expect(await countsOf("user-a")).not.toHaveProperty("stage01_hidden");
  });

  it("판을 끝낸 역린이 100번째이면 업적 엔딩을 함께 남긴다", async () => {
    vi.spyOn(h.repo, "getEndingFacts").mockResolvedValue({
      taboos: [{ id: "S01_T01", count: 99, firstAt: START_TIME }],
      endingIds: [],
      wins: [],
      actions: { catView: 0, stadiumClick: 0 },
    });

    const session = await start(1, "user-a");
    const last = await say(session, "/taboo S01_T05");

    /* 화면에 나오는 엔딩은 이 판의 엔딩 그대로다. */
    expect(last.endingId).toBe("S01_E03");
    expect(await countsOf("user-a")).toEqual({
      S01_E03: 1,
      player_beastED: 1,
    });
  });

  it("기록을 읽지 못해도 판은 끝난다", async () => {
    await stepOnBoth("user-a");

    vi.spyOn(h.repo, "getEndingFacts").mockRejectedValue(new Error("DB 오류"));

    expect(await win(await start(1, "user-a"))).toMatchObject({
      gameStatus: "success",
      endingId: "S01_E01",
    });
    expect(await countsOf("user-a")).toMatchObject({ S01_E01: 1 });
  });

  it("진행 중에는 기록을 읽지 않는다", async () => {
    const facts = vi.spyOn(h.repo, "getEndingFacts");
    const session = await start(1);

    await say(session, "/grade neutral");

    expect(facts).not.toHaveBeenCalled();
  });
});

describe("사용량 한도", () => {
  it("사용자마다 하루에 시작할 수 있는 판 수를 제한한다", async () => {
    h.limits.dailyGamesPerUser = 2;

    await start(5, "user-a");
    await start(5, "user-a");

    const error = await expectGameError(start(5, "user-a"), "RATE_LIMIT");

    expect(error.retryable).toBe(false);
    expect(h.repo.sessionCount).toBe(2);

    /* 다른 사용자는 영향을 받지 않는다. */
    await start(5, "user-b");

    /* 날짜가 바뀌면 다시 시작할 수 있다. */
    h.advance(DAY_MS);

    await start(5, "user-a");
  });

  it("하루 AI 요청 한도를 넘으면 새 대화를 받지 않는다", async () => {
    /* 게임 시작은 AI 를 부르지 않으므로 세지 않는다. */
    h.limits.dailyAIRequests = 2;

    /* 한국 시간 23:30 에 시작한다. */
    h.advance(11.5 * 60 * 60 * 1000);

    const session = await start();

    await say(session, "/grade neutral");
    await say(session, "/grade neutral");

    const error = await expectGameError(
      say(session, "/grade neutral"),
      "AI_UNAVAILABLE"
    );

    expect(error.retryable).toBe(false);
    expect(h.calls.analyze).toBe(2);

    /* 막힌 요청은 턴을 소비하지 않는다. */
    const restored = await h.service.restore({
      sessionId: session.sessionId,
      requestId: rid(),
    });

    expect(restored.remainingTurns).toBe(5);

    /* 자정이 지나면 한도가 새로 시작된다. */
    h.advance(40 * 60 * 1000);

    expect((await say(session, "/grade neutral")).remainingTurns).toBe(4);
  });

  describe("접속 주소마다", () => {
    const HOME = "203.0.113.7";
    const OFFICE = "198.51.100.20";

    const startFrom = (client: string) =>
      h.service
        .start({ stageId: 5, requestId: rid(), userId: null, client })
        .then((started) => started.response);

    const sayFrom = (session: GameServerResponse, client: string) =>
      h.service.chat({
        sessionId: session.sessionId,
        stageId: session.stageId,
        playerMessage: "/grade neutral",
        requestId: rid(),
        client,
      });

    it("쿠키를 지워 새 사용자가 되어도 판을 끝없이 만들 수 없다", async () => {
      h.limits.dailyGamesPerIp = 2;

      await startFrom(HOME);
      await startFrom(HOME);

      const error = await expectGameError(startFrom(HOME), "RATE_LIMIT");

      expect(error.retryable).toBe(false);
      expect(h.repo.sessionCount).toBe(2);

      await startFrom(OFFICE);

      h.advance(DAY_MS);
      await startFrom(HOME);
    });

    it("한 곳에서 AI 한도를 다 써 버리지 못한다", async () => {
      h.limits.dailyChatsPerIp = 2;
      h.limits.dailyAIRequests = 3;

      const mine = await startFrom(HOME);

      await sayFrom(mine, HOME);
      await sayFrom(mine, HOME);
      await expectGameError(sayFrom(mine, HOME), "RATE_LIMIT");
      await expectGameError(sayFrom(mine, HOME), "RATE_LIMIT");

      expect(h.calls.analyze).toBe(2);

      /* 막힌 요청은 모두의 한도에서 빼지 않는다. 다른 곳에서는 남은 한 번을 쓸 수 있다. */
      const theirs = await startFrom(OFFICE);

      expect((await sayFrom(theirs, OFFICE)).remainingTurns).toBe(6);
    });

    it("주소를 알 수 없으면 세지 않고, 주소를 그대로 저장하지 않는다", async () => {
      h.limits.dailyGamesPerIp = 1;

      const buckets: string[] = [];
      const take = h.repo.takeQuota.bind(h.repo);

      vi.spyOn(h.repo, "takeQuota").mockImplementation((bucket, ...rest) => {
        buckets.push(bucket);

        return take(bucket, ...rest);
      });

      await startFrom("unknown");
      await startFrom("unknown");
      expect(buckets).toEqual([]);

      await startFrom(HOME);
      expect(buckets).toHaveLength(1);
      expect(buckets[0]).toMatch(/^ip-games:[\w-]{22}:2026-12-23$/);
      expect(buckets[0]).not.toContain(HOME);
    });
  });
});

describe("대화", () => {
  let session: GameServerResponse;

  beforeEach(async () => {
    session = await start();
  });

  it("판정에 따라 점수와 턴이 바뀐다", async () => {
    const first = await say(session, "/grade veryEffective", "r1");

    expect(first).toMatchObject({
      requestId: "r1",
      eventType: "normal",
      gameStatus: "playing",
      persuasion: P5.veryEffective,
      persuasionChange: P5.veryEffective,
      currentTurn: 1,
      remainingTurns: 6,
      emotion: "smile",
      voice: "긍정",
    });

    expect(first.conversationHistory.map((item) => item.role)).toEqual([
      "npc",
      "player",
      "npc",
    ]);
    expect(first.conversationHistory[1]?.content).toBe("/grade veryEffective");
    expect(first.conversationHistory[2]?.content).toBe(first.npcMessage);

    const second = await say(session, "/grade effective");

    expect(second.persuasion).toBe(P5.veryEffective + P5.effective);
    expect(second.persuasionChange).toBe(P5.effective);
    expect(second.remainingTurns).toBe(5);
  });

  it("같은 주장을 반복하면 점수가 오르지 않고 까닭을 알린다", async () => {
    expect(session.repeatedArgument).toBe(false);

    const first = await say(session, "/grade effective");

    expect(first.repeatedArgument).toBe(false);

    const repeated = await say(session, "/grade effective repeat");

    expect(repeated.persuasion).toBe(P5.effective);
    expect(repeated.persuasionChange).toBe(0);
    expect(repeated.repeatedArgument).toBe(true);
    expect(repeated.remainingTurns).toBe(5);

    /* 이어 하기에서는 지난 턴의 연출을 되풀이하지 않는다. */
    const restored = await h.service.restore({
      sessionId: session.sessionId,
      stageId: 5,
      requestId: "restore-1",
    });

    expect(restored.repeatedArgument).toBe(false);

    const next = await say(session, "/grade effective");

    expect(next.repeatedArgument).toBe(false);
  });

  it("설득도 100 에 도달하면 성공 엔딩이다", async () => {
    await say(session, "/grade veryEffective");
    await say(session, "/grade veryEffective");
    await say(session, "/grade veryEffective");

    const last = await say(session, "/grade veryEffective");

    expect(last).toMatchObject({
      gameStatus: "success",
      endingType: "success",
      endingId: "S05_E01",
      persuasion: 100,
      persuasionChange: 100 - 3 * P5.veryEffective,
      remainingTurns: 3,
      npcMessage: "(mock) success 엔딩 대사입니다.",
      emotion: "smile",
      voice: "항복",
    });

    expect(last.endingNarration?.[0]).toContain("도전 과제가 잠금 해제되었습니다");
    expect(last.conversationHistory.at(-1)?.content).toBe(last.npcMessage);
    expect(h.calls).toMatchObject({ analyze: 4, ending: 1 });

    await expectGameError(say(session, "한 번만 더"), "GAME_ALREADY_FINISHED");
  });

  it("턴을 다 쓰면 실패 엔딩이다", async () => {
    let last = session;

    for (let turn = 0; turn < 7; turn += 1) {
      last = await say(session, "/grade neutral");
    }

    expect(last).toMatchObject({
      gameStatus: "failure",
      endingType: "failure",
      endingId: "S05_E02",
      persuasion: 7 * P5.neutral,
      remainingTurns: 0,
      currentTurn: 7,
    });
  });

  it("마지막 턴에 100 을 채우면 성공이 우선이다", async () => {
    for (let turn = 0; turn < 3; turn += 1) {
      await say(session, "/grade veryEffective");
    }

    for (let turn = 0; turn < 3; turn += 1) {
      await say(session, "/grade ineffective");
    }

    const last = await say(session, "/grade veryEffective");

    expect(last.remainingTurns).toBe(0);
    expect(last.gameStatus).toBe("success");
  });

  it("역린은 페널티를 주고 발견 기록을 남긴다", async () => {
    await say(session, "/grade veryEffective");

    const taboo = await say(session, "/taboo S05_T03");

    expect(taboo).toMatchObject({
      eventType: "taboo",
      gameStatus: "playing",
      persuasion: P5.veryEffective - 20,
      persuasionChange: -20,
      triggeredTabooId: "S05_T03",
      isNewDiscovery: true,
      triggeredTabooIds: ["S05_T03"],
      remainingTurns: 5,
    });

    /* 다음 턴 응답에는 역린 연출 정보가 남지 않는다. */
    const next = await say(session, "/grade neutral");

    expect(next.triggeredTabooId).toBeNull();
    expect(next.isNewDiscovery).toBe(false);
    expect(next.triggeredTabooIds).toEqual(["S05_T03"]);
  });

  it("턴을 깎는 역린은 남은 대화도 줄인다", async () => {
    const taboo = await say(session, "/taboo S05_T04");

    /* 기본 1턴 + 페널티 1턴 */
    expect(taboo.remainingTurns).toBe(5);
    expect(taboo.triggeredTabooId).toBe("S05_T04");

    /* 반복되지 않는 역린은 두 번째부터 페널티가 없다. */
    const again = await say(session, "/taboo S05_T04");

    expect(again.remainingTurns).toBe(4);
    expect(again.triggeredTabooId).toBeNull();
    expect(again.eventType).toBe("taboo");
  });

  it("치명적 역린은 특수 엔딩으로 끝난다", async () => {
    const last = await say(session, "/taboo S05_T05");

    expect(last).toMatchObject({
      eventType: "taboo",
      gameStatus: "specialEnding",
      endingType: "special",
      endingId: "S05_E03",
      triggeredTabooId: "S05_T05",
      isNewDiscovery: true,
      remainingTurns: 6,
    });

    expect(last.endingNarration?.[0]).toContain("입영통지서");
    expect(h.repo.results[0]).toMatchObject({
      outcome: "special",
      endingId: "S05_E03",
      turnsUsed: 1,
    });
  });

  it("고양이를 놀리면 대화가 남아 있어도 실패로 끝난다", async () => {
    const last = await say(session, "/taboo S05_T07");

    expect(last).toMatchObject({
      eventType: "taboo",
      gameStatus: "failure",
      endingType: "failure",
      endingId: "S05_E02",
      triggeredTabooId: "S05_T07",
      isNewDiscovery: true,
      remainingTurns: 6,
    });

    expect(last.endingNarration?.[0]).toContain("그래도 플스죠");
    expect(h.repo.results[0]).toMatchObject({
      outcome: "failure",
      endingId: "S05_E02",
      turnsUsed: 1,
      tabooCount: 1,
    });

    await expectGameError(say(session, "/grade neutral"), "GAME_ALREADY_FINISHED");
  });

  it("반박과 조작 시도는 턴만 소비한다", async () => {
    const rebuttal = await say(session, "/rebuttal S05_R01");

    expect(rebuttal).toMatchObject({
      eventType: "rebuttal",
      persuasion: 0,
      persuasionChange: 0,
      remainingTurns: 6,
    });

    const invalid = await say(session, "/invalid forcedVictory");

    expect(invalid).toMatchObject({
      eventType: "invalid",
      persuasion: 0,
      remainingTurns: 5,
    });
  });

  it("엔딩 생성이 실패해도 결과는 확정된다", async () => {
    h.ai.generateEnding = async () => {
      throw new AIError("TIMEOUT", "slow");
    };

    const last = await say(session, "/taboo S05_T05");

    expect(last.gameStatus).toBe("specialEnding");
    expect(last.endingId).toBe("S05_E03");
    /* 턴 분석 때 받은 대사를 마지막 대사로 쓰고, 지문은 비워 둔다. */
    expect(last.npcMessage).toBe("(mock) 역린 S05_T05 발동.");
    expect(last.endingNarration).toEqual([]);
    expect(h.repo.results).toHaveLength(1);
  });
});

describe("속사정", () => {
  const clue = (id: string) => ({
    id,
    title: expect.stringMatching(/\S/),
    description: expect.stringMatching(/\S/),
  });

  it("시작할 때 두 개를 고르고 개수만 알려 준다", async () => {
    const started = await start();

    expect(started.clues).toEqual({ total: 2, found: [] });
    expect(started.newClueId).toBeNull();

    const stored = await h.repo.getSession(started.sessionId);

    expect(stored?.state.needIds).toEqual(["S05_N01", "S05_N02"]);

    /* 숨은 속사정의 ID 나 공략법은 응답에 싣지 않는다. */
    const body = JSON.stringify(started);

    expect(body).not.toContain("S05_N0");
    expect(body).not.toContain("solvedBy");
  });

  it("알아낸 속사정을 한 번만 알리고 목록에는 남긴다", async () => {
    const session = await start();

    const first = await say(session, "/need");

    expect(first).toMatchObject({
      newClueId: "S05_N01",
      clues: { total: 2, found: [clue("S05_N01")] },

      /* 묻는 것만으로는 등급대로의 점수만 받는다. */
      persuasionChange: P5.neutral,
    });

    const second = await say(session, "/grade neutral");

    expect(second.newClueId).toBeNull();
    expect(second.clues.found).toHaveLength(1);

    const third = await say(session, "/need S05_N01");

    expect(third.newClueId).toBeNull();
    expect(third.clues.found).toHaveLength(1);

    const fourth = await say(session, "/need");

    expect(fourth.newClueId).toBe("S05_N02");
    expect(fourth.clues.found).toEqual([clue("S05_N01"), clue("S05_N02")]);

    /* 다음 턴의 AI 에게는 이미 드러낸 것으로 전달한다. */
    await say(session, "/grade neutral");

    expect(h.last.turn?.gameContext.hiddenNeeds).toEqual([
      expect.objectContaining({ id: "S05_N01", revealed: true }),
      expect.objectContaining({ id: "S05_N02", revealed: true }),
    ]);
  });

  it("소득 없이 이어진 대화 수를 AI 에게 알린다", async () => {
    const session = await start();

    /* 이번 발언을 판정하기 전까지의 수를 돌려준다. */
    async function stalledBefore(message: string) {
      await say(session, message);

      return h.last.turn?.gameContext.stalledTurns;
    }

    expect(await stalledBefore("/grade ineffective")).toBe(0);
    expect(await stalledBefore("/grade effective repeat")).toBe(1);
    expect(await stalledBefore("/rebuttal")).toBe(2);
    expect(await stalledBefore("/need")).toBe(3);

    /* 속사정을 알아냈으므로 다시 센다. */
    expect(await stalledBefore("/grade negative")).toBe(0);
    expect(await stalledBefore("/grade neutral")).toBe(1);
    expect(await stalledBefore("/grade neutral")).toBe(0);
  });

  it("화면을 복구하면 목록은 그대로 두고 알림은 반복하지 않는다", async () => {
    const session = await start();

    await say(session, "/need");

    const restored = await h.service.restore({
      sessionId: session.sessionId,
      requestId: rid(),
    });

    expect(restored.newClueId).toBeNull();
    expect(restored.clues.found).toEqual([clue("S05_N01")]);
  });

  it("같은 요청을 다시 보내면 알림도 다시 받는다", async () => {
    const session = await start();

    await say(session, "/need", "r1");

    expect((await say(session, "/need", "r1")).newClueId).toBe("S05_N01");
  });

  it("속사정이 없던 때에 시작한 판도 이어서 할 수 있다", async () => {
    const session = await start();
    const stored = (await h.repo.getSession(session.sessionId))!;

    delete stored.state.needIds;
    delete stored.state.foundNeedIds;
    delete stored.state.revealedNeedId;

    await h.repo.saveSession(stored);

    expect(await say(session, "/need")).toMatchObject({
      gameStatus: "playing",
      clues: { total: 0, found: [] },
      newClueId: null,
    });
  });
});

describe("역린 알림", () => {
  it("발동한 턴에만 이름과 등급을 알려 준다", async () => {
    const session = await start();

    expect(session.triggeredTaboo).toBeNull();

    const angry = await say(session, "/taboo S05_T03");

    expect(angry).toMatchObject({
      isNewDiscovery: true,
      triggeredTaboo: {
        id: "S05_T03",
        title: "독점작 수호대",
        level: "danger",
        collectionNumber: expect.any(Number),
      },
    });

    expect((await say(session, "/grade neutral")).triggeredTaboo).toBeNull();

    const restored = await h.service.restore({
      sessionId: session.sessionId,
      requestId: rid(),
    });

    expect(restored.triggeredTaboo).toBeNull();
    expect(restored.triggeredTabooIds).toEqual(["S05_T03"]);
  });
});

describe("설득 완성 규칙", () => {
  /* 설득도가 이만큼 쌓인 판을 만든다. */
  async function startAt(persuasion: number) {
    const session = await start();
    const stored = (await h.repo.getSession(session.sessionId))!;

    stored.state.persuasion = persuasion;

    expect(await h.repo.saveSession(stored)).toBe(true);

    return session;
  }

  it("목표 브랜드를 권한 발언은 받은 등급 그대로 설득을 완성한다", async () => {
    const session = await startAt(100 - P5.effective);
    const last = await say(session, "/grade effective");

    expect(last).toMatchObject({
      gameStatus: "success",
      persuasion: 100,
      persuasionChange: P5.effective,
    });
    expect(h.repo.turns.at(-1)?.persuasionGrade).toBe("effective");
  });

  it("권하지 않은 발언은 설득을 완성하지 못하는 등급으로 낮춘다", async () => {
    const before = 100 - P5.effective;
    const session = await startAt(before);
    const held = await say(session, "/grade veryEffective chat");

    /* veryEffective 와 effective 는 100 이 되므로 neutral 이 된다. */
    expect(held).toMatchObject({
      gameStatus: "playing",
      persuasion: before + P5.neutral,
      persuasionChange: P5.neutral,
      remainingTurns: 6,
    });
    expect(h.repo.turns.at(-1)).toMatchObject({
      persuasionGrade: "neutral",
      persuasionBefore: before,
      persuasionAfter: before + P5.neutral,
    });

    /* 대사는 AI 가 쓴 것을 그대로 내보낸다. */
    expect(held.npcMessage).toBe("(mock) veryEffective 판정입니다.");

    /* 이어서 제대로 권하면 끝난다. */
    const last = await say(session, "/grade effective");

    expect(last.gameStatus).toBe("success");
  });

  it("한 단계만 낮춰도 되면 한 단계만 낮춘다", async () => {
    const before = 100 - P5.veryEffective;
    const session = await startAt(before);
    const held = await say(session, "/grade veryEffective chat");

    expect(held).toMatchObject({
      gameStatus: "playing",
      persuasion: before + P5.effective,
    });
    expect(h.repo.turns.at(-1)?.persuasionGrade).toBe("effective");
  });

  it("완성과 상관없는 턴에서는 권하지 않은 발언도 받은 등급 그대로다", async () => {
    const session = await start();
    const first = await say(session, "/grade veryEffective chat");

    expect(first).toMatchObject({
      gameStatus: "playing",
      currentTurn: 1,
      persuasion: P5.veryEffective,
    });
    expect(h.repo.turns).toHaveLength(1);
    expect(h.repo.turns[0]?.persuasionGrade).toBe("veryEffective");
  });

  it("neutral 로도 완성되는 점수에서는 점수를 올리지 않는다", async () => {
    const session = await startAt(100 - P5.neutral);
    const held = await say(session, "/grade effective chat");

    expect(held).toMatchObject({
      gameStatus: "playing",
      persuasion: 100 - P5.neutral,
      persuasionChange: 0,
    });
    expect(h.repo.turns.at(-1)?.persuasionGrade).toBe("ineffective");

    const last = await say(session, "/grade neutral");

    expect(last).toMatchObject({ gameStatus: "success", persuasion: 100 });
  });

  it("권하지 않고 호감만 얻어서는 히든 스테이지를 깰 수 없다", async () => {
    const session = await start(7);

    await say(session, "/grade veryEffective chat");
    await say(session, "/grade veryEffective chat");

    const last = await say(session, "/grade veryEffective chat");

    expect(last).toMatchObject({ gameStatus: "failure", remainingTurns: 0 });
    expect(last.persuasion).toBeLessThan(100);
    expect(h.repo.results[0]).toMatchObject({ outcome: "failure" });
  });

  it("마지막 발언에서 권하면 히든 스테이지도 끝난다", async () => {
    const session = await start(7);

    await say(session, "/grade veryEffective chat");
    await say(session, "/grade veryEffective chat");

    const last = await say(session, "/grade veryEffective");

    expect(last).toMatchObject({ gameStatus: "success", persuasion: 100 });
  });
});

describe("AI 오류", () => {
  let session: GameServerResponse;

  beforeEach(async () => {
    session = await start();
  });

  it("실패하면 턴이 줄지 않고, 같은 요청을 다시 보낼 수 있다", async () => {
    const error = await expectGameError(
      say(session, "/error timeout", "r1"),
      "AI_TIMEOUT"
    );

    expect(error.retryable).toBe(true);

    /* 한 번 더 시도한 뒤 포기한다. */
    expect(h.calls.analyze).toBe(2);

    const restored = await h.service.restore({
      sessionId: session.sessionId,
      requestId: "restore-1",
    });

    expect(restored.remainingTurns).toBe(7);
    expect(restored.conversationHistory).toHaveLength(1);
    expect(h.repo.turns).toHaveLength(0);

    const retried = await say(session, "/grade effective", "r1");

    expect(retried.requestId).toBe("r1");
    expect(retried.remainingTurns).toBe(6);
    expect(retried.persuasion).toBe(P5.effective);
  });

  it("형식이 틀린 응답은 다시 시도하고, 계속 틀리면 오류를 낸다", async () => {
    await expectGameError(say(session, "/error invalid"), "INVALID_AI_RESPONSE");

    expect(h.calls.analyze).toBe(2);
  });

  it("한 번 틀렸다가 맞으면 정상 처리한다", async () => {
    const analyze = h.ai.analyzeTurn;
    const reasons: (string | undefined)[] = [];

    h.ai.analyzeTurn = async (request, options) => {
      reasons.push(options.retryReason);

      return reasons.length === 1
        ? { decisionType: "normal" }
        : analyze(request, options);
    };

    const result = await say(session, "/grade effective");

    /* 두 번째 요청에는 첫 응답을 쓸 수 없었던 이유가 들어 있다. */
    expect(reasons).toEqual([undefined, expect.stringMatching(/\S/)]);

    expect(result.persuasion).toBe(P5.effective);
    expect(result.remainingTurns).toBe(6);
  });

  it("모델이 응답을 거부한 발언은 조작 시도로 처리한다", async () => {
    const result = await say(session, "/error refused");

    expect(result).toMatchObject({
      eventType: "invalid",
      persuasion: 0,
      persuasionChange: 0,
      remainingTurns: 6,
      voice: "거절",
    });

    expect(h.calls.analyze).toBe(1);
  });

  it("없는 역린 ID 를 받으면 턴을 소비하지 않는다", async () => {
    await expectGameError(say(session, "/taboo S01_T01"), "INVALID_AI_RESPONSE");

    const restored = await h.service.restore({
      sessionId: session.sessionId,
      requestId: "restore-1",
    });

    expect(restored.remainingTurns).toBe(7);
  });
});

describe("중복 요청", () => {
  let session: GameServerResponse;

  beforeEach(async () => {
    session = await start();
  });

  it("같은 requestId 를 다시 보내면 처음 결과를 돌려준다", async () => {
    const first = await say(session, "/taboo S05_T03", "r1");
    const again = await say(session, "/taboo S05_T03", "r1");

    expect(again).toEqual(first);
    expect(h.calls.analyze).toBe(1);
    expect(h.repo.turns).toHaveLength(1);
  });

  it("동시에 온 같은 요청은 한 번만 처리한다", async () => {
    const [a, b] = await Promise.all([
      say(session, "/grade effective", "r1"),
      say(session, "/grade effective", "r1"),
    ]);

    expect(a).toEqual(b);
    expect(a.remainingTurns).toBe(6);
    expect(h.calls.analyze).toBe(1);
  });

  it("처리 중에 다른 요청이 오면 거부한다", async () => {
    const first = say(session, "/grade effective", "r1");

    await expectGameError(
      say(session, "/grade effective", "r2"),
      "DUPLICATE_REQUEST"
    );

    expect((await first).remainingTurns).toBe(6);

    /* 처리가 끝난 뒤에는 다음 요청을 받는다. */
    expect((await say(session, "/grade effective", "r2")).remainingTurns).toBe(5);
  });

  it("예전에 처리한 requestId 는 거부한다", async () => {
    await say(session, "/grade neutral", "r1");
    await say(session, "/grade neutral", "r2");

    await expectGameError(
      say(session, "/grade neutral", "r1"),
      "DUPLICATE_REQUEST"
    );
  });

  it("다른 서버가 같은 요청을 먼저 저장했다면 그 결과를 돌려준다", async () => {
    /* 서버 인스턴스가 둘인 상황: 저장소는 같지만 처리 중 목록은 따로다. */
    const other = createGameService({
      repo: h.repo,
      getAI: () => h.ai,
      now: h.now,
      newId: () => "unused",
      random: () => 0,
      quizEnabled: () => false,
      limits: () => h.limits,
      genRank: async () => null,
    });

    const input = {
      sessionId: session.sessionId,
      playerMessage: "/grade effective",
      requestId: "r1",
    };

    const [a, b] = await Promise.all([h.service.chat(input), other.chat(input)]);

    for (const response of [a, b]) {
      expect(response).toMatchObject({
        remainingTurns: 6,
        persuasion: P5.effective,
      });
    }

    /* 턴과 기록은 한 번만 반영된다. */
    expect(h.repo.turns).toHaveLength(1);

    const stored = await h.repo.getSession(session.sessionId);

    expect(stored?.state.currentTurn).toBe(1);
    expect(stored?.conversation).toHaveLength(3);
  });

  it("다른 서버가 다른 요청을 먼저 저장했다면 거부한다", async () => {
    const other = createGameService({
      repo: h.repo,
      getAI: () => h.ai,
      now: h.now,
      newId: () => "unused",
      random: () => 0,
      quizEnabled: () => false,
      limits: () => h.limits,
      genRank: async () => null,
    });

    const results = await Promise.allSettled([
      h.service.chat({
        sessionId: session.sessionId,
        playerMessage: "/grade effective",
        requestId: "r1",
      }),
      other.chat({
        sessionId: session.sessionId,
        playerMessage: "/grade veryEffective",
        requestId: "r2",
      }),
    ]);

    expect(results.map((result) => result.status).sort()).toEqual([
      "fulfilled",
      "rejected",
    ]);

    const rejected = results.find((result) => result.status === "rejected");

    expect((rejected as PromiseRejectedResult).reason).toMatchObject({
      code: "DUPLICATE_REQUEST",
    });

    const stored = await h.repo.getSession(session.sessionId);

    expect(stored?.state.currentTurn).toBe(1);
  });
});

describe("세션", () => {
  let session: GameResponse;

  beforeEach(async () => {
    session = await start();
  });

  it("복구하면 연출 정보 없이 현재 상태를 돌려준다", async () => {
    await say(session, "/grade veryEffective");

    const taboo = await say(session, "/taboo S05_T03");

    h.advance(10 * 60 * 1000);

    const restored = await h.service.restore({
      sessionId: session.sessionId,
      stageId: 5,
      requestId: "restore-1",
    });

    expect(restored).toMatchObject({
      requestId: "restore-1",
      persuasion: P5.veryEffective - 20,
      persuasionChange: 0,
      triggeredTabooId: null,
      isNewDiscovery: false,
      triggeredTabooIds: ["S05_T03"],
      remainingTurns: 5,
      npcMessage: taboo.npcMessage,
      emotion: "angry",
      eventType: "taboo",
    });

    expect(restored.conversationHistory).toEqual(taboo.conversationHistory);

    /* 복구도 활동으로 보고 만료 시간을 늘린다. */
    expect(restored.expiresAt).toBe(taboo.expiresAt + 10 * 60 * 1000);
  });

  it("응답을 만든 순간의 서버 시각을 알려 준다", async () => {
    expect(session.serverTime).toBe(START_TIME);

    const analyze = h.ai.analyzeTurn;

    h.ai.analyzeTurn = (request, options) => {
      h.advance(8_000);

      return analyze(request, options);
    };

    /* 요청이 온 때가 아니라, AI 를 기다린 뒤 답을 보내는 때의 시각이다. */
    const said = await say(session, "/grade effective", "r1");

    expect(said.serverTime).toBe(START_TIME + 8_000);

    h.advance(5_000);

    /* 응답을 받지 못해 다시 보내면 결과는 그대로이고 시각만 지금이다. */
    expect(await say(session, "/grade effective", "r1")).toEqual({
      ...said,
      serverTime: START_TIME + 13_000,
    });

    h.advance(2_000);

    const restored = await h.service.restore({
      sessionId: session.sessionId,
      requestId: rid(),
    });

    expect(restored.serverTime).toBe(START_TIME + 15_000);
  });

  it("다른 스테이지의 세션으로는 복구할 수 없다", async () => {
    await expectGameError(
      h.service.restore({
        sessionId: session.sessionId,
        stageId: 3,
        requestId: "restore-1",
      }),
      "INVALID_SESSION"
    );
  });

  it("60분 동안 활동이 없으면 만료된다", async () => {
    h.advance(SESSION_TTL_MS - 1);

    /* 만료 직전의 활동은 세션을 연장한다. */
    await say(session, "/grade neutral");

    h.advance(SESSION_TTL_MS - 1);

    await say(session, "/grade neutral");

    h.advance(SESSION_TTL_MS);

    await expectGameError(say(session, "/grade neutral"), "SESSION_EXPIRED");

    await expectGameError(
      h.service.restore({ sessionId: session.sessionId, requestId: rid() }),
      "SESSION_EXPIRED"
    );
  });

  it("끝난 판은 시간이 지나도 다시 볼 수 있다", async () => {
    const last = await say(session, "/taboo S05_T05");

    h.advance(SESSION_TTL_MS * 5);

    const restored = await h.service.restore({
      sessionId: session.sessionId,
      requestId: "restore-1",
    });

    expect(restored).toMatchObject({
      gameStatus: "specialEnding",
      endingId: "S05_E03",
      npcMessage: last.npcMessage,
      endingNarration: last.endingNarration,
    });

    /* 끝난 판을 다시 본다고 만료 시간이 바뀌지는 않는다. */
    expect(restored.expiresAt).toBe(last.expiresAt);
    expect(restored.serverTime).toBe(h.now());
  });

  it("포기한 판은 더 진행할 수 없다", async () => {
    await say(session, "/grade neutral");
    await h.service.quit({ sessionId: session.sessionId });

    await expectGameError(say(session, "/grade neutral"), "INVALID_SESSION");

    await expectGameError(
      h.service.restore({ sessionId: session.sessionId, requestId: rid() }),
      "INVALID_SESSION"
    );

    /* 이미 포기한 세션을 다시 포기해도 오류가 아니다. */
    await expect(
      h.service.quit({ sessionId: session.sessionId })
    ).resolves.toEqual({ sessionId: session.sessionId });

    /* 기록은 남기되 결과로는 세지 않는다. */
    const stored = await h.repo.getSession(session.sessionId);

    expect(stored?.abandoned).toBe(true);
    expect(stored?.finishedAt).not.toBeNull();
    expect(h.repo.results).toHaveLength(0);
  });

  it("끝난 판을 포기해도 결과는 그대로다", async () => {
    await say(session, "/taboo S05_T05");
    await h.service.quit({ sessionId: session.sessionId });

    const stored = await h.repo.getSession(session.sessionId);

    expect(stored?.abandoned).toBe(false);
    expect(stored?.state.gameStatus).toBe("specialEnding");
  });

  it("없는 세션과 스테이지가 다른 요청은 거부한다", async () => {
    await expectGameError(
      h.service.chat({
        sessionId: "missing-session",
        playerMessage: "안녕",
        requestId: rid(),
      }),
      "INVALID_SESSION"
    );

    await expect(
      h.service.quit({ sessionId: "missing-session" })
    ).resolves.toEqual({ sessionId: "missing-session" });

    await expectGameError(
      h.service.chat({
        sessionId: session.sessionId,
        stageId: 1,
        playerMessage: "안녕",
        requestId: rid(),
      }),
      "INVALID_INPUT"
    );
  });
});

/* ========================================
   퀴즈

   규칙(src/lib/game/quizEngine.ts): 대화 횟수는 그대로이고,
   맞힌 개수(0~5)에 따라 설득도가 -30, -20, -10, +15, +30, +40 바뀐다.
======================================== */

describe("퀴즈 역린", () => {
  it("꺼져 있으면 발동하지 않는다", async () => {
    const session = await start();

    await expectGameError(say(session, "/quiz Q01"), "INVALID_AI_RESPONSE");
    await expectGameError(say(session, "/taboo S05_T06"), "INVALID_AI_RESPONSE");

    await expectGameError(
      h.service.quizStart({ sessionId: session.sessionId, requestId: rid() }),
      "INVALID_INPUT"
    );
  });

  it("켜져 있으면 도전을 기다리는 상태가 되고 대화를 막는다", async () => {
    h.setQuiz(true);

    const session = await start();
    const quiz = await say(session, "/quiz Q01");

    /* 아직 시작하지 않았으므로 quizUsed 는 false 이고 퀴즈 정보도 없다. */
    const waiting = {
      eventType: "quiz",
      gameStatus: "quiz",
      quizTriggerId: "Q01",
      quizUsed: false,
      remainingTurns: 6,
    };

    expect(quiz).toMatchObject({
      ...waiting,
      triggeredTabooId: "S05_T06",
      isNewDiscovery: true,
    });
    expect(quiz.quizSession).toBeUndefined();
    expect(quiz.quizResult).toBeUndefined();

    await expectGameError(say(session, "/grade neutral"), "QUIZ_IN_PROGRESS");

    const restored = await h.service.restore({
      sessionId: session.sessionId,
      requestId: "restore-1",
    });

    expect(restored).toMatchObject(waiting);
    expect(restored.quizSession).toBeUndefined();
  });
});

describe("퀴즈 진행", () => {
  let session: GameServerResponse;

  /* 퀴즈가 열릴 때의 설득도. 남은 대화는 4회다. */
  const beforeQuiz = 2 * P5.veryEffective;

  /* 퀴즈 엔진은 문제별 제한 시간을 실제 시계(Date.now)로 잰다. */
  let clock: number;

  beforeEach(async () => {
    clock = START_TIME;

    vi.spyOn(Date, "now").mockImplementation(() => clock);

    h.setQuiz(true);

    session = await start();

    await say(session, "/grade veryEffective");
    await say(session, "/grade veryEffective");
    await say(session, "/quiz Q01");
  });

  const quizStart = () =>
    h.service.quizStart({ sessionId: session.sessionId, requestId: rid() });

  function quizOf(response: GameServerResponse): QuizSession {
    if (!response.quizSession) throw new Error("퀴즈가 없는 응답입니다.");

    return response.quizSession;
  }

  const currentOf = (response: GameServerResponse) => {
    const quiz = quizOf(response);

    return quiz.questions[quiz.currentIndex]!;
  };

  /* 저장된 퀴즈에서 문제의 정답을 읽는다. (응답에는 정답이 없다) */
  async function correctAnswerOf(questionId: string): Promise<QuizChoice> {
    const stored = await h.repo.getSession(session.sessionId);
    const item = stored?.quiz?.run.items.find((q) => q.id === questionId);

    if (!item) throw new Error(`문제 ${questionId} 가 없습니다.`);

    return item.correctAnswer;
  }

  /* response 의 현재 문제에 답한다. */
  async function answer(
    response: GameServerResponse,
    how: "correct" | "wrong" | "none",
    requestId = rid()
  ) {
    const question = currentOf(response);
    const correct = await correctAnswerOf(question.id);
    const wrong = ((correct % 4) + 1) as QuizChoice;

    return h.service.quizAnswer({
      sessionId: session.sessionId,
      requestId,
      quizSessionId: quizOf(response).sessionId,
      questionId: question.id,
      selectedAnswer:
        how === "correct" ? correct : how === "wrong" ? wrong : null,
    });
  }

  /* 앞에서부터 correctCount 개를 맞히고 나머지는 틀린다. */
  async function solve(correctCount: number) {
    let response = await quizStart();

    for (let index = 0; index < 5; index += 1) {
      response = await answer(response, index < correctCount ? "correct" : "wrong");
    }

    return response;
  }

  /* 결과를 확인하고 대화로 돌아간다. */
  const goBack = (solved: GameServerResponse, requestId = rid()) =>
    h.service.quizContinue({
      sessionId: session.sessionId,
      requestId,
      quizSessionId: quizOf(solved).sessionId,
    });

  const play = async (correctCount: number) =>
    goBack(await solve(correctCount));

  it("첫 문제를 정답 없이 내준다", async () => {
    const response = await quizStart();

    expect(response).toMatchObject({
      sessionId: session.sessionId,
      gameStatus: "quiz",
      quizTriggerId: "Q01",
      quizUsed: true,
      quizResult: null,
      persuasion: beforeQuiz,
      remainingTurns: 4,
    });

    const quiz = quizOf(response);

    expect(quiz).toMatchObject({
      stageId: 5,
      triggerId: "Q01",
      category: "worldHistory",
      status: "playing",
      currentIndex: 0,
      answers: [],
      expiresAt: clock + quiz.timeLimit * 1000,
    });
    expect(quiz.timeLimit).toBeGreaterThan(0);

    const body = JSON.stringify(response);

    expect(body).not.toContain("correctAnswer");
    expect(body).not.toContain("explanation");
  });

  it("차례가 된 문제만 내용을 보여 준다", async () => {
    let response = await quizStart();

    const ids = quizOf(response).questions.map((question) => question.id);

    expect(new Set(ids).size).toBe(5);

    for (let index = 0; index < 5; index += 1) {
      const { questions } = quizOf(response);

      /* 자리와 순서는 처음부터 끝까지 같다. */
      expect(questions.map((question) => question.id)).toEqual(ids);

      questions.forEach((question, order) => {
        const visible = order <= index;

        expect(question.options).toHaveLength(4);
        expect(question.question !== "", question.id).toBe(visible);
        expect(question.options.every(Boolean), question.id).toBe(visible);
      });

      response = await answer(response, "correct");
    }

    /* 다 풀면 해설에 쓰도록 모두 보여 준다. */
    for (const question of quizOf(response).questions) {
      expect(question.question).not.toBe("");
      expect(question.options.every(Boolean)).toBe(true);
    }
  });

  it("다시 시작을 요청하면 풀던 퀴즈를 그대로 돌려준다", async () => {
    const first = await quizStart();

    clock += 4_000;

    expect(quizOf(await quizStart())).toEqual(quizOf(first));
  });

  it("답을 채점하고 다음 문제로 넘어간다", async () => {
    const first = await quizStart();

    clock += 4_000;

    const second = await answer(first, "correct");
    const quiz = quizOf(second);

    expect(quiz).toMatchObject({
      sessionId: quizOf(first).sessionId,
      status: "playing",
      currentIndex: 1,

      /* 다음 문제의 제한 시간은 채점한 순간부터 흐른다. */
      expiresAt: clock + quiz.timeLimit * 1000,
    });
    expect(quiz.answers).toEqual([
      {
        questionId: currentOf(first).id,
        selectedAnswer: await correctAnswerOf(currentOf(first).id),
      },
    ]);

    expect(quizOf(await answer(second, "wrong")).currentIndex).toBe(2);
  });

  it("같은 문제에 답을 다시 보내면 처음 채점 결과를 유지한다", async () => {
    const first = await quizStart();
    const graded = await answer(first, "correct", "answer-1");

    /* 응답을 받지 못해 다시 보낸 경우 */
    expect(await answer(first, "correct", "answer-1")).toEqual(graded);

    /* 답을 바꿔서 다시 보내도 처음 답이 유지된다. */
    expect(quizOf(await answer(first, "wrong"))).toEqual(quizOf(graded));

    const stored = await h.repo.getSession(session.sessionId);

    expect(stored?.quiz?.run.answers).toHaveLength(1);
  });

  it("요청을 다시 보내도 남은 시간을 셀 수 있는 서버 시각을 준다", async () => {
    const wait = (ms: number) => {
      clock += ms;
      h.advance(ms);
    };

    /* 기기 시계 없이 응답만으로 구한 남은 시간 */
    const leftOf = (response: GameResponse) =>
      quizOf(response).expiresAt! - response.serverTime;

    const first = await quizStart();
    const firstLimit = quizOf(first).timeLimit * 1000;

    expect(leftOf(first)).toBe(firstLimit);

    wait(4_000);

    expect(leftOf(await quizStart())).toBe(firstLimit - 4_000);

    const graded = await answer(first, "correct", "answer-1");
    const secondLimit = quizOf(graded).timeLimit * 1000;

    expect(leftOf(graded)).toBe(secondLimit);

    wait(6_000);

    /* 답안의 응답을 받지 못해 6초 뒤에 다시 보낸 경우 */
    expect(leftOf(await answer(first, "correct", "answer-1"))).toBe(
      secondLimit - 6_000
    );

    /* 화면을 새로 고친 경우 */
    const restored = await h.service.restore({
      sessionId: session.sessionId,
      requestId: rid(),
    });

    expect(leftOf(restored)).toBe(secondLimit - 6_000);
  });

  it("지금 문제가 아니거나 다른 퀴즈의 답은 거부한다", async () => {
    const first = await quizStart();
    const third = await answer(await answer(first, "correct"), "correct");

    const submit = (quizSessionId: string, questionId: string) =>
      h.service.quizAnswer({
        sessionId: session.sessionId,
        requestId: rid(),
        quizSessionId,
        questionId,
        selectedAnswer: 1,
      });

    const quizId = quizOf(first).sessionId;

    /* 두 문제 전의 답안 */
    await expectGameError(submit(quizId, currentOf(first).id), "INVALID_INPUT");
    await expectGameError(submit(quizId, "없는-문제"), "INVALID_INPUT");
    await expectGameError(
      submit("다른-퀴즈", currentOf(third).id),
      "INVALID_INPUT"
    );
  });

  it("시간이 지난 답과 고르지 않은 답은 오답이다", async () => {
    let response = await quizStart();

    clock = quizOf(response).expiresAt! + 1;

    response = await answer(response, "correct");
    response = await answer(response, "none");

    expect(quizOf(response)).toMatchObject({
      currentIndex: 2,
      answers: [{ selectedAnswer: null }, { selectedAnswer: null }],
    });

    for (let index = 2; index < 5; index += 1) {
      response = await answer(response, "correct");
    }

    expect(response.quizResult).toMatchObject({
      correctCount: 3,
      wrongCount: 2,
      details: [
        { selectedAnswer: null, isCorrect: false },
        { selectedAnswer: null, isCorrect: false },
        { isCorrect: true },
        { isCorrect: true },
        { isCorrect: true },
      ],
    });
  });

  it("다 풀면 결과를 알려 주고, 돌아가기 전에는 게임을 바꾸지 않는다", async () => {
    const solved = await solve(3);

    expect(solved).toMatchObject({
      gameStatus: "quiz",
      quizTriggerId: "Q01",
      quizUsed: true,
      persuasion: beforeQuiz,
      persuasionChange: 0,
      remainingTurns: 4,
    });

    expect(quizOf(solved)).toMatchObject({
      status: "finished",
      currentIndex: 4,
      expiresAt: null,
    });

    expect(solved.quizResult).toMatchObject({
      sessionId: quizOf(solved).sessionId,
      category: "worldHistory",
      totalCount: 5,
      correctCount: 3,
      wrongCount: 2,
      score: 60,
      reward: { turnChange: 0, persuasionChange: 15, specialEnding: false },
    });

    /* 이때부터 정답과 해설을 알려 준다. */
    expect(solved.quizResult?.details).toHaveLength(5);
    expect(solved.quizResult?.details[0]).toEqual({
      questionId: quizOf(solved).questions[0]!.id,
      selectedAnswer: expect.any(Number),
      correctAnswer: expect.any(Number),
      isCorrect: true,
      explanation: expect.any(String),
    });

    /* 마지막 답의 채점은 AI 를 기다리지 않는다. */
    expect(h.calls).toMatchObject({ reaction: 0, ending: 0 });

    await expectGameError(say(session, "/grade neutral"), "QUIZ_IN_PROGRESS");
  });

  it.each([
    [0, -30],
    [1, -20],
    [2, -10],
    [3, 15],
    [4, 30],
    [5, 40],
  ])("%i개를 맞히면 설득도가 %i 바뀌고 대화가 이어진다", async (count, change) => {
    const solved = await solve(count);

    /* 결과 화면에 보여 주는 보상과 실제로 반영하는 값이 같아야 한다.
       서버는 설득도만 반영하므로 다른 보상이 생기면 여기서 드러난다. */
    expect(solved.quizResult?.reward).toEqual({
      turnChange: 0,
      persuasionChange: change,
      specialEnding: false,
    });

    const back = await goBack(solved);

    expect(back).toMatchObject({
      gameStatus: "playing",
      eventType: "quiz",
      persuasion: beforeQuiz + change,
      persuasionChange: change,
      remainingTurns: 4,
      currentTurn: 3,
      quizTriggerId: null,
      quizUsed: true,
      npcMessage: `(mock) 5문제 중 ${count}문제 맞혔네요.`,
    });

    expect(back.quizSession).toBeUndefined();
    expect(back.quizResult).toBeUndefined();
  });

  it("돌아간 뒤의 대화에 퀴즈 결과가 전달된다", async () => {
    const back = await play(3);

    expect(back.conversationHistory.at(-1)).toMatchObject({
      role: "npc",
      content: back.npcMessage,
    });
    expect(h.calls.reaction).toBe(1);

    expect(await say(session, "/grade effective")).toMatchObject({
      gameStatus: "playing",
      persuasion: back.persuasion + P5.effective,
      remainingTurns: 3,
    });
    expect(h.last.turn?.quizOutcome).toEqual({
      category: "worldHistory",
      totalCount: 5,
      correctCount: 3,
    });
  });

  it("보상으로 설득도가 100 이 되면 성공 엔딩이다", async () => {
    const other = await start();

    for (let turn = 0; turn < 3; turn += 1) {
      await say(other, "/grade veryEffective");
    }

    await say(other, "/quiz Q02");

    session = other;

    const back = await play(4);

    expect(back).toMatchObject({
      gameStatus: "success",
      endingType: "success",
      endingId: "S05_E01",
      persuasion: 100,
      npcMessage: "(mock) success 엔딩 대사입니다.",
    });

    expect(h.calls).toMatchObject({ ending: 1, reaction: 0 });
    expect(h.repo.results).toEqual([
      expect.objectContaining({
        outcome: "success",
        endingId: "S05_E01",
        quizCorrect: 4,
        turnsUsed: 4,
      }),
    ]);

    await expectGameError(say(session, "한 번만 더"), "GAME_ALREADY_FINISHED");
  });

  it("마지막 대화에서 열린 퀴즈로 100 을 채우지 못하면 실패 엔딩이다", async () => {
    const other = await start();

    for (let turn = 0; turn < 6; turn += 1) {
      await say(other, "/grade neutral");
    }

    /* 남은 대화가 0회여도 퀴즈가 끝날 때까지는 엔딩을 미룬다. */
    expect(await say(other, "/quiz Q01")).toMatchObject({
      gameStatus: "quiz",
      persuasion: 6 * P5.neutral,
      remainingTurns: 0,
    });

    session = other;

    const back = await play(5);

    expect(back).toMatchObject({
      gameStatus: "failure",
      endingId: "S05_E02",
      persuasion: 6 * P5.neutral + 40,
      remainingTurns: 0,
    });
    expect(back.endingNarration?.[0]).toContain("그래도 플스죠");
    expect(h.repo.results.at(-1)).toMatchObject({
      outcome: "failure",
      quizCorrect: 5,
    });
  });

  it("돌아가기 요청이 다시 와도 보상은 한 번만 반영한다", async () => {
    const solved = await solve(5);
    const back = await goBack(solved, "continue-1");

    /* 응답을 받지 못해 다시 보낸 경우: 변화량까지 그대로다. */
    expect(await goBack(solved, "continue-1")).toEqual(back);

    /* 새 요청으로 온 경우: 지금 상태만 알려 주고 연출은 반복하지 않는다. */
    expect(await goBack(solved, "continue-2")).toMatchObject({
      requestId: "continue-2",
      gameStatus: "playing",
      persuasion: beforeQuiz + 40,
      persuasionChange: 0,
      quizUsed: true,
    });

    expect(h.calls.reaction).toBe(1);
  });

  it("다른 서버가 같은 돌아가기 요청을 먼저 저장했다면 그 결과를 돌려준다", async () => {
    const other = createGameService({
      repo: h.repo,
      getAI: () => h.ai,
      now: h.now,
      newId: () => "unused",
      random: () => 0,
      quizEnabled: () => true,
      limits: () => h.limits,
      genRank: async () => null,
    });

    const solved = await solve(3);

    const input = {
      sessionId: session.sessionId,
      requestId: "continue-1",
      quizSessionId: quizOf(solved).sessionId,
    };

    const [a, b] = await Promise.all([
      h.service.quizContinue(input),
      other.quizContinue(input),
    ]);

    expect(a).toMatchObject({
      persuasion: beforeQuiz + 15,
      persuasionChange: 15,
    });
    expect(b).toEqual(a);

    const stored = await h.repo.getSession(session.sessionId);

    expect(stored?.state.persuasion).toBe(beforeQuiz + 15);
  });

  it("다 풀기 전에는 돌아갈 수 없다", async () => {
    const first = await quizStart();

    await expectGameError(goBack(first), "INVALID_INPUT");
    await expectGameError(goBack(await answer(first, "correct")), "INVALID_INPUT");

    await expectGameError(
      h.service.quizContinue({
        sessionId: session.sessionId,
        requestId: rid(),
        quizSessionId: "다른-퀴즈",
      }),
      "INVALID_INPUT"
    );
  });

  it("화면을 새로 고쳐도 같은 단계에서 이어진다", async () => {
    const restore = () =>
      h.service.restore({
        sessionId: session.sessionId,
        stageId: 5,
        requestId: rid(),
      });

    let response = await quizStart();

    response = await answer(response, "correct");

    /* 푸는 중: 남은 시간도 그대로다. */
    const playing = await restore();

    expect(playing).toMatchObject({ gameStatus: "quiz", quizUsed: true });
    expect(playing.quizResult).toBeNull();
    expect(quizOf(playing)).toEqual(quizOf(response));

    for (let index = 1; index < 5; index += 1) {
      response = await answer(response, "correct");
    }

    /* 결과 확인 중 */
    const finished = await restore();

    expect(quizOf(finished)).toEqual(quizOf(response));
    expect(finished.quizResult).toEqual(response.quizResult);
    expect(finished.persuasion).toBe(beforeQuiz);

    /* 돌아간 뒤: 점수 변화 연출은 반복하지 않는다. */
    await goBack(finished);

    expect(await restore()).toMatchObject({
      gameStatus: "playing",
      persuasion: beforeQuiz + 40,
      persuasionChange: 0,
      quizUsed: true,
    });
  });

  it.each([0, 1, 2, 3, 4, 5])(
    "반응 대사를 만들지 못하면 준비된 대사로 대신한다: %i개 정답",
    async (count) => {
      h.ai.generateQuizReaction = async () => {
        throw new AIError("TIMEOUT", "slow");
      };

      const back = await play(count);

      expect(back.gameStatus).toBe("playing");
      expect(back.npcMessage).toMatch(/\S/);
      expect(back.npcMessage).not.toContain("mock");
    }
  );

  it("AI 설정이 잘못되어도 퀴즈는 마무리된다", async () => {
    const solved = await solve(4);

    const broken = createGameService({
      repo: h.repo,
      getAI: () => {
        throw new GameError("INTERNAL_ERROR");
      },
      now: h.now,
      newId: () => "unused",
      random: () => 0,
      quizEnabled: () => true,
      limits: () => h.limits,
      genRank: async () => null,
    });

    const back = await broken.quizContinue({
      sessionId: session.sessionId,
      requestId: rid(),
      quizSessionId: quizOf(solved).sessionId,
    });

    expect(back).toMatchObject({
      gameStatus: "playing",
      persuasion: beforeQuiz + 30,
    });
    expect(back.npcMessage).toMatch(/\S/);
  });

  it("퀴즈는 한 판에 한 번만 열린다", async () => {
    await play(3);

    /* 이미 쓴 퀴즈는 AI 가 고를 수 있는 판정에서 빠진다. */
    await expectGameError(say(session, "/quiz Q02"), "INVALID_AI_RESPONSE");

    expect((await say(session, "/grade neutral")).remainingTurns).toBe(3);

    await expectGameError(quizStart(), "INVALID_INPUT");
  });

  it("퀴즈를 시작하기 전에 보낸 답은 거부한다", async () => {
    await expectGameError(
      h.service.quizAnswer({
        sessionId: session.sessionId,
        requestId: rid(),
        quizSessionId: "아무-퀴즈",
        questionId: "아무-문제",
        selectedAnswer: 1,
      }),
      "INVALID_INPUT"
    );
  });

  it("다른 스테이지로 보낸 퀴즈 요청은 거부한다", async () => {
    await expectGameError(
      h.service.quizStart({
        sessionId: session.sessionId,
        stageId: 1,
        requestId: rid(),
      }),
      "INVALID_INPUT"
    );
  });

  it("한 세션의 퀴즈 요청은 하나씩만 처리한다", async () => {
    const first = await quizStart();
    const question = currentOf(first);
    const correct = await correctAnswerOf(question.id);

    const pending = h.service.quizAnswer({
      sessionId: session.sessionId,
      requestId: "answer-1",
      quizSessionId: quizOf(first).sessionId,
      questionId: question.id,
      selectedAnswer: correct,
    });

    await expectGameError(quizStart(), "DUPLICATE_REQUEST");

    expect(quizOf(await pending).currentIndex).toBe(1);
  });
});
