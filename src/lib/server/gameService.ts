import "server-only";

import { randomUUID } from "node:crypto";

import {
  buildGameContext,
  toAICharacterData,
  toAICharacterStrategy,
  toAIEndingContext,
  toAIHistory,
  toAIServiceAnswers,
  toAITabooContext,
  toAITestimony,
} from "@/lib/ai/context";
import {
  analyzeTurn,
  Deadline,
  generateEnding,
  generateQuizReaction,
  getNpcAIProvider,
} from "@/lib/ai/dialogue";
import { findAllies, MAX_ALLIES, PROOF_LIMIT } from "@/lib/game/allies";
import { applyTurn, createGame, finishQuiz } from "@/lib/game/gameEngine";
import { openingLineOf } from "@/lib/game/opening";
import { startQuiz, submitAnswer } from "@/lib/game/quizEngine";
import { buildMatchup } from "@/lib/genrank/matchup";
import { getGenRankService } from "@/lib/genrank/service";
import { toAIGenRankData } from "@/lib/genrank/view";
import { countOf } from "@/lib/korean";

import { getStageBundle, pickNeedIds } from "./characters";
import {
  DAY_MS,
  dayKey,
  getGameLimits,
  isQuizEnabled,
  SESSION_TTL_MS,
} from "./config";
import { GameError, toGameError } from "./errors";
import { holdBackFinish } from "./persuasionRules";
import { preparedReaction, toQuizSession } from "./quizView";
import { clientBucket } from "./rateLimit";
import { getGameRepository } from "./repository";
import { newPlayerEndings, opensHiddenEnding } from "./secretEndings";
import { isFinished } from "./status";
import {
  bestLineOf,
  endingOf,
  tabooCountOf,
  toGameClues,
  toTriggeredTaboo,
} from "./turnView";

import type { StageBundle } from "./characters";
import type { GameLimits } from "./config";
import type { GameResponse } from "./contracts";
import type {
  GameRepository,
  GameSession,
  OutcomeRecord,
  SaveEffects,
  SecretEndingRecord,
  SessionNpcLine,
  SessionQuiz,
  TurnRecord,
} from "./repository";
import type {
  NpcAIProvider,
  NpcLine,
  QuizOutcome,
  TurnInput,
} from "@/lib/ai/types";
import type { Ally } from "@/lib/game/allies";
import type { GameState as EngineState } from "@/lib/game/gameEngine";
import type { QuizRun } from "@/lib/game/quizEngine";
import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { GameChatMessage } from "@/store/gameStore";
import type { AIAnalysisResult, AIVerdict } from "@/types/ai";
import type { StageId } from "@/types/game";
import type { QuizChoice, QuizResult } from "@/types/quiz";

/* ========================================
   최애뺏기! - 게임 진행 서비스

   저장소, AI, 게임 엔진을 묶어
   /api/game, /api/chat 의 동작을 구현한다.

   점수와 승패는 게임 엔진(src/lib/game)만 계산한다.
======================================== */

export interface GameServiceDeps {
  repo: GameRepository;

  /* 요청마다 호출한다. 설정 오류는 그 요청의 오류로 드러난다. */
  getAI: () => NpcAIProvider;

  now: () => number;

  newId: () => string;

  /* 0 이상 1 미만의 난수. 이번 판의 속사정을 고르는 데 쓴다. */
  random: () => number;

  quizEnabled: () => boolean;

  limits: () => GameLimits;

  /* 스테이지의 GenRank 데이터. 받아 둔 것이 없으면 null */
  genRank: (stageId: StageId) => Promise<GenRankStageSnapshot | null>;
}

export interface StartInput {
  stageId: number;
  requestId: string;

  /* 쿠키로 확인한 익명 사용자. 처음 온 사용자는 null */
  userId: string | null;

  /* 접속 주소(getClientKey). 하루 한도를 셀 때만 쓰고 저장하지 않는다. */
  client?: string;
}

export interface StartResult {
  response: GameResponse;

  /* 쿠키에 다시 써 줄 사용자 ID */
  userId: string;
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

  /* 발언에 붙일 AI 지원군 (GenRank 의 AI 서비스 식별자) */
  allyId?: string;

  /* 접속 주소(getClientKey). 하루 한도를 셀 때만 쓰고 저장하지 않는다. */
  client?: string;
}

export interface QuizStartInput {
  sessionId: string;
  stageId?: number;
  requestId: string;
}

export interface QuizContinueInput extends QuizStartInput {
  /* 시작할 때 받은 quizSession.sessionId. 게임 세션 ID 와 다르다. */
  quizSessionId: string;
}

export interface QuizAnswerInput extends QuizContinueInput {
  questionId: string;
  selectedAnswer: QuizChoice | null;
}

export interface GameService {
  start(input: StartInput): Promise<StartResult>;

  restore(input: RestoreInput): Promise<GameResponse>;

  quit(input: { sessionId: string }): Promise<{ sessionId: string }>;

  chat(input: ChatInput): Promise<GameResponse>;

  quizStart(input: QuizStartInput): Promise<GameResponse>;

  quizAnswer(input: QuizAnswerInput): Promise<GameResponse>;

  quizContinue(input: QuizContinueInput): Promise<GameResponse>;
}

/* ========================================
   공통 도우미
======================================== */

function requireBundle(stageId: number): StageBundle {
  const bundle = getStageBundle(stageId);

  if (!bundle) throw new GameError("INVALID_STAGE");

  return bundle;
}

/* 방금 한 발언이 앞에서 한 주장의 되풀이인지.
   대사는 부드러운데 점수가 그대로인 까닭을 화면이 알려 줄 수 있게 한다. */
function repeatsArgument(state: EngineState): boolean {
  const decision = state.turns.at(-1)?.analysis.decision;

  return (
    decision?.type === "normal" &&
    decision.isRepeatedArgument &&
    decision.persuasionGrade !== "negative"
  );
}

/* 이 판에서 아직 부를 수 있는 지원군을 찾는다. */
function requireAlly(session: GameSession, allyId: string): Ally {
  const ally = session.genRank
    ? findAllies(session.genRank).find((item) => item.modelId === allyId)
    : undefined;

  if (!ally) throw new GameError("INVALID_ALLY");

  const used = session.state.allies ?? [];

  if (used.some((item) => item.modelId === allyId)) {
    throw new GameError("INVALID_ALLY", {
      message: `${ally.label}의 답변은 이미 내밀었습니다.`,
    });
  }

  if (used.length >= MAX_ALLIES) {
    throw new GameError("INVALID_ALLY", {
      message: `AI 지원군은 한 판에 ${countOf(MAX_ALLIES, "곳")}까지 부를 수 있습니다.`,
    });
  }

  return ally;
}

/* 지원군을 부르기 전까지 설득도가 넘을 수 없는 선 */
function proofLimitOf(state: EngineState): number | null {
  return state.proofRequired && !state.allies?.length ? PROOF_LIMIT : null;
}

function buildResponse(
  session: GameSession,
  bundle: StageBundle,
  requestId: string,
  /* 방금 처리한 턴의 결과(점수 변화, 역린 연출)를 포함할지 여부.
     화면을 복구할 때는 연출이 다시 나오지 않게 뺀다. */
  withTurnResult: boolean
): Omit<GameResponse, "serverTime"> {
  const { state } = session;

  /* 대화로 돌아간 뒤에는 퀴즈 화면을 다시 띄우지 않으므로 싣지 않는다. */
  const quiz = state.gameStatus === "quiz" ? session.quiz : null;

  /* 퀴즈 역린이 발동했고, 플레이어가 도전하기를 누르기 전 */
  const awaitingChallenge = state.gameStatus === "quiz" && !quiz;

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
    triggeredTaboo: withTurnResult
      ? toTriggeredTaboo(state.triggeredTabooId, bundle)
      : null,
    clues: toGameClues(state, bundle),
    newClueId: withTurnResult ? (state.revealedNeedId ?? null) : null,
    repeatedArgument: withTurnResult && repeatsArgument(state),
    matchup: session.genRank
      ? buildMatchup(session.genRank, bundle.stage)
      : null,
    usedAllies: state.allies ?? [],
    proofLimit: proofLimitOf(state),
    turnGain: withTurnResult ? (state.turnGain ?? null) : null,

    /* 엔진은 역린이 발동한 순간 true 로 바꾸지만, 화면은 퀴즈를 시작했는지로
       읽는다. 도전을 기다리는 동안 false 로 알려야 도전하기 버튼이 나온다. */
    quizUsed: state.quizUsed && !awaitingChallenge,

    ...(quiz
      ? { quizSession: toQuizSession(quiz.run), quizResult: quiz.result }
      : {}),
    ...(session.endingNarration
      ? { endingNarration: session.endingNarration }
      : {}),
  };
}

function quizOutcomeOf(quiz: SessionQuiz | null): QuizOutcome | null {
  if (!quiz?.result) return null;

  return {
    category: quiz.result.category,
    totalCount: quiz.result.totalCount,
    correctCount: quiz.result.correctCount,
  };
}

function describeGrade(analysis: AIAnalysisResult): string {
  return analysis.decision.type === "normal"
    ? analysis.decision.persuasionGrade
    : analysis.decision.type;
}

function toOutcomeRecord(
  session: Pick<GameSession, "createdAt">,
  state: EngineState,
  bundle: StageBundle,
  quiz: SessionQuiz | null,
  secretEndings: SecretEndingRecord[],
  at: number
): OutcomeRecord | null {
  const { endings, maxTurns } = bundle.character.strategy;

  if (!state.endingType) return null;

  return {
    outcome: state.endingType,

    /* 히든 엔딩이 열린 판도 성공 엔딩을 본 것으로 함께 센다. */
    endingId: endings[state.endingType].id,
    secretEndings,
    turnsUsed: state.currentTurn,
    maxTurns,
    finalPersuasion: state.persuasion,
    tabooCount: tabooCountOf(state),
    quizCorrect: quiz?.result?.correctCount ?? null,
    durationMs: Math.max(0, at - session.createdAt),
  };
}

/* 세션별로 처리 중인 요청. 같은 턴이 두 번 계산되는 것을 막는다. */
export type InFlightRequests = Map<
  string,
  { key: string; promise: Promise<unknown> }
>;

export function createGameService(
  deps: GameServiceDeps,
  inFlight: InFlightRequests = new Map()
): GameService {
  const { repo, now } = deps;

  function touch(session: GameSession): GameSession {
    const at = now();

    return {
      ...session,
      lastActivityAt: at,
      expiresAt: at + SESSION_TTL_MS,
    };
  }

  /* 저장해 둔 결과를 다시 보낼 때도 serverTime 은 지금 시각이어야 한다. */
  function toResponse(...args: Parameters<typeof buildResponse>): GameResponse {
    return { ...buildResponse(...args), serverTime: now() };
  }

  function message(
    session: Pick<GameSession, "conversation">,
    role: GameChatMessage["role"],
    content: string,
    extra: Pick<GameChatMessage, "emotion" | "testimony"> = {}
  ): GameChatMessage {
    return {
      id: `m${session.conversation.length}`,
      role,
      content,
      timestamp: now(),
      ...extra,
    };
  }

  /* 포기한 판은 없는 세션으로, 진행 중에 시간이 지난 판은 만료로 본다.
     끝난 판은 결과를 다시 볼 수 있게 만료시키지 않는다. */
  async function loadSession(sessionId: string): Promise<GameSession> {
    const session = await repo.getSession(sessionId);

    if (!session || session.abandoned) throw new GameError("INVALID_SESSION");

    if (
      !isFinished(session.state.gameStatus) &&
      session.expiresAt <= now()
    ) {
      throw new GameError("SESSION_EXPIRED");
    }

    return session;
  }

  /* 한 세션에서는 상태를 바꾸는 요청을 하나씩만 처리한다.
     같은 요청을 다시 보낸 것이면 진행 중인 처리의 결과를 함께 기다린다. */
  function exclusive<T>(
    sessionId: string,
    key: string,
    run: () => Promise<T>
  ): Promise<T> {
    const running = inFlight.get(sessionId);

    if (running) {
      if (running.key === key) return running.promise as Promise<T>;

      return Promise.reject(new GameError("DUPLICATE_REQUEST"));
    }

    const promise = run().finally(() => {
      inFlight.delete(sessionId);
    });

    inFlight.set(sessionId, { key, promise });

    return promise;
  }

  /* 접속 주소마다의 하루 한도. 한 곳에서 AI 한도를 다 써 버려
     다른 사람이 게임을 못 하게 되는 일을 막는다. */
  async function takeClientQuota(
    kind: "chat" | "games",
    client: string | undefined
  ): Promise<void> {
    const limits = deps.limits();
    const limit =
      kind === "chat" ? limits.dailyChatsPerIp : limits.dailyGamesPerIp;
    const bucket = client ? clientBucket(kind, client, now()) : null;

    if (limit <= 0 || !bucket) return;

    if (!(await repo.takeQuota(bucket, limit, 2 * DAY_MS))) {
      throw new GameError("RATE_LIMIT", {
        message:
          "이 인터넷 주소에서 오늘 할 수 있는 대화를 모두 썼습니다. 내일 다시 찾아 주세요.",
        retryable: false,
      });
    }
  }

  /* 하루 AI 요청 한도. 넘으면 새 대화를 받지 않는다. */
  async function takeAIBudget(): Promise<void> {
    const { dailyAIRequests } = deps.limits();

    if (dailyAIRequests <= 0) return;

    const allowed = await repo.takeQuota(
      `ai:${dayKey(now())}`,
      dailyAIRequests,
      2 * DAY_MS
    );

    if (!allowed) {
      throw new GameError("AI_UNAVAILABLE", {
        message:
          "오늘 준비한 대화를 모두 썼습니다. 내일 다시 찾아 주세요.",
        retryable: false,
      });
    }
  }

  /* 사용자 한 명이 하루에 시작할 수 있는 판 수 */
  async function takeUserGame(userId: string): Promise<void> {
    const { dailyGamesPerUser } = deps.limits();

    if (dailyGamesPerUser <= 0) return;

    const allowed = await repo.takeQuota(
      `games:${userId}:${dayKey(now())}`,
      dailyGamesPerUser,
      2 * DAY_MS
    );

    if (!allowed) {
      throw new GameError("RATE_LIMIT", {
        message: "오늘은 더 도전할 수 없습니다. 내일 다시 찾아 주세요.",
        retryable: false,
      });
    }
  }

  /* GenRank 데이터는 지원군, 시작 점수, 첫 대사를 정한다.
     GenRank 와 저장소가 모두 응답하지 않을 때만 이 조건 없이 시작한다. */
  async function loadGenRank(
    stageId: StageId
  ): Promise<GenRankStageSnapshot | null> {
    try {
      return await deps.genRank(stageId);
    } catch (error) {
      console.warn(
        `[game] GenRank 데이터 없이 시작합니다. stage=${stageId}`,
        error instanceof Error ? error.message : error
      );

      return null;
    }
  }

  /* 끝난 판에서 함께 열리는 숨은 엔딩.
     기록을 읽지 못해도 판은 끝나야 하므로, 그때는 없는 것으로 본다. */
  async function findSecretEndings(
    session: Pick<GameSession, "userId" | "stageId">,
    state: EngineState,
    bundle: StageBundle
  ): Promise<SecretEndingRecord[]> {
    if (!state.endingType) return [];

    const { endings } = bundle.character.strategy;

    try {
      const facts = await repo.getEndingFacts(session.userId, session.stageId);

      const opensHidden =
        state.endingType === "success" &&
        opensHiddenEnding(
          session.stageId,
          {
            turnsUsed: state.currentTurn,
            remainingTurns: state.remainingTurns,
            tabooCount: tabooCountOf(state),
            allyCount: state.allies?.length ?? 0,
          },
          facts
        );

      const hidden = opensHidden ? [endings.hidden.id] : [];

      const player = newPlayerEndings(facts, {
        endingIds: [endings[state.endingType].id, ...hidden],
        tabooId: state.triggeredTabooId,
      });

      return [
        ...hidden.map((id) => ({ id, type: "hidden" as const })),
        ...player.map((id) => ({ id, type: "player" as const })),
      ];
    } catch (error) {
      console.error("[game] 숨은 엔딩을 확인하지 못했습니다.", error);

      return [];
    }
  }

  /* 히든 엔딩이 열렸으면 그 엔딩으로 끝낸다. 승패는 그대로 성공이다. */
  function withHiddenEnding(
    state: EngineState,
    secretEndings: SecretEndingRecord[]
  ): EngineState {
    const hidden = secretEndings.find((item) => item.type === "hidden");

    return hidden ? { ...state, endingId: hidden.id } : state;
  }

  /* 엔진이 확정한 엔딩의 마지막 대사와 장면을 만든다. 실패해도 fallback 으로 끝난다. */
  async function resolveEnding(args: {
    ai: NpcAIProvider | null;
    bundle: StageBundle;
    state: EngineState;
    conversation: GameChatMessage[];
    lastPlayerMessage: string;
    fallback: NpcLine;
    quiz: QuizOutcome | null;
    genRank: GenRankStageSnapshot | null;
    deadline: Deadline;
  }): Promise<{
    line: NpcLine;
    narration: string[];
    verdict: AIVerdict | null;
  }> {
    const { character } = args.bundle;
    const { state } = args;

    const ending = endingOf(state, args.bundle);

    if (!ending) {
      throw new GameError("INTERNAL_ERROR", {
        cause: new Error("엔딩이 확정되지 않은 상태입니다."),
      });
    }

    const fallback = {
      npcMessage: args.fallback.npcMessage,
      emotion: ending.emotion,
      narration: [],
      verdict: null,
      ...(args.fallback.voice ? { voice: args.fallback.voice } : {}),
    };

    const taboo = state.triggeredTabooId
      ? character.taboos.find((item) => item.id === state.triggeredTabooId)
      : undefined;

    const scene = args.ai
      ? await generateEnding(
          args.ai,
          {
            character: toAICharacterStrategy(character),
            ending: toAIEndingContext(ending),
            gameContext: buildGameContext(
              state,
              character,
              args.bundle.needs,
              args.fallback.emotion,
              { turnInProgress: false, conversation: args.conversation }
            ),
            conversationHistory: toAIHistory(args.conversation),
            lastPlayerMessage: args.lastPlayerMessage,
            bestLine: bestLineOf(state)?.message ?? null,
            triggeredTabooId: state.triggeredTabooId,
            triggeredTaboo: taboo ? toAITabooContext(taboo) : null,
            quizOutcome: args.quiz,
            aiAnswers: args.genRank
              ? toAIServiceAnswers(findAllies(args.genRank))
              : [],
          },
          args.deadline,
          fallback
        )
      : fallback;

    return {
      line: {
        npcMessage: scene.npcMessage,
        emotion: scene.emotion,
        ...(scene.voice ? { voice: scene.voice } : {}),
      },

      /* 데이터에 정해진 줄거리가 있으면 그것을 쓴다. */
      narration:
        ending.description.length > 0 ? ending.description : scene.narration,

      verdict: scene.verdict,
    };
  }

  /* ====================================
     게임 시작
  ==================================== */

  async function start(input: StartInput): Promise<StartResult> {
    const bundle = requireBundle(input.stageId);
    const { character, stage } = bundle;

    const userId = input.userId ?? deps.newId();

    await Promise.all([
      takeUserGame(userId),
      takeClientQuota("games", input.client),
    ]);

    /* 첫 대사는 AI 를 부르지 않고 만든다. 설정이 잘못되어 대화를 이어 갈 수 없다면
       첫 발언을 받기 전에 여기서 알린다. */
    deps.getAI();

    /* 이 판에 쓸 GenRank 데이터는 여기서 정하고 끝날 때까지 바꾸지 않는다. */
    const [player, genRank] = await Promise.all([
      repo.beginPlayer(userId, bundle.stageId),
      loadGenRank(bundle.stageId),
    ]);

    const matchup = genRank ? buildMatchup(genRank, stage) : null;

    let state: EngineState;

    try {
      state = {
        /* 이전 판에서 이미 발견한 역린은 "새 발견"으로 표시되지 않는다. */
        ...createGame(
          character,
          player.discoveredTabooIds,
          pickNeedIds(bundle.needs, deps.random),
          {
            startBonus: matchup?.startBonus.points ?? 0,
            proofRequired: matchup?.proofLimit != null,
          }
        ),
        attempt: player.previousAttempts + 1,
      };
    } catch (error) {
      throw toGameError(error);
    }

    const opening = openingLineOf(bundle.stageId, genRank);

    const npc: SessionNpcLine = {
      message: opening.message,
      emotion: opening.emotion,
      eventType: "normal",
      voice: opening.voice,
    };

    const createdAt = now();

    const session: GameSession = {
      id: deps.newId(),
      userId,
      stageId: bundle.stageId,
      state,
      conversation: [],
      npc,
      endingNarration: null,
      quiz: null,
      genRank,
      createdAt,
      lastActivityAt: createdAt,
      expiresAt: createdAt + SESSION_TTL_MS,
      finishedAt: null,
      abandoned: false,
      version: 0,
    };

    session.conversation.push(
      message(session, "npc", npc.message, { emotion: npc.emotion })
    );

    await repo.createSession(session);

    return {
      response: toResponse(session, bundle, input.requestId, false),
      userId,
    };
  }

  /* ====================================
     진행 중인 게임 복구
  ==================================== */

  async function restore(input: RestoreInput): Promise<GameResponse> {
    const session = await loadSession(input.sessionId);

    if (input.stageId !== undefined && input.stageId !== session.stageId) {
      throw new GameError("INVALID_SESSION");
    }

    const bundle = requireBundle(session.stageId);

    if (isFinished(session.state.gameStatus)) {
      return toResponse(session, bundle, input.requestId, false);
    }

    const touched = touch(session);

    /* 다른 요청이 먼저 저장했다면 그 결과가 최신이므로 그대로 읽어 온다. */
    const saved = await repo.saveSession(touched);
    const latest = saved ? touched : await loadSession(input.sessionId);

    return toResponse(latest, bundle, input.requestId, false);
  }

  /* ====================================
     게임 포기
  ==================================== */

  async function quit(input: { sessionId: string }) {
    /* 이미 없거나 끝난 세션이어도 결과는 같다. */
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const session = await repo.getSession(input.sessionId);

      if (
        !session ||
        session.abandoned ||
        isFinished(session.state.gameStatus)
      ) {
        break;
      }

      const saved = await repo.saveSession({
        ...session,
        abandoned: true,
        finishedAt: now(),
      });

      if (saved) break;
    }

    return { sessionId: input.sessionId };
  }

  /* ====================================
     플레이어 발언 처리
  ==================================== */

  async function processChat(input: ChatInput): Promise<GameResponse> {
    const [session] = await Promise.all([
      loadSession(input.sessionId),
      takeClientQuota("chat", input.client),
    ]);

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
        message: "이미 대답을 받은 말입니다.",
      });
    }

    if (state.gameStatus === "quiz") {
      throw new GameError("QUIZ_IN_PROGRESS");
    }

    if (state.gameStatus !== "playing") {
      throw new GameError("GAME_ALREADY_FINISHED");
    }

    const text = input.playerMessage.trim();
    const ally = input.allyId ? requireAlly(session, input.allyId) : null;
    const ai = deps.getAI();

    await takeAIBudget();

    const deadline = new Deadline(now);
    const quizOutcome = quizOutcomeOf(session.quiz);

    const request: TurnInput = {
      playerMessage: text,
      character: toAICharacterData(
        character,
        bundle.quizTriggers,
        bundle.needs,
        { quizEnabled: deps.quizEnabled() }
      ),
      gameContext: buildGameContext(
        state,
        character,
        bundle.needs,
        session.npc.emotion,
        { turnInProgress: true, conversation: session.conversation }
      ),
      conversationHistory: toAIHistory(session.conversation),
      genRankData: session.genRank
        ? toAIGenRankData(session.genRank, bundle.stage)
        : null,
      testimony:
        ally && session.genRank ? toAITestimony(ally, session.genRank) : null,
      quizOutcome,
    };

    /* AI 호출이 실패하면 여기서 오류가 나가고 세션은 바뀌지 않는다.
       대화 횟수도 줄지 않는다. */
    const turn = await analyzeTurn(ai, request, deadline);

    /* 목표 브랜드를 권하지 않은 발언으로는 설득이 완성되지 않는다. */
    const support = ally
      ? { modelId: ally.modelId, points: ally.points }
      : null;

    const analysis = holdBackFinish(
      state,
      character,
      turn.analysis,
      turn.recommendsTarget,
      support
    );

    if (analysis !== turn.analysis) {
      console.info(
        `[game] 권유 없는 발언이라 설득을 완성시키지 않습니다. stage=${state.stageId} ` +
          `${describeGrade(turn.analysis)} → ${describeGrade(analysis)}`
      );
    }

    let next: EngineState;

    try {
      next = applyTurn(
        state,
        character,
        input.requestId,
        text,
        analysis,
        support
      );
    } catch (error) {
      throw toGameError(error);
    }

    const conversation = [...session.conversation];

    /* 역린 등으로 지원군을 쓰지 않고 남겼다면 기록에도 붙이지 않는다. */
    const allyUsed =
      ally !== null &&
      (next.allies ?? []).some((item) => item.modelId === ally.modelId);

    conversation.push(
      message(
        { conversation },
        "player",
        text,
        allyUsed ? { testimony: ally } : {}
      )
    );

    let line: NpcLine = {
      npcMessage: analysis.npcMessage,
      emotion: analysis.emotion,
      ...(turn.voice ? { voice: turn.voice } : {}),
    };

    let endingNarration: string[] | null = null;
    let secretEndings: SecretEndingRecord[] = [];

    /* 엔진이 엔딩을 확정했다면 마지막 대사와 장면을 따로 만든다. */
    if (next.endingType) {
      secretEndings = await findSecretEndings(session, next, bundle);
      next = withHiddenEnding(next, secretEndings);

      const ended = await resolveEnding({
        ai,
        bundle,
        state: next,
        conversation,
        lastPlayerMessage: text,
        fallback: line,
        quiz: quizOutcome,
        genRank: session.genRank,
        deadline,
      });

      line = ended.line;
      endingNarration = ended.narration;
      next = { ...next, verdict: ended.verdict };
    }

    const decision = analysis.decision;

    const npc: SessionNpcLine = {
      message: line.npcMessage,
      emotion: line.emotion,
      eventType: decision.type,
      ...(line.voice ? { voice: line.voice } : {}),
    };

    conversation.push(
      message({ conversation }, "npc", npc.message, { emotion: npc.emotion })
    );

    const at = now();

    const updated = touch({
      ...session,
      state: next,
      conversation,
      npc,
      endingNarration,
      finishedAt: next.endingType ? at : null,
    });

    const record: TurnRecord = {
      turn: next.currentTurn,
      playerMessage: text,
      npcMessage: npc.message,
      emotion: npc.emotion,
      decisionType: decision.type,
      persuasionGrade:
        decision.type === "normal" ? decision.persuasionGrade : null,
      tabooId:
        decision.type === "taboo" || decision.type === "quiz"
          ? decision.tabooId
          : null,
      rebuttalId: decision.type === "rebuttal" ? decision.rebuttalId : null,
      quizTriggerId: decision.type === "quiz" ? decision.quizTriggerId : null,
      persuasionBefore: state.persuasion,
      persuasionAfter: next.persuasion,
    };

    const outcome = toOutcomeRecord(
      session,
      next,
      bundle,
      session.quiz,
      secretEndings,
      at
    );

    const effects: SaveEffects = {
      turn: record,
      ...(next.triggeredTabooId ? { tabooId: next.triggeredTabooId } : {}),
      ...(outcome ? { outcome } : {}),
    };

    if (!(await repo.saveSession(updated, effects))) {
      /* 같은 세션을 다른 요청이 먼저 저장했다. 같은 요청이었다면 그 결과를 쓴다. */
      const latest = await repo.getSession(session.id);

      if (latest?.state.requestIds.at(-1) === input.requestId) {
        return toResponse(latest, bundle, input.requestId, true);
      }

      throw new GameError("DUPLICATE_REQUEST");
    }

    return toResponse(updated, bundle, input.requestId, true);
  }

  function chat(input: ChatInput): Promise<GameResponse> {
    return exclusive(input.sessionId, `chat:${input.requestId}`, () =>
      processChat(input)
    );
  }

  /* ====================================
     퀴즈

     역린 발동 → 시작(start) → 답안 제출(answer) 다섯 번 → 대화 복귀(continue)

     마지막 답을 채점해도 게임은 아직 퀴즈 상태다. 플레이어가 결과를 보고
     돌아올 때 설득도를 반영하고, 대화를 잇거나 엔딩으로 끝낸다.

     응답을 받지 못해 같은 요청이 다시 와도 결과는 달라지지 않는다.
  ==================================== */

  async function loadQuizGame(input: QuizStartInput) {
    const session = await loadSession(input.sessionId);

    if (input.stageId !== undefined && input.stageId !== session.stageId) {
      throw new GameError("INVALID_INPUT");
    }

    return { session, bundle: requireBundle(session.stageId) };
  }

  function requireQuiz(
    session: GameSession,
    quizSessionId: string
  ): SessionQuiz {
    const { quiz } = session;

    if (quiz?.run.sessionId !== quizSessionId) {
      throw new GameError("INVALID_INPUT", {
        message: "진행 중인 퀴즈가 없습니다.",
      });
    }

    return quiz;
  }

  /* 문제별 제한 시간은 첫 문제를 내준 순간부터 흐른다. */
  async function processQuizStart(
    input: QuizStartInput
  ): Promise<GameResponse> {
    const { session, bundle } = await loadQuizGame(input);
    const { state } = session;

    if (state.gameStatus !== "quiz") {
      throw new GameError("INVALID_INPUT", {
        message: "진행 중인 퀴즈가 없습니다.",
      });
    }

    /* 이미 시작했다면 문제를 새로 뽑지 않고 풀던 상태를 돌려준다. */
    if (session.quiz) {
      return toResponse(session, bundle, input.requestId, false);
    }

    const trigger = bundle.quizTriggers.find(
      (item) => item.id === state.quizTriggerId
    );

    if (!trigger) {
      throw new GameError("INTERNAL_ERROR", {
        cause: new Error(`퀴즈 트리거가 없습니다: ${state.quizTriggerId}`),
      });
    }

    let run: QuizRun;

    try {
      run = startQuiz(trigger);
    } catch (cause) {
      throw new GameError("INTERNAL_ERROR", { cause });
    }

    const updated: GameSession = {
      ...touch(session),
      quiz: { run, result: null, continuedBy: null },
    };

    if (await repo.saveSession(updated)) {
      return toResponse(updated, bundle, input.requestId, false);
    }

    /* 다른 요청이 먼저 퀴즈를 열었다면 그 퀴즈를 쓴다. */
    const latest = await loadSession(input.sessionId);

    if (!latest.quiz) throw new GameError("DUPLICATE_REQUEST");

    return toResponse(latest, bundle, input.requestId, false);
  }

  async function processQuizAnswer(
    input: QuizAnswerInput
  ): Promise<GameResponse> {
    const { session, bundle } = await loadQuizGame(input);
    const quiz = requireQuiz(session, input.quizSessionId);

    /* 방금 채점한 문제의 답이 다시 왔다면 채점하지 않고 지금 상태를 돌려준다. */
    if (quiz.run.answers.at(-1)?.questionId === input.questionId) {
      return toResponse(session, bundle, input.requestId, false);
    }

    const run = structuredClone(quiz.run);

    /* 답을 고르지 않은 제출은 시간 초과로 채점한다.
       (화면의 시계가 서버보다 조금 빨라도 오류가 나지 않게 한다) */
    if (input.selectedAnswer === null) run.expiresAt = 0;

    let result: QuizResult | null;

    /* 지금 풀 문제가 아니거나 이미 다 푼 퀴즈이면 엔진이 오류를 던진다. */
    try {
      ({ result } = submitAnswer(run, {
        questionId: input.questionId,
        selectedAnswer: input.selectedAnswer,
      }));
    } catch (cause) {
      throw new GameError("INVALID_INPUT", {
        ...(cause instanceof Error ? { message: cause.message } : {}),
        cause,
      });
    }

    const updated: GameSession = {
      ...touch(session),
      quiz: { ...quiz, run, result },
    };

    if (!(await repo.saveSession(updated))) {
      throw new GameError("DUPLICATE_REQUEST");
    }

    return toResponse(updated, bundle, input.requestId, false);
  }

  async function processQuizContinue(
    input: QuizContinueInput
  ): Promise<GameResponse> {
    const { session, bundle } = await loadQuizGame(input);
    const quiz = requireQuiz(session, input.quizSessionId);
    const { result, run } = quiz;
    const { state } = session;

    /* 이미 돌아갔다면 보상을 다시 반영하지 않는다. */
    if (quiz.continuedBy) {
      return toResponse(
        session,
        bundle,
        input.requestId,
        quiz.continuedBy === input.requestId
      );
    }

    if (!result) {
      throw new GameError("INVALID_INPUT", {
        message: "아직 풀지 않은 문제가 있습니다.",
      });
    }

    let next: EngineState;

    try {
      next = finishQuiz(
        state,
        bundle.character,
        run.triggerId,
        result.reward.persuasionChange
      );
    } catch (error) {
      throw toGameError(error);
    }

    const quizOutcome = quizOutcomeOf(quiz);
    const conversation = [...session.conversation];
    const deadline = new Deadline(now);

    /* 채점은 이미 끝났으므로 AI 를 쓸 수 없어도 준비된 대사로 마무리한다. */
    let ai: NpcAIProvider | null = null;

    try {
      ai = deps.getAI();
    } catch (error) {
      console.warn("[quiz] AI 를 쓸 수 없어 준비된 대사로 대신합니다.", error);
    }

    const prepared = preparedReaction(result);

    let line = prepared;
    let endingNarration: string[] | null = null;
    let secretEndings: SecretEndingRecord[] = [];

    if (next.endingType) {
      secretEndings = await findSecretEndings(session, next, bundle);
      next = withHiddenEnding(next, secretEndings);

      const lastPlayerMessage =
        conversation.findLast((item) => item.role === "player")?.content ?? "";

      const ended = await resolveEnding({
        ai,
        bundle,
        state: next,
        conversation,
        lastPlayerMessage,
        fallback: prepared,
        quiz: quizOutcome,
        genRank: session.genRank,
        deadline,
      });

      line = ended.line;
      endingNarration = ended.narration;
      next = { ...next, verdict: ended.verdict };
    } else if (ai) {
      line = await generateQuizReaction(
        ai,
        {
          character: toAICharacterStrategy(bundle.character),
          quizTriggerId: run.triggerId,
          category: result.category,
          totalCount: result.totalCount,
          correctCount: result.correctCount,
          score: result.score,
          conversationHistory: toAIHistory(conversation),
          reward: {
            turnChange: next.remainingTurns - state.remainingTurns,
            persuasionChange: next.persuasionChange,
          },
          gameContinues: true,
          referenceLine: prepared.npcMessage,
        },
        deadline,
        prepared
      );
    }

    const npc: SessionNpcLine = {
      message: line.npcMessage,
      emotion: line.emotion,
      eventType: "quiz",
      ...(line.voice ? { voice: line.voice } : {}),
    };

    conversation.push(
      message({ conversation }, "npc", npc.message, { emotion: npc.emotion })
    );

    const at = now();

    const updated: GameSession = {
      ...touch(session),
      state: next,
      conversation,
      npc,
      endingNarration,
      quiz: { ...quiz, continuedBy: input.requestId },
      finishedAt: next.endingType ? at : null,
    };

    const outcome = toOutcomeRecord(
      session,
      next,
      bundle,
      quiz,
      secretEndings,
      at
    );

    if (!(await repo.saveSession(updated, outcome ? { outcome } : {}))) {
      /* 같은 요청을 다른 서버가 먼저 처리했다면 그 결과를 쓴다. */
      const latest = await repo.getSession(session.id);

      if (latest?.quiz?.continuedBy === input.requestId) {
        return toResponse(latest, bundle, input.requestId, true);
      }

      throw new GameError("DUPLICATE_REQUEST");
    }

    return toResponse(updated, bundle, input.requestId, true);
  }

  function quizStart(input: QuizStartInput): Promise<GameResponse> {
    return exclusive(input.sessionId, `quiz-start:${input.requestId}`, () =>
      processQuizStart(input)
    );
  }

  function quizAnswer(input: QuizAnswerInput): Promise<GameResponse> {
    return exclusive(input.sessionId, `quiz-answer:${input.requestId}`, () =>
      processQuizAnswer(input)
    );
  }

  function quizContinue(input: QuizContinueInput): Promise<GameResponse> {
    return exclusive(input.sessionId, `quiz-continue:${input.requestId}`, () =>
      processQuizContinue(input)
    );
  }

  return { start, restore, quit, chat, quizStart, quizAnswer, quizContinue };
}

/* ========================================
   기본 서비스

   라우트마다 모듈이 따로 로드되어도 처리 중인 요청 목록은
   함께 쓰도록 globalThis 에 보관한다.
======================================== */

const IN_FLIGHT_KEY = Symbol.for("ntr.inFlightRequests");

type GlobalWithInFlight = typeof globalThis & {
  [IN_FLIGHT_KEY]?: InFlightRequests;
};

let defaultService: GameService | null = null;

export function getGameService(): GameService {
  if (!defaultService) {
    const scope = globalThis as GlobalWithInFlight;

    scope[IN_FLIGHT_KEY] ??= new Map();

    defaultService = createGameService(
      {
        repo: getGameRepository(),
        getAI: getNpcAIProvider,
        now: Date.now,
        newId: randomUUID,
        random: Math.random,
        quizEnabled: isQuizEnabled,
        limits: getGameLimits,
        genRank: (stageId) => getGenRankService().getStageSnapshot(stageId),
      },
      scope[IN_FLIGHT_KEY]
    );
  }

  return defaultService;
}
