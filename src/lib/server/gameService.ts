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
  generateQuizReaction,
  getNpcAIProvider,
} from "@/lib/ai/dialogue";
import { applyTurn, createGame } from "@/lib/game/gameEngine";
import {
  getCurrentQuestion,
  startQuiz,
  submitAnswer,
} from "@/lib/game/quizEngine";
import { getGenRankService } from "@/lib/genrank/service";
import { toAIGenRankData } from "@/lib/genrank/view";

import { getStageBundle } from "./characters";
import {
  DAY_MS,
  dayKey,
  getGameLimits,
  isQuizEnabled,
  SESSION_TTL_MS,
} from "./config";
import { GameError, toGameError } from "./errors";
import { holdBackFinish } from "./persuasionRules";
import { applyQuizReward } from "./quizRules";
import { getGameRepository } from "./repository";
import { isFinished } from "./status";

import type { StageBundle } from "./characters";
import type { GameLimits } from "./config";
import type { QuizApiResponse } from "./contracts";
import type {
  GameRepository,
  GameSession,
  OutcomeRecord,
  QuizAnswerRecord,
  SaveEffects,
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
import type { GameState as EngineState } from "@/lib/game/gameEngine";
import type { QuizRun } from "@/lib/game/quizEngine";
import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { GameChatMessage, GameServerResponse } from "@/store/gameStore";
import type { AIAnalysisResult, AIEmotion } from "@/types/ai";
import type { StageId } from "@/types/game";
import type { QuizChoice } from "@/types/quiz";

/* ========================================
   최애뺏기! - 게임 진행 서비스

   저장소, AI, 게임 엔진을 묶어
   /api/game, /api/chat, /api/quiz 의 동작을 구현한다.

   점수와 승패는 게임 엔진(src/lib/game)만 계산한다.
======================================== */

export interface GameServiceDeps {
  repo: GameRepository;

  /* 요청마다 호출한다. 설정 오류는 그 요청의 오류로 드러난다. */
  getAI: () => NpcAIProvider;

  now: () => number;

  newId: () => string;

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
}

export interface StartResult {
  response: GameServerResponse;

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
}

export interface QuizStartInput {
  sessionId: string;
  requestId: string;
}

export interface QuizAnswerInput {
  sessionId: string;
  requestId: string;
  questionId: string;
  selectedAnswer: QuizChoice | null;
}

export interface GameService {
  start(input: StartInput): Promise<StartResult>;

  restore(input: RestoreInput): Promise<GameServerResponse>;

  quit(input: { sessionId: string }): Promise<{ sessionId: string }>;

  chat(input: ChatInput): Promise<GameServerResponse>;

  quizStart(input: QuizStartInput): Promise<QuizApiResponse>;

  quizAnswer(input: QuizAnswerInput): Promise<QuizApiResponse>;
}

/* ========================================
   공통 도우미
======================================== */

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

function toQuizResponse(
  session: GameSession & { quiz: SessionQuiz },
  bundle: StageBundle,
  requestId: string,
  lastAnswer: QuizAnswerRecord | null,
  /* 방금 퀴즈가 끝나 게임 상태가 바뀐 응답인지 */
  justFinished: boolean
): QuizApiResponse {
  const { quiz } = session;
  const current = quiz.result ? null : getCurrentQuestion(quiz.run);

  return {
    sessionId: session.id,
    requestId,
    status: quiz.result ? "finished" : "playing",
    triggerId: quiz.run.triggerId,
    category: quiz.run.category,

    /* 문제별 제한 시간은 퀴즈 엔진이 실제 시계로 잰다. */
    serverTime: Date.now(),

    current: current
      ? {
          index: current.currentIndex,
          totalCount: current.totalCount,
          timeLimit: current.timeLimit,
          expiresAt: current.expiresAt,
          question: current.question,
        }
      : null,

    lastAnswer: lastAnswer
      ? {
          questionId: lastAnswer.questionId,
          isCorrect: lastAnswer.isCorrect,
          timedOut: lastAnswer.timedOut,
          taunt: lastAnswer.taunt,
        }
      : null,

    result: quiz.result,

    game: quiz.result
      ? toResponse(session, bundle, requestId, justFinished)
      : null,
  };
}

function hasQuiz(
  session: GameSession
): session is GameSession & { quiz: SessionQuiz } {
  return session.quiz !== null;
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
  at: number
): OutcomeRecord | null {
  if (!state.endingType || !state.endingId) return null;

  return {
    outcome: state.endingType,
    endingId: state.endingId,
    turnsUsed: state.currentTurn,
    maxTurns: bundle.character.strategy.maxTurns,
    finalPersuasion: state.persuasion,
    tabooCount: state.history.reduce(
      (count, item) => count + item.triggerCount,
      0
    ),
    quizCorrect: quiz?.result?.correctCount ?? null,
    durationMs: Math.max(0, at - session.createdAt),
  };
}

/* 퀴즈 결과에 대한 기본 반응 표정 */
function quizEmotion(correctCount: number, totalCount: number): AIEmotion {
  if (correctCount * 2 > totalCount + 1) return "surprised";
  if (correctCount * 2 >= totalCount) return "normal";

  return "smile";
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
          "오늘 준비된 대화가 모두 소진되었습니다. 내일 다시 찾아 주세요.",
        retryable: false,
      });
    }
  }

  /* GenRank 데이터가 없어도 게임은 진행된다. */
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

  /* 엔진이 확정한 엔딩의 마지막 대사와 장면을 만든다. 실패해도 fallback 으로 끝난다. */
  async function resolveEnding(args: {
    ai: NpcAIProvider | null;
    bundle: StageBundle;
    state: EngineState;
    conversation: GameChatMessage[];
    lastPlayerMessage: string;
    fallback: NpcLine;
    quiz: QuizOutcome | null;
    deadline: Deadline;
  }): Promise<{ line: NpcLine; narration: string[] }> {
    const { character } = args.bundle;
    const { state } = args;

    if (!state.endingType) {
      throw new GameError("INTERNAL_ERROR", {
        cause: new Error("엔딩이 확정되지 않은 상태입니다."),
      });
    }

    const ending = character.strategy.endings[state.endingType];

    const fallback = {
      npcMessage: args.fallback.npcMessage,
      emotion: ending.emotion,
      narration: [],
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
              args.fallback.emotion,
              { turnInProgress: false }
            ),
            conversationHistory: toAIHistory(args.conversation),
            lastPlayerMessage: args.lastPlayerMessage,
            triggeredTabooId: state.triggeredTabooId,
            triggeredTaboo: taboo ? toAITabooContext(taboo) : null,
            quizOutcome: args.quiz,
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
    };
  }

  /* ====================================
     게임 시작
  ==================================== */

  async function start(input: StartInput): Promise<StartResult> {
    const bundle = requireBundle(input.stageId);
    const { character, stage } = bundle;

    const userId = input.userId ?? deps.newId();
    const limits = deps.limits();

    if (limits.dailyGamesPerUser > 0) {
      const allowed = await repo.takeQuota(
        `games:${userId}:${dayKey(now())}`,
        limits.dailyGamesPerUser,
        2 * DAY_MS
      );

      if (!allowed) {
        throw new GameError("RATE_LIMIT", {
          message: "오늘은 더 도전할 수 없습니다. 내일 다시 찾아 주세요.",
          retryable: false,
        });
      }
    }

    const ai = deps.getAI();

    await takeAIBudget();

    /* 이 판에 쓸 GenRank 데이터는 여기서 정하고 끝날 때까지 바꾸지 않는다. */
    const [player, genRank] = await Promise.all([
      repo.beginPlayer(userId, bundle.stageId),
      loadGenRank(bundle.stageId),
    ]);

    let state: EngineState;

    try {
      /* 이전 판에서 이미 발견한 역린은 "새 발견"으로 표시되지 않는다. */
      state = createGame(character, player.discoveredTabooIds);
    } catch (error) {
      throw toGameError(error);
    }

    const examples = character.strategy.openingDialogueExamples;

    const fallback: NpcLine = {
      npcMessage: examples[0] ?? stage.quote,
      emotion: "normal",
    };

    const opening = await generateOpening(
      ai,
      {
        character: toAICharacterData(character, bundle.quizTriggers, {
          quizEnabled: deps.quizEnabled(),
        }),
        genRankData: genRank ? toAIGenRankData(genRank, stage) : null,
        isRetry: player.previousAttempts > 0,
        attemptCount: player.previousAttempts + 1,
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
      message(session, "npc", npc.message, npc.emotion)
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

  async function restore(input: RestoreInput): Promise<GameServerResponse> {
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

    await takeAIBudget();

    const deadline = new Deadline(now);
    const quizOutcome = quizOutcomeOf(session.quiz);

    const request: TurnInput = {
      playerMessage: text,
      character: toAICharacterData(character, bundle.quizTriggers, {
        quizEnabled: deps.quizEnabled(),
      }),
      gameContext: buildGameContext(state, character, session.npc.emotion, {
        turnInProgress: true,
      }),
      conversationHistory: toAIHistory(session.conversation),
      genRankData: session.genRank
        ? toAIGenRankData(session.genRank, bundle.stage)
        : null,
      quizOutcome,
    };

    /* AI 호출이 실패하면 여기서 오류가 나가고 세션은 바뀌지 않는다.
       대화 횟수도 줄지 않는다. */
    const turn = await analyzeTurn(ai, request, deadline);

    /* 목표 브랜드를 권하지 않은 발언으로는 설득이 완성되지 않는다. */
    const analysis = holdBackFinish(
      state,
      character,
      turn.analysis,
      turn.recommendsTarget
    );

    if (analysis !== turn.analysis) {
      console.info(
        `[game] 권유 없는 발언이라 설득을 완성시키지 않습니다. stage=${state.stageId} ` +
          `${describeGrade(turn.analysis)} → ${describeGrade(analysis)}`
      );
    }

    let next: EngineState;

    try {
      next = applyTurn(state, character, input.requestId, text, analysis);
    } catch (error) {
      throw toGameError(error);
    }

    const conversation = [...session.conversation];

    conversation.push(message({ conversation }, "player", text));

    let line: NpcLine = {
      npcMessage: analysis.npcMessage,
      emotion: analysis.emotion,
      ...(turn.voice ? { voice: turn.voice } : {}),
    };

    let endingNarration: string[] | null = null;

    /* 엔진이 엔딩을 확정했다면 마지막 대사와 장면을 따로 만든다. */
    if (next.endingType) {
      const ended = await resolveEnding({
        ai,
        bundle,
        state: next,
        conversation,
        lastPlayerMessage: text,
        fallback: line,
        quiz: quizOutcome,
        deadline,
      });

      line = ended.line;
      endingNarration = ended.narration;
    }

    const decision = analysis.decision;

    const npc: SessionNpcLine = {
      message: line.npcMessage,
      emotion: line.emotion,
      eventType: decision.type,
      ...(line.voice ? { voice: line.voice } : {}),
    };

    conversation.push(
      message({ conversation }, "npc", npc.message, npc.emotion)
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

    const outcome = toOutcomeRecord(session, next, bundle, session.quiz, at);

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

  function chat(input: ChatInput): Promise<GameServerResponse> {
    return exclusive(input.sessionId, `chat:${input.requestId}`, () =>
      processChat(input)
    );
  }

  /* ====================================
     퀴즈 시작 (또는 진행 상황 조회)

     문제별 제한 시간은 첫 호출에서 문제를 내준 순간부터 흐른다.
     다시 호출하면 새로 뽑지 않고 지금 풀던 문제를 돌려준다.
  ==================================== */

  async function processQuizStart(
    input: QuizStartInput
  ): Promise<QuizApiResponse> {
    const session = await loadSession(input.sessionId);
    const bundle = requireBundle(session.stageId);

    if (hasQuiz(session)) {
      return toQuizResponse(session, bundle, input.requestId, null, false);
    }

    const { state } = session;

    if (state.gameStatus !== "quiz" || !state.quizTriggerId) {
      throw new GameError("INVALID_INPUT", {
        message: "진행 중인 퀴즈가 없습니다.",
      });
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

    const updated = {
      ...touch(session),
      quiz: { run, lastAnswer: null, result: null },
    };

    if (await repo.saveSession(updated)) {
      return toQuizResponse(updated, bundle, input.requestId, null, false);
    }

    /* 다른 요청이 먼저 퀴즈를 열었다면 그 퀴즈를 쓴다. */
    const latest = await loadSession(input.sessionId);

    if (!hasQuiz(latest)) throw new GameError("DUPLICATE_REQUEST");

    return toQuizResponse(latest, bundle, input.requestId, null, false);
  }

  /* ====================================
     퀴즈 답안 제출

     마지막 문제를 채점하면 보상을 게임에 반영하고
     대화가 이어지는지, 엔딩이 나오는지를 함께 돌려준다.
  ==================================== */

  async function processQuizAnswer(
    input: QuizAnswerInput
  ): Promise<QuizApiResponse> {
    const session = await loadSession(input.sessionId);
    const bundle = requireBundle(session.stageId);

    if (!hasQuiz(session)) {
      throw new GameError("INVALID_INPUT", {
        message: "진행 중인 퀴즈가 없습니다.",
      });
    }

    const { quiz } = session;

    /* 방금 채점한 답안이 다시 왔다면 같은 결과를 돌려준다. */
    if (quiz.lastAnswer?.questionId === input.questionId) {
      return toQuizResponse(
        session,
        bundle,
        input.requestId,
        quiz.lastAnswer,
        quiz.lastAnswer.requestId === input.requestId
      );
    }

    if (quiz.result) {
      throw new GameError("INVALID_INPUT", {
        message: "이미 끝난 퀴즈입니다.",
      });
    }

    const run = structuredClone(quiz.run);
    const question = run.items[run.answers.length];

    if (!question || question.id !== input.questionId) {
      throw new GameError("INVALID_INPUT", {
        message: "현재 문제와 일치하지 않습니다.",
      });
    }

    /* 답을 고르지 않은 제출은 시간 초과와 같게 처리한다.
       (화면의 시계가 서버보다 조금 빨라도 오류가 나지 않게 한다) */
    if (input.selectedAnswer === null) run.expiresAt = 0;

    let graded: ReturnType<typeof submitAnswer>;

    try {
      graded = submitAnswer(run, {
        questionId: input.questionId,
        selectedAnswer: input.selectedAnswer,
      });
    } catch (cause) {
      throw new GameError("INVALID_INPUT", {
        ...(cause instanceof Error ? { message: cause.message } : {}),
        cause,
      });
    }

    const lastAnswer: QuizAnswerRecord = {
      requestId: input.requestId,
      questionId: input.questionId,
      selectedAnswer: graded.timedOut ? null : input.selectedAnswer,
      isCorrect: graded.isCorrect,
      timedOut: graded.timedOut,
      taunt: graded.taunt,
    };

    const save = async (updated: GameSession, effects: SaveEffects) => {
      if (await repo.saveSession(updated, effects)) return;

      throw new GameError("DUPLICATE_REQUEST");
    };

    /* 아직 문제가 남았다. */
    if (!graded.result) {
      const updated = {
        ...touch(session),
        quiz: { run, lastAnswer, result: null },
      };

      await save(updated, {});

      return toQuizResponse(updated, bundle, input.requestId, lastAnswer, false);
    }

    /* 마지막 문제까지 채점했다. 보상을 반영한다. */
    const { state } = session;
    const { result } = graded;

    if (state.gameStatus !== "quiz" || !state.quizTriggerId) {
      throw new GameError("INTERNAL_ERROR", {
        cause: new Error("퀴즈 상태가 아닌 세션에서 퀴즈가 끝났습니다."),
      });
    }

    let next: EngineState;

    try {
      next = applyQuizReward(
        state,
        bundle.character,
        state.quizTriggerId,
        result.reward
      );
    } catch (error) {
      throw toGameError(error);
    }

    const finishedQuiz: SessionQuiz = { run, lastAnswer, result };
    const quizOutcome = quizOutcomeOf(finishedQuiz);
    const conversation = [...session.conversation];
    const deadline = new Deadline(now);

    /* 채점은 이미 끝났으므로 AI 를 쓸 수 없어도 준비된 대사로 마무리한다. */
    let ai: NpcAIProvider | null = null;

    try {
      ai = deps.getAI();
    } catch (error) {
      console.warn("[quiz] AI 를 쓸 수 없어 준비된 대사로 대신합니다.", error);
    }

    const prepared: NpcLine = {
      npcMessage: result.npcReaction,
      emotion: quizEmotion(result.correctCount, result.totalCount),
    };

    let line: NpcLine;
    let endingNarration: string[] | null = null;

    if (next.endingType) {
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
        deadline,
      });

      line = ended.line;
      endingNarration = ended.narration;
    } else if (ai) {
      line = await generateQuizReaction(
        ai,
        {
          character: toAICharacterStrategy(bundle.character),
          quizTriggerId: state.quizTriggerId,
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
          referenceLine: result.npcReaction,
        },
        deadline,
        prepared
      );
    } else {
      line = prepared;
    }

    const npc: SessionNpcLine = {
      message: line.npcMessage,
      emotion: line.emotion,
      eventType: "quiz",
      ...(line.voice ? { voice: line.voice } : {}),
    };

    conversation.push(
      message({ conversation }, "npc", npc.message, npc.emotion)
    );

    const at = now();

    const updated = {
      ...touch(session),
      state: next,
      conversation,
      npc,
      endingNarration,
      quiz: finishedQuiz,
      finishedAt: next.endingType ? at : null,
    };

    const outcome = toOutcomeRecord(session, next, bundle, finishedQuiz, at);

    await save(updated, outcome ? { outcome } : {});

    return toQuizResponse(updated, bundle, input.requestId, lastAnswer, true);
  }

  function quizStart(input: QuizStartInput): Promise<QuizApiResponse> {
    return exclusive(input.sessionId, `quiz-start:${input.requestId}`, () =>
      processQuizStart(input)
    );
  }

  function quizAnswer(input: QuizAnswerInput): Promise<QuizApiResponse> {
    return exclusive(input.sessionId, `quiz-answer:${input.requestId}`, () =>
      processQuizAnswer(input)
    );
  }

  return { start, restore, quit, chat, quizStart, quizAnswer };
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
        quizEnabled: isQuizEnabled,
        limits: getGameLimits,
        genRank: (stageId) => getGenRankService().getStageSnapshot(stageId),
      },
      scope[IN_FLIGHT_KEY]
    );
  }

  return defaultService;
}
