import "server-only";

import { randomUUID } from "node:crypto";

import {
  buildGameContext,
  toAICharacterData,
  toAICharacterStrategy,
  toAIEndingContext,
  toAIHistory,
  toAITabooContext,
} from "@/lib/ai/context";
import {
  analyzeTurn,
  Deadline,
  generateEnding,
  generateOpening,
  getNpcAIProvider,
} from "@/lib/ai/dialogue";
import { applyTurn, createGame } from "@/lib/game/gameEngine";

import { getStageBundle } from "./characters";
import { isQuizEnabled, SESSION_TTL_MS } from "./config";
import { GameError, toGameError } from "./errors";
import { getSessionStore } from "./session";

import type { StageBundle } from "./characters";
import type { GameSession, SessionNpcLine, SessionStore } from "./session";
import type { NpcAIProvider, NpcLine } from "@/lib/ai/types";
import type { GameState as EngineState } from "@/lib/game/gameEngine";
import type { GameChatMessage, GameServerResponse } from "@/store/gameStore";
import type { AIAnalysisRequest } from "@/types/ai";

/* ========================================
   최애뺏기! - 게임 진행 서비스

   세션 저장소, AI, 게임 엔진을 묶어
   /api/game 과 /api/chat 의 동작을 구현한다.

   점수와 승패는 게임 엔진(src/lib/game)만 계산한다.
======================================== */

export interface GameServiceDeps {
  store: SessionStore;

  /* 요청마다 호출한다. 설정 오류는 그 요청의 오류로 드러난다. */
  getAI: () => NpcAIProvider;

  now: () => number;

  newId: () => string;

  quizEnabled: () => boolean;
}

export interface StartInput {
  stageId: number;
  requestId: string;
}

export interface RestoreInput {
  sessionId: string;
  stageId?: number;
  requestId: string;
}

export interface ChatInput {
  sessionId: string;
  stageId?: number;
  playerMessage: string;
  requestId: string;
}

export interface GameService {
  start(input: StartInput): Promise<GameServerResponse>;

  restore(input: RestoreInput): Promise<GameServerResponse>;

  quit(input: { sessionId: string }): Promise<{ sessionId: string }>;

  chat(input: ChatInput): Promise<GameServerResponse>;
}

function requireBundle(stageId: number): StageBundle {
  const bundle = getStageBundle(stageId);

  if (!bundle) throw new GameError("INVALID_STAGE");

  return bundle;
}

function toResponse(
  session: GameSession,
  bundle: StageBundle,
  requestId: string,
  /* 방금 처리한 턴의 결과(점수 변화, 역린 연출)를 포함할지 여부.
     화면을 복구할 때는 연출이 다시 나오지 않게 뺀다. */
  withTurnResult: boolean
): GameServerResponse {
  const { state } = session;

  return {
    sessionId: session.id,
    requestId,
    npcMessage: session.npc.message,
    emotion: session.npc.emotion,
    eventType: session.npc.eventType,
    gameStatus: state.gameStatus,
    persuasionChange: withTurnResult ? state.persuasionChange : 0,
    persuasion: state.persuasion,
    currentTurn: state.currentTurn,
    remainingTurns: state.remainingTurns,
    triggeredTabooId: withTurnResult ? state.triggeredTabooId : null,
    isNewDiscovery: withTurnResult ? state.isNewDiscovery : false,
    quizTriggerId: state.quizTriggerId,
    endingId: state.endingId,
    endingType: state.endingType,
    stageId: session.stageId,
    maxTurns: bundle.character.strategy.maxTurns,
    lastActivityAt: session.lastActivityAt,
    expiresAt: session.expiresAt,
    ...(session.npc.voice ? { voice: session.npc.voice } : {}),
    conversationHistory: session.conversation,
    triggeredTabooIds: state.history.map((item) => item.tabooId),
    quizUsed: state.quizUsed,
    ...(session.endingNarration
      ? { endingNarration: session.endingNarration }
      : {}),
  };
}

/* 세션별로 처리 중인 채팅 요청. 같은 턴이 두 번 계산되는 것을 막는다. */
export type InFlightChats = Map<
  string,
  { requestId: string; promise: Promise<GameServerResponse> }
>;

export function createGameService(
  deps: GameServiceDeps,
  inFlight: InFlightChats = new Map()
): GameService {
  const { store, now } = deps;

  function touch(session: GameSession): GameSession {
    const at = now();

    return {
      ...session,
      lastActivityAt: at,
      expiresAt: at + SESSION_TTL_MS,
    };
  }

  function message(
    session: Pick<GameSession, "conversation">,
    role: GameChatMessage["role"],
    content: string,
    emotion?: GameChatMessage["emotion"]
  ): GameChatMessage {
    return {
      id: `m${session.conversation.length}`,
      role,
      content,
      timestamp: now(),
      ...(emotion ? { emotion } : {}),
    };
  }

  async function loadSession(sessionId: string): Promise<GameSession> {
    const session = await store.get(sessionId);

    if (!session) throw new GameError("INVALID_SESSION");

    if (session.expiresAt <= now()) {
      await store.delete(sessionId);

      throw new GameError("SESSION_EXPIRED");
    }

    return session;
  }

  /* ====================================
     게임 시작
  ==================================== */

  async function start(input: StartInput): Promise<GameServerResponse> {
    const bundle = requireBundle(input.stageId);
    const { character, stage } = bundle;

    let state: EngineState;

    try {
      /* 이전에 발견한 역린 목록은 사용자 기록이 붙은 뒤 채운다. */
      state = createGame(character, []);
    } catch (error) {
      throw toGameError(error);
    }

    const examples = character.strategy.openingDialogueExamples;

    const fallback: NpcLine = {
      npcMessage: examples[0] ?? stage.quote,
      emotion: "normal",
    };

    const opening = await generateOpening(
      deps.getAI(),
      {
        character: toAICharacterData(character, bundle.quizTriggers, {
          quizEnabled: deps.quizEnabled(),
        }),
        genRankData: null,
        isRetry: false,
        attemptCount: 1,
      },
      new Deadline(now),
      fallback
    );

    const npc: SessionNpcLine = {
      message: opening.npcMessage,
      emotion: opening.emotion,
      eventType: "normal",
      ...(opening.voice ? { voice: opening.voice } : {}),
    };

    const createdAt = now();

    const session: GameSession = {
      id: deps.newId(),
      stageId: bundle.stageId,
      state,
      conversation: [],
      npc,
      endingNarration: null,
      createdAt,
      lastActivityAt: createdAt,
      expiresAt: createdAt + SESSION_TTL_MS,
      version: 0,
    };

    session.conversation.push(
      message(session, "npc", npc.message, npc.emotion)
    );

    await store.create(session);

    return toResponse(session, bundle, input.requestId, false);
  }

  /* ====================================
     진행 중인 게임 복구
  ==================================== */

  async function restore(input: RestoreInput): Promise<GameServerResponse> {
    const session = await loadSession(input.sessionId);

    if (input.stageId !== undefined && input.stageId !== session.stageId) {
      throw new GameError("INVALID_SESSION");
    }

    const bundle = requireBundle(session.stageId);
    const touched = touch(session);

    /* 다른 요청이 먼저 저장했다면 그 결과가 최신이므로 그대로 읽어 온다. */
    const saved = await store.update(touched);
    const latest = saved ? touched : await loadSession(input.sessionId);

    return toResponse(latest, bundle, input.requestId, false);
  }

  /* ====================================
     게임 포기
  ==================================== */

  async function quit(input: { sessionId: string }) {
    /* 이미 없는 세션이어도 결과는 같다. */
    await store.delete(input.sessionId);

    return { sessionId: input.sessionId };
  }

  /* ====================================
     플레이어 발언 처리
  ==================================== */

  async function processChat(input: ChatInput): Promise<GameServerResponse> {
    const session = await loadSession(input.sessionId);

    if (input.stageId !== undefined && input.stageId !== session.stageId) {
      throw new GameError("INVALID_INPUT");
    }

    const bundle = requireBundle(session.stageId);
    const { character } = bundle;
    const { state } = session;

    /* 이미 처리한 요청이 다시 왔다면 저장된 결과를 그대로 돌려준다.
       응답이 전달되지 않아 다시 보낸 경우에도 턴이 두 번 깎이지 않는다. */
    if (state.requestIds.at(-1) === input.requestId) {
      return toResponse(session, bundle, input.requestId, true);
    }

    if (state.requestIds.includes(input.requestId)) {
      throw new GameError("DUPLICATE_REQUEST", {
        message: "이미 처리된 요청입니다.",
      });
    }

    if (state.gameStatus === "quiz") {
      throw new GameError("QUIZ_IN_PROGRESS");
    }

    if (state.gameStatus !== "playing") {
      throw new GameError("GAME_ALREADY_FINISHED");
    }

    const text = input.playerMessage.trim();
    const ai = deps.getAI();
    const deadline = new Deadline(now);

    const request: AIAnalysisRequest = {
      playerMessage: text,
      character: toAICharacterData(character, bundle.quizTriggers, {
        quizEnabled: deps.quizEnabled(),
      }),
      gameContext: buildGameContext(state, character, session.npc.emotion, {
        turnInProgress: true,
      }),
      conversationHistory: toAIHistory(session.conversation),
      genRankData: null,
    };

    /* AI 호출이 실패하면 여기서 오류가 나가고 세션은 바뀌지 않는다.
       대화 횟수도 줄지 않는다. */
    const turn = await analyzeTurn(ai, request, deadline);

    let next: EngineState;

    try {
      next = applyTurn(state, character, input.requestId, text, turn.analysis);
    } catch (error) {
      throw toGameError(error);
    }

    const conversation = [...session.conversation];

    conversation.push(message({ conversation }, "player", text));

    let npc: SessionNpcLine = {
      message: turn.analysis.npcMessage,
      emotion: turn.analysis.emotion,
      eventType: turn.analysis.decision.type,
      ...(turn.voice ? { voice: turn.voice } : {}),
    };

    let endingNarration: string[] | null = null;

    /* 엔진이 엔딩을 확정했다면 마지막 대사와 장면을 따로 만든다. */
    if (next.endingType) {
      const ending = character.strategy.endings[next.endingType];

      const taboo = next.triggeredTabooId
        ? character.taboos.find((item) => item.id === next.triggeredTabooId)
        : undefined;

      const scene = await generateEnding(
        ai,
        {
          character: toAICharacterStrategy(character),
          ending: toAIEndingContext(ending),
          gameContext: buildGameContext(
            next,
            character,
            turn.analysis.emotion,
            { turnInProgress: false }
          ),
          conversationHistory: toAIHistory(conversation),
          lastPlayerMessage: text,
          triggeredTabooId: next.triggeredTabooId,
          triggeredTaboo: taboo ? toAITabooContext(taboo) : null,
        },
        deadline,
        {
          npcMessage: turn.analysis.npcMessage,
          emotion: ending.emotion,
          narration: [],
          ...(turn.voice ? { voice: turn.voice } : {}),
        }
      );

      npc = {
        message: scene.npcMessage,
        emotion: scene.emotion,
        eventType: turn.analysis.decision.type,
        ...(scene.voice ? { voice: scene.voice } : {}),
      };

      /* 데이터에 정해진 줄거리가 있으면 그것을 쓴다. */
      endingNarration =
        ending.description.length > 0 ? ending.description : scene.narration;
    }

    conversation.push(
      message({ conversation }, "npc", npc.message, npc.emotion)
    );

    const updated = touch({
      ...session,
      state: next,
      conversation,
      npc,
      endingNarration,
    });

    if (!(await store.update(updated))) {
      /* 같은 세션을 다른 요청이 먼저 저장했다. 같은 요청이었다면 그 결과를 쓴다. */
      const latest = await store.get(session.id);

      if (latest?.state.requestIds.at(-1) === input.requestId) {
        return toResponse(latest, bundle, input.requestId, true);
      }

      throw new GameError("DUPLICATE_REQUEST");
    }

    return toResponse(updated, bundle, input.requestId, true);
  }

  function chat(input: ChatInput): Promise<GameServerResponse> {
    const running = inFlight.get(input.sessionId);

    if (running) {
      /* 같은 요청을 다시 보낸 것이면 진행 중인 처리의 결과를 함께 기다린다. */
      if (running.requestId === input.requestId) return running.promise;

      return Promise.reject(new GameError("DUPLICATE_REQUEST"));
    }

    const promise = processChat(input).finally(() => {
      inFlight.delete(input.sessionId);
    });

    inFlight.set(input.sessionId, { requestId: input.requestId, promise });

    return promise;
  }

  return { start, restore, quit, chat };
}

/* ========================================
   기본 서비스

   라우트마다 모듈이 따로 로드되어도 처리 중인 요청 목록은
   함께 쓰도록 globalThis 에 보관한다.
======================================== */

const IN_FLIGHT_KEY = Symbol.for("ntr.inFlightChats");

type GlobalWithInFlight = typeof globalThis & {
  [IN_FLIGHT_KEY]?: InFlightChats;
};

let defaultService: GameService | null = null;

export function getGameService(): GameService {
  if (!defaultService) {
    const scope = globalThis as GlobalWithInFlight;

    scope[IN_FLIGHT_KEY] ??= new Map();

    defaultService = createGameService(
      {
        store: getSessionStore(),
        getAI: getNpcAIProvider,
        now: Date.now,
        newId: randomUUID,
        quizEnabled: isQuizEnabled,
      },
      scope[IN_FLIGHT_KEY]
    );
  }

  return defaultService;
}
