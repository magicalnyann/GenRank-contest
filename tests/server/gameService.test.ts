import { beforeEach, describe, expect, it, vi } from "vitest";

import { mockProvider } from "@/lib/ai/mock";
import { AIError } from "@/lib/ai/types";
import { SESSION_TTL_MS } from "@/lib/server/config";
import { GameError } from "@/lib/server/errors";
import { createGameService } from "@/lib/server/gameService";
import { MemorySessionStore } from "@/lib/server/session/memoryStore";

import type { NpcAIProvider } from "@/lib/ai/types";
import type { GameService } from "@/lib/server/gameService";
import type { GameServerResponse } from "@/store/gameStore";
import type { AIErrorCode } from "@/types/ai";

/* ========================================
   게임 서비스 흐름

   AI 는 명령으로 판정을 지정하는 mock 을 쓴다. (src/lib/ai/mock.ts)
   STAGE 05 점수: veryEffective 28, effective 18, neutral 3, 최대 7턴
======================================== */

interface Harness {
  service: GameService;
  store: MemorySessionStore;
  calls: { analyze: number; opening: number; ending: number };
  ai: NpcAIProvider;
  advance(ms: number): void;
  setQuiz(enabled: boolean): void;
}

function createHarness(): Harness {
  let time = 1_700_000_000_000;
  let nextId = 0;
  let quizEnabled = false;

  const calls = { analyze: 0, opening: 0, ending: 0 };

  const ai: NpcAIProvider = {
    name: "test",

    analyzeTurn(request, options) {
      calls.analyze += 1;

      return mockProvider.analyzeTurn(request, options);
    },

    generateOpening(request, options) {
      calls.opening += 1;

      return mockProvider.generateOpening(request, options);
    },

    generateEnding(request, options) {
      calls.ending += 1;

      return mockProvider.generateEnding(request, options);
    },
  };

  const now = () => time;
  const store = new MemorySessionStore(now);

  const service = createGameService({
    store,
    getAI: () => ai,
    now,
    newId: () => `session-${(nextId += 1)}`,
    quizEnabled: () => quizEnabled,
  });

  return {
    service,
    store,
    calls,
    ai,
    advance(ms) {
      time += ms;
    },
    setQuiz(enabled) {
      quizEnabled = enabled;
    },
  };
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

describe("게임 시작", () => {
  it("첫 대사와 초기 상태를 돌려준다", async () => {
    const started = await h.service.start({ stageId: 5, requestId: "start-1" });

    expect(started).toMatchObject({
      sessionId: "session-1",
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

    expect(started.npcMessage).toContain("콘솔 게이머");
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

    expect(h.calls).toEqual({ analyze: 0, opening: 1, ending: 0 });
  });

  it("없는 스테이지는 거부한다", async () => {
    await expectGameError(
      h.service.start({ stageId: 9, requestId: "start-1" }),
      "INVALID_STAGE"
    );

    expect(h.store.size).toBe(0);
  });

  it("AI 가 잠시 안 될 때는 준비된 대사로 시작한다", async () => {
    h.ai.generateOpening = async () => {
      throw new AIError("UNAVAILABLE", "down");
    };

    const started = await h.service.start({ stageId: 5, requestId: "start-1" });

    /* STAGE 05 는 첫 대사 예시가 비어 있어 스테이지 대표 대사를 쓴다. */
    expect(started.npcMessage).toBe("엑박이요…? 풉.");
    expect(started.gameStatus).toBe("playing");
  });

  it("AI 설정 오류는 숨기지 않는다", async () => {
    h.ai.generateOpening = async () => {
      throw new AIError("CONFIG", "OPENAI_API_KEY 가 설정되지 않았습니다.");
    };

    const error = await expectGameError(
      h.service.start({ stageId: 5, requestId: "start-1" }),
      "INTERNAL_ERROR"
    );

    expect(error.retryable).toBe(false);
    expect(h.store.size).toBe(0);
  });

  it.each([1, 2, 3, 4, 6, 7])("STAGE %i 도 시작할 수 있다", async (stageId) => {
    const started = await h.service.start({ stageId, requestId: "start-1" });

    expect(started.stageId).toBe(stageId);
    expect(started.remainingTurns).toBe(started.maxTurns);
  });
});

describe("대화", () => {
  let session: GameServerResponse;

  beforeEach(async () => {
    session = await h.service.start({ stageId: 5, requestId: "start-1" });
  });

  it("판정에 따라 점수와 턴이 바뀐다", async () => {
    const first = await say(session, "/grade veryEffective", "r1");

    expect(first).toMatchObject({
      requestId: "r1",
      eventType: "normal",
      gameStatus: "playing",
      persuasion: 28,
      persuasionChange: 28,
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

    expect(second.persuasion).toBe(46);
    expect(second.persuasionChange).toBe(18);
    expect(second.remainingTurns).toBe(5);
  });

  it("같은 주장을 반복하면 점수가 오르지 않는다", async () => {
    await say(session, "/grade effective");

    const repeated = await say(session, "/grade effective repeat");

    expect(repeated.persuasion).toBe(18);
    expect(repeated.persuasionChange).toBe(0);
    expect(repeated.remainingTurns).toBe(5);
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
      persuasionChange: 16,
      remainingTurns: 3,
      npcMessage: "(mock) success 엔딩 대사입니다.",
      emotion: "smile",
      voice: "항복",
    });

    expect(last.endingNarration?.[0]).toContain("도전 과제가 잠금 해제되었습니다");
    expect(last.conversationHistory.at(-1)?.content).toBe(last.npcMessage);
    expect(h.calls).toEqual({ analyze: 4, opening: 1, ending: 1 });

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
      persuasion: 21,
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
      persuasion: 8,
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
  });
});

describe("AI 오류", () => {
  let session: GameServerResponse;

  beforeEach(async () => {
    session = await h.service.start({ stageId: 5, requestId: "start-1" });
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

    const retried = await say(session, "/grade effective", "r1");

    expect(retried.requestId).toBe("r1");
    expect(retried.remainingTurns).toBe(6);
    expect(retried.persuasion).toBe(18);
  });

  it("형식이 틀린 응답은 다시 시도하고, 계속 틀리면 오류를 낸다", async () => {
    await expectGameError(say(session, "/error invalid"), "INVALID_AI_RESPONSE");

    expect(h.calls.analyze).toBe(2);
  });

  it("한 번 틀렸다가 맞으면 정상 처리한다", async () => {
    const analyze = h.ai.analyzeTurn;
    let first = true;

    h.ai.analyzeTurn = async (request, options) => {
      if (first) {
        first = false;

        return { decisionType: "normal" };
      }

      return analyze(request, options);
    };

    const result = await say(session, "/grade effective");

    expect(result.persuasion).toBe(18);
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
    session = await h.service.start({ stageId: 5, requestId: "start-1" });
  });

  it("같은 requestId 를 다시 보내면 처음 결과를 돌려준다", async () => {
    const first = await say(session, "/taboo S05_T03", "r1");
    const again = await say(session, "/taboo S05_T03", "r1");

    expect(again).toEqual(first);
    expect(h.calls.analyze).toBe(1);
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
});

describe("세션", () => {
  let session: GameServerResponse;

  beforeEach(async () => {
    session = await h.service.start({ stageId: 5, requestId: "start-1" });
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
      persuasion: 8,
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
    await expectGameError(say(session, "/grade neutral"), "INVALID_SESSION");
  });

  it("포기하면 세션이 사라진다", async () => {
    await h.service.quit({ sessionId: session.sessionId });

    await expectGameError(say(session, "/grade neutral"), "INVALID_SESSION");

    /* 이미 없는 세션을 포기해도 오류가 아니다. */
    await expect(
      h.service.quit({ sessionId: session.sessionId })
    ).resolves.toEqual({ sessionId: session.sessionId });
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

describe("퀴즈 역린", () => {
  it("꺼져 있으면 발동하지 않는다", async () => {
    const session = await h.service.start({ stageId: 5, requestId: "start-1" });

    await expectGameError(say(session, "/quiz Q01"), "INVALID_AI_RESPONSE");
    await expectGameError(say(session, "/taboo S05_T06"), "INVALID_AI_RESPONSE");
  });

  it("켜져 있으면 퀴즈 상태로 넘어가고 대화를 막는다", async () => {
    h.setQuiz(true);

    const session = await h.service.start({ stageId: 5, requestId: "start-1" });
    const quiz = await say(session, "/quiz Q01");

    expect(quiz).toMatchObject({
      eventType: "quiz",
      gameStatus: "quiz",
      quizTriggerId: "Q01",
      quizUsed: true,
      triggeredTabooId: "S05_T06",
      isNewDiscovery: true,
      remainingTurns: 6,
    });

    await expectGameError(say(session, "/grade neutral"), "QUIZ_IN_PROGRESS");

    const restored = await h.service.restore({
      sessionId: session.sessionId,
      requestId: "restore-1",
    });

    expect(restored.gameStatus).toBe("quiz");
    expect(restored.quizTriggerId).toBe("Q01");
  });
});
