"use client";

import { create } from "zustand";

import type {
  AIChatResponse,
  AIAnalysisResult,
  AIGameStatus,
} from "@/types/ai";

import { CROWDED_MESSAGE } from "@/lib/client/api";
import type { Ally } from "@/lib/game/allies";
import type { TurnGain } from "@/lib/game/gameEngine";
import type { Matchup } from "@/lib/genrank/matchup";
import type { StageId } from "@/types/game";
import type {
  QuizSession,
  QuizResult,
  QuizChoice,
} from "@/types/quiz";
import type { EndingType, TabooLevel } from "@/types/taboo";

/* ========================================
   최애뺏기! 게임 상태 관리
   src/store/gameStore.ts
======================================== */

/* ========================================
   01. 세션 설정
======================================== */

export const SESSION_DURATION = 60 * 60 * 1000;

export const SESSION_WARNING_TIME = 5 * 60 * 1000;

const SESSION_STORAGE_KEY = "ntr_active_game_session";

const GAME_API = "/api/game";

const CHAT_API = "/api/chat";

/* ========================================
   02. 캐릭터 감정 및 보이스
======================================== */

export type GameEmotion = AIAnalysisResult["emotion"];

export type GameVoice =
  | "기본"
  | "긍정"
  | "의심"
  | "웃음"
  | "비웃음"
  | "분노"
  | "당황"
  | "놀람"
  | "거절"
  | "항복";

export const DEFAULT_VOICE_MAP: Record<
  GameEmotion,
  GameVoice
> = {
  normal: "기본",
  smile: "긍정",
  doubt: "의심",
  angry: "분노",
  surprised: "놀람",
  defeat: "항복",
};

/* ========================================
   03. 대화 기록
======================================== */

export interface GameChatMessage {
  id: string;
  role: "player" | "npc";
  content: string;
  emotion?: GameEmotion;
  timestamp: number;

  /* 플레이어가 발언에 붙여 내민 AI 서비스의 답변 */
  testimony?: Ally;
}

/* 이번 판에서 부른 AI 지원군 */

export interface UsedAlly {
  modelId: string;
  points: number;

  /* 몇 번째 대화에서 불렀는지 */
  turn: number;
}

/* ========================================
   04. 세션 복구 정보
======================================== */

interface SavedSession {
  sessionId: string;
  stageId: StageId;
}

/* ========================================
   05. 서버 응답 확장 타입

   기존 AIChatResponse 활용
======================================== */

/* 방금 발동한 역린. 화면 연출에 쓰는 값만 담는다. */

export interface TriggeredTaboo {
  id: string;
  title: string;
  level: TabooLevel;
  collectionNumber: number;
}

/* 이번 판에서 플레이어가 알아낸 속사정 */

export interface FoundClue {
  id: string;
  title: string;
  description: string;
}

export interface GameClues {
  /* 이번 판에 숨어 있는 속사정의 수 */
  total: number;

  /* 알아낸 순서대로 */
  found: FoundClue[];
}

export interface GameServerResponse
  extends AIChatResponse {
  stageId: StageId;

  maxTurns: number;

  lastActivityAt: number;
  expiresAt: number;

  /* 이 응답을 만든 순간의 서버 시각(ms).

     만료 시각들은 서버 시계 기준이다. 기기 시계와 어긋난 만큼
     (Date.now() - serverTime) 더해야 Date.now() 와 비교할 수 있다. */
  serverTime: number;

  voice?: GameVoice;

  conversationHistory: GameChatMessage[];

  triggeredTabooIds: string[];

  /* 이번 턴에 발동한 역린. 없으면 null */
  triggeredTaboo: TriggeredTaboo | null;

  clues: GameClues;

  /* 이번 턴에 알아낸 속사정. 없으면 null */
  newClueId: string | null;

  /* 이번 발언이 앞에서 한 주장의 되풀이라 점수가 오르지 않았는지 */
  repeatedArgument: boolean;

  /* 이 판에 고정한 이번 주 GenRank 데이터. 받아 둔 것이 없으면 null */
  matchup: Matchup | null;

  usedAllies: UsedAlly[];

  /* 지금 설득도가 넘을 수 없는 선. 지원군을 부르면 null 이 된다. */
  proofLimit: number | null;

  /* 이번 턴에 설득도가 바뀐 까닭. 화면을 복구할 때는 null */
  turnGain: TurnGain | null;

  quizUsed: boolean;

  quizSession?: QuizSession | null;

  quizResult?: QuizResult | null;

  endingNarration?: string[];
}

/* ========================================
   06. API 공통 응답
======================================== */

type GameApiResult =
  | {
      success: true;
      data: GameServerResponse;
    }
  | {
      success: false;
      error: {
        code: string;
        message: string;
        retryable: boolean;
      };
    };

/* ========================================
   07. 게임 상태
======================================== */

interface GameState {
  /* 기본 정보 */

  stageId: StageId | null;

  sessionId: string | null;

  gameStatus: AIGameStatus | "idle" | "expired";

  /* 세션 시간 */

  lastActivityAt: number | null;

  expiresAt: number | null;

  isSessionExpired: boolean;

  isExpirationWarning: boolean;

  /* 설득 점수 */

  persuasion: number;

  persuasionChange: number;

  repeatedArgument: boolean;

  /* 턴 */

  currentTurn: number;

  remainingTurns: number;

  maxTurns: number;

  /* NPC */

  npcMessage: string;

  emotion: GameEmotion;

  voice: GameVoice | null;

  voiceSequence: number;

  /* 대화 기록 */

  conversationHistory: GameChatMessage[];

  /* 역린 */

  triggeredTabooId: string | null;

  triggeredTabooIds: string[];

  triggeredTaboo: TriggeredTaboo | null;

  isNewDiscovery: boolean;

  /* 속사정 */

  clues: GameClues;

  newClueId: string | null;

  /* 이번 주 GenRank 데이터와 AI 지원군 */

  matchup: Matchup | null;

  usedAllies: UsedAlly[];

  proofLimit: number | null;

  turnGain: TurnGain | null;

  /* 퀴즈 */

  quizTriggerId: string | null;

  quizUsed: boolean;

  quizPhase:
    | "idle"
    | "ready"
    | "playing"
    | "finished";

  quizSession: QuizSession | null;

  quizResult: QuizResult | null;

  quizBusy: boolean;

  quizError: string | null;

  quizPending: QuizRequest | null;

  /* 엔딩 */

  endingId: string | null;

  endingType: EndingType | null;

  endingNarration: string[];

  /* UI */

  isLoading: boolean;

  /* 게임을 만드는 중. 첫 대사는 화면에 이미 있으므로 기다리는 표시를 하지 않는다. */

  isStarting: boolean;

  isPaused: boolean;

  isRestoring: boolean;

  /* 오류 */

  error: string | null;

  /* 네트워크 재시도 */

  pendingRequestId: string | null;

  pendingMessage: string | null;

  /* 보내는 중인 발언에 붙인 AI 지원군 */

  pendingAllyId: string | null;
}

/* ========================================
   08. 게임 액션
======================================== */

interface GameActions {
  /* 퀴즈 시작 */
  startQuiz: () => Promise<void>;

  /* 퀴즈 답안 제출 */
  submitQuizAnswer: (
    choice: QuizChoice | null
  ) => Promise<void>;

  /* 퀴즈 종료 및 대화 복귀 */
  finishQuiz: () => Promise<void>;

  startGame: (stageId: StageId) => Promise<void>;

  /* 하던 게임이 없을 때만 새로 만든다. 이어서 말할 수 있으면 true */
  ensureSession: (stageId: StageId) => Promise<boolean>;

  /* allyId 를 주면 그 AI 서비스의 답변을 발언에 붙여 내민다. */
  sendMessage: (
    message: string,
    allyId?: string | null
  ) => Promise<void>;

  retryMessage: () => Promise<void>;

  restoreSession: (
    stageId: StageId
  ) => Promise<boolean>;

  applyServerResponse: (
    response: GameServerResponse
  ) => void;

  checkSession: () => void;

  expireSession: () => void;

  pauseGame: () => void;

  resumeGame: () => void;

  retryGame: () => Promise<void>;

  quitGame: () => Promise<void>;

  resetGame: () => void;

  clearError: () => void;

  clearTabooEvent: () => void;

  clearNewClue: () => void;

  clearVoice: () => void;
}

export type GameStore = GameState & GameActions;

/* ========================================
   09. 초기 상태
======================================== */

const createInitialState = (): GameState => ({
  stageId: null,

  sessionId: null,

  gameStatus: "idle",

  lastActivityAt: null,

  expiresAt: null,

  isSessionExpired: false,

  isExpirationWarning: false,

  persuasion: 0,

  persuasionChange: 0,

  repeatedArgument: false,

  currentTurn: 0,

  remainingTurns: 0,

  maxTurns: 0,

  npcMessage: "",

  emotion: "normal",

  voice: null,

  voiceSequence: 0,

  conversationHistory: [],

  triggeredTabooId: null,

  triggeredTabooIds: [],

  triggeredTaboo: null,

  isNewDiscovery: false,

  clues: { total: 0, found: [] },

  newClueId: null,

  matchup: null,

  usedAllies: [],

  proofLimit: null,

  turnGain: null,

  quizTriggerId: null,

  quizUsed: false,

  quizPhase: "idle",

  quizSession: null,

  quizResult: null,

  quizBusy: false,

  quizError: null,

  quizPending: null,

  endingId: null,

  endingType: null,

  endingNarration: [],

  isLoading: false,

  isStarting: false,

  isPaused: false,

  isRestoring: false,

  error: null,

  pendingRequestId: null,

  pendingMessage: null,

  pendingAllyId: null,
});

/* ========================================
   10. 요청 ID 생성
   모바일 HTTP 개발 환경 대응
======================================== */

function generateRequestId(): string {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const bytes = crypto.getRandomValues(
    new Uint8Array(16)
  );

  return Array.from(bytes)
    .map((byte) =>
      byte.toString(16).padStart(2, "0")
    )
    .join("");
}

/* ========================================
   11. 세션 복구 정보 저장
======================================== */

function saveSession(
  sessionId: string,
  stageId: StageId
) {
  if (typeof window === "undefined") return;

  try {
    const session: SavedSession = {
      sessionId,
      stageId,
    };

    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(session)
    );
  } catch {
    console.warn("게임 세션 정보 저장 실패");
  }
}

/* ========================================
   12. 저장된 세션 불러오기
======================================== */

function loadSession(): SavedSession | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = localStorage.getItem(
      SESSION_STORAGE_KEY
    );

    if (!raw) return null;

    const session = JSON.parse(raw);

    if (
      typeof session.sessionId !== "string" ||
      !Number.isInteger(session.stageId) ||
      session.stageId < 1 ||
      session.stageId > 7
    ) {
      return null;
    }

    return session as SavedSession;
  } catch {
    return null;
  }
}

/* ========================================
   13. 저장된 세션 제거
======================================== */

function removeSession(sessionId?: string) {
  if (typeof window === "undefined") return;

  try {
    const saved = loadSession();

    if (
      sessionId &&
      saved &&
      saved.sessionId !== sessionId
    ) {
      return;
    }

    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    console.warn("게임 세션 정보 삭제 실패");
  }
}

/* ========================================
   14. API 오류 처리
======================================== */

class GameApiError extends Error {
  code: string;

  retryable: boolean;

  constructor(
    code: string,
    message: string,
    retryable: boolean
  ) {
    super(message);

    this.code = code;
    this.retryable = retryable;
  }
}

/* 브라우저가 알려 주는 연결 오류는 영어이고 까닭도 알 수 없다.
   ("Failed to fetch") 화면에는 무엇을 하면 되는지 적는다. */

const TIMEOUT_MESSAGE =
  "서버의 대답이 너무 늦어지고 있습니다. 다시 시도해 주세요.";

const BROKEN_MESSAGE =
  "서버의 대답을 읽지 못했습니다. 다시 시도해 주세요.";

const OFFLINE_MESSAGE =
  "서버에 닿지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.";

/* ========================================
   15. 공통 API 요청
======================================== */

/* 응답을 끝까지 받아 읽는다. 게임 서버가 보낸 응답이 아니면 오류로 알린다. */

async function postJson(
  url: string,
  body: Record<string, unknown>,
  signal: AbortSignal
): Promise<{ ok: boolean; result: GameApiResult }> {
  try {
    const response = await fetch(url, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(body),

      signal,

      cache: "no-store",
    });

    const contentType =
      response.headers.get("content-type");

    if (!contentType?.includes("application/json")) {
      throw new GameApiError(
        "NO_SERVER",
        response.status === 429
          ? CROWDED_MESSAGE
          : "게임 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.",
        true
      );
    }

    return {
      ok: response.ok,
      result: (await response.json()) as GameApiResult,
    };
  } catch (error) {
    if (error instanceof GameApiError) throw error;

    throw new GameApiError(
      "NETWORK",
      signal.aborted ? TIMEOUT_MESSAGE : OFFLINE_MESSAGE,
      true
    );
  }
}

async function requestGameApi(
  url: string,
  body: Record<string, unknown>
): Promise<GameServerResponse> {
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 60000);

  try {
    const { ok, result } = await postJson(
      url,
      body,
      controller.signal
    );

    if (!result.success) {
      throw new GameApiError(
        result.error.code,
        result.error.message,
        result.error.retryable
      );
    }

    if (!ok) {
      throw new Error(BROKEN_MESSAGE);
    }

    const data = result.data;

    if (
      !data ||
      typeof data.sessionId !== "string" ||
      !Array.isArray(data.conversationHistory) ||
      !Array.isArray(data.triggeredTabooIds) ||
      !Array.isArray(data.clues?.found) ||
      !Array.isArray(data.usedAllies) ||
      !Number.isFinite(data.persuasion) ||
      !Number.isInteger(data.remainingTurns) ||
      !Number.isFinite(data.expiresAt) ||
      !Number.isFinite(data.serverTime)
    ) {
      throw new Error(BROKEN_MESSAGE);
    }

    /* 만료 시각은 서버 시계 기준이다. 기기 시계와 어긋난 만큼 더해 두면
       그 뒤로는 Date.now() 와 바로 비교할 수 있다. */

    const clockGap = Date.now() - data.serverTime;

    data.expiresAt += clockGap;

    if (data.quizSession?.expiresAt) {
      data.quizSession.expiresAt += clockGap;
    }

    return data;
  } finally {
    clearTimeout(timeout);
  }
}

/* ========================================
   16. 요청 무효화 관리

   게임 종료 후 늦게 도착한
   이전 응답 적용 방지
======================================== */

let requestVersion = 0;

/* 진행 중인 게임 시작. 입력창을 누를 때와 첫마디를 보낼 때
   모두 시작을 부르므로 한 번만 만들도록 함께 기다린다. */

let starting: {
  stageId: StageId;
  promise: Promise<boolean>;
} | null = null;

/* 다른 화면에서 쓴 첫마디. 게임 화면이 열리면 바로 보낸다. */

let queued: { stageId: StageId; message: string } | null =
  null;

export function queueFirstMessage(
  stageId: StageId,
  message: string
) {
  queued = { stageId, message };
}

export function takeFirstMessage(
  stageId: StageId
): string | null {
  if (queued?.stageId !== stageId) return null;

  const { message } = queued;

  queued = null;

  return message;
}

function canContinue(
  state: GameState,
  stageId: StageId
): boolean {
  return (
    state.sessionId !== null &&
    state.stageId === stageId &&
    !state.isSessionExpired &&
    (state.gameStatus === "playing" ||
      state.gameStatus === "quiz")
  );
}

/* ========================================
   17. Zustand 게임 Store
======================================== */

export const useGameStore = create<GameStore>(
  (set, get) => ({
    ...createInitialState(),

    /* ====================================
       퀴즈 시작
    ==================================== */

    startQuiz: () =>
      runQuiz("quiz_start"),

    /* ====================================
       퀴즈 답안 제출
    ==================================== */

    submitQuizAnswer: (choice) =>
      runQuiz("quiz_answer", choice),

    /* ====================================
       퀴즈 종료 및 대화 복귀
    ==================================== */

    finishQuiz: () =>
      runQuiz("quiz_continue"),

    /* ====================================
       게임 시작
    ==================================== */

    startGame: async (stageId) => {

      if (get().isLoading) return;

      const version = ++requestVersion;

      const requestId = generateRequestId();

      set({
        ...createInitialState(),

        stageId,

        isLoading: true,

        isStarting: true,
      });

      try {
        const response = await requestGameApi(
          GAME_API,
          {
            action: "start",
            stageId,
            requestId,
          }
        );

        if (version !== requestVersion) return;

        if (response.stageId !== stageId) {
          throw new Error(BROKEN_MESSAGE);
        }

        get().applyServerResponse(response);
      } catch (error) {
        if (version !== requestVersion) return;

        set({
          isLoading: false,

          isStarting: false,

          error:
            error instanceof Error
              ? error.message
              : "판을 시작하지 못했습니다. 다시 시도해 주세요.",
        });
      }
    },

    ensureSession: (stageId) => {
      if (canContinue(get(), stageId)) {
        return Promise.resolve(true);
      }

      if (starting?.stageId === stageId) {
        return starting.promise;
      }

      const open = async () => {
        /* 연결이 끊겨 이어 하지 못한 판이 있으면
           새로 만들지 않고 다시 이어 본다. */

        if (loadSession()?.stageId === stageId) {
          await get().restoreSession(stageId);

          if (canContinue(get(), stageId)) return true;

          if (!get().isSessionExpired) return false;
        }

        await get().startGame(stageId);

        return canContinue(get(), stageId);
      };

      const promise = open().finally(() => {
        if (starting?.promise === promise) {
          starting = null;
        }
      });

      starting = { stageId, promise };

      return promise;
    },

    /* ====================================
       플레이어 메시지 전송
    ==================================== */

    sendMessage: async (message, allyId = null) => {
      const state = get();

      if (
        state.isLoading ||
        state.isPaused ||
        state.isSessionExpired ||
        state.gameStatus !== "playing" ||
        !state.sessionId ||
        !state.stageId
      ) {
        return;
      }

      const text = message.trim();

      if (!text) {
        set({
          error: "할 말을 적어 주세요.",
        });

        return;
      }

      if (text.length > 500) {
        set({
          error: "한 번에 500자까지 말할 수 있습니다.",
        });

        return;
      }

      if (
        state.pendingMessage &&
        (state.pendingMessage !== text ||
          state.pendingAllyId !== allyId)
      ) {
        set({
          error:
            "앞서 보낸 말의 대답을 먼저 받아야 합니다.",
        });

        return;
      }

      const requestId =
        state.pendingRequestId ??
        generateRequestId();

      const version = ++requestVersion;

      set({
        isLoading: true,

        error: null,

        persuasionChange: 0,

        repeatedArgument: false,

        triggeredTabooId: null,

        triggeredTaboo: null,

        isNewDiscovery: false,

        newClueId: null,

        turnGain: null,

        pendingRequestId: requestId,

        pendingMessage: text,

        pendingAllyId: allyId,
      });

      try {
        const response = await requestGameApi(
          CHAT_API,
          {
            sessionId: state.sessionId,

            stageId: state.stageId,

            playerMessage: text,

            requestId,

            ...(allyId ? { allyId } : {}),
          }
        );

        if (version !== requestVersion) return;

        if (
          response.sessionId !== state.sessionId ||
          response.requestId !== requestId
        ) {
          throw new Error(BROKEN_MESSAGE);
        }

        get().applyServerResponse(response);
      } catch (error) {
        if (version !== requestVersion) return;

        if (
          error instanceof GameApiError &&
          (error.code === "SESSION_EXPIRED" ||
            error.code === "INVALID_SESSION")
        ) {
          get().expireSession();

          return;
        }

        const retryable =
          !(error instanceof GameApiError) ||
          error.retryable;

        set({
          isLoading: false,

          pendingRequestId: retryable
            ? requestId
            : null,

          pendingMessage: retryable
            ? text
            : null,

          pendingAllyId: retryable
            ? allyId
            : null,

          error:
            error instanceof Error
              ? error.message
              : "말을 전하지 못했습니다. 다시 시도해 주세요.",
        });
      }
    },

    /* ====================================
       메시지 재전송

       기존 요청 ID 유지
    ==================================== */

    retryMessage: async () => {
      const state = get();

      if (
        !state.pendingMessage ||
        state.isLoading
      ) {
        return;
      }

      await get().sendMessage(
        state.pendingMessage,
        state.pendingAllyId
      );
    },

    /* ====================================
       서버 판정 결과 반영
    ==================================== */

    applyServerResponse: (response) => {
      const state = get();

      if (
        state.stageId !== null &&
        state.stageId !== response.stageId
      ) {
        return;
      }

      if (
        state.sessionId !== null &&
        state.sessionId !== response.sessionId
      ) {
        return;
      }

     /* 퀴즈 상태 확인 */

      const quiz = readQuiz(response);

    /* 동일 게임 내 퀴즈 중복 발동 방지 */

      if (
        quiz.quizPhase === "ready" &&
        state.quizUsed &&
        state.sessionId === response.sessionId
      ) {
        throw new Error(
          "이미 참여한 퀴즈입니다."
        );
      }

      /* 캐릭터 보이스 선택 */

      const selectedVoice =
        response.voice ??
        DEFAULT_VOICE_MAP[response.emotion];

      const isFinished =
        response.gameStatus === "success" ||
        response.gameStatus === "failure" ||
        response.gameStatus === "specialEnding";

      set({
        stageId: response.stageId,

        sessionId: response.sessionId,

        gameStatus: response.gameStatus,

        lastActivityAt:
          response.lastActivityAt,

        expiresAt: response.expiresAt,

        isSessionExpired: false,

        isExpirationWarning: false,

        persuasion: response.persuasion,

        persuasionChange:
          response.persuasionChange,

        repeatedArgument:
          response.repeatedArgument,

        currentTurn: response.currentTurn,

        remainingTurns:
          response.remainingTurns,

        maxTurns: response.maxTurns,

        npcMessage: response.npcMessage,

        /* 설득에 성공한 순간에는 언제나 함락 그림과 항복 목소리를 쓴다. */
        emotion:
          response.gameStatus === "success"
            ? "defeat"
            : response.emotion,

        voice:
          response.gameStatus === "success"
            ? "항복"
            : response.gameStatus === "failure"
              ? "거절"
              : selectedVoice,

        /* 퀴즈를 푸는 동안에는 새 대사가 없으므로
           보이스를 다시 재생하지 않는다. */

        voiceSequence:
          state.gameStatus === "quiz" &&
          response.gameStatus === "quiz"
            ? state.voiceSequence
            : state.voiceSequence + 1,

        conversationHistory:
          response.conversationHistory,

        triggeredTabooId:
          response.triggeredTabooId,

        triggeredTabooIds:
          response.triggeredTabooIds,

        triggeredTaboo:
          response.triggeredTaboo,

        isNewDiscovery:
          response.isNewDiscovery,

        clues: response.clues,

        newClueId: response.newClueId,

        matchup: response.matchup,

        usedAllies: response.usedAllies,

        proofLimit: response.proofLimit,

        turnGain: response.turnGain,

        quizTriggerId:
          response.quizTriggerId,

        ...quiz,

        quizBusy: false,

        quizError: null,

        quizPending: null,

        quizUsed:
          response.quizUsed ||
          (
            state.sessionId === response.sessionId &&
            state.quizUsed
          ),

        endingId: response.endingId,

        endingType: response.endingType,

        endingNarration:
          response.endingNarration ?? [],

        isLoading: false,

        isStarting: false,

        isRestoring: false,

        error: null,

        pendingRequestId: null,

        pendingMessage: null,

        pendingAllyId: null,
      });

      if (isFinished) {
        removeSession(response.sessionId);
      } else {
        saveSession(
          response.sessionId,
          response.stageId
        );
      }
    },

    /* ====================================
       기존 게임 세션 복구
    ==================================== */

    restoreSession: async (stageId) => {
      if (get().isLoading) return false;

      const saved = loadSession();

      if (!saved || saved.stageId !== stageId) {
        return false;
      }

      const version = ++requestVersion;

      set({
        ...createInitialState(),

        stageId,

        sessionId: saved.sessionId,

        isLoading: true,

        isRestoring: true,
      });

      try {
        const response = await requestGameApi(
          GAME_API,
          {
            action: "restore",

            sessionId: saved.sessionId,

            stageId,

            requestId: generateRequestId(),
          }
        );

        if (version !== requestVersion) {
          return false;
        }

        if (
          response.sessionId !== saved.sessionId ||
          response.stageId !== stageId
        ) {
          throw new Error(BROKEN_MESSAGE);
        }

        get().applyServerResponse(response);

        return true;
      } catch (error) {
        if (version !== requestVersion) {
          return false;
        }

        if (
          error instanceof GameApiError &&
          (error.code === "SESSION_EXPIRED" ||
            error.code === "INVALID_SESSION")
        ) {
          get().expireSession();

          return false;
        }

        set({
          isLoading: false,

          isRestoring: false,

          error:
            error instanceof Error
              ? error.message
              : "하던 판을 불러오지 못했습니다. 다시 시도해 주세요.",
        });

        return false;
      }
    },

    /* ====================================
       세션 만료 시간 확인

       화면에서 주기적으로 호출
    ==================================== */

    checkSession: () => {
      const state = get();

      if (
        !state.expiresAt ||
        state.isLoading ||
        state.isSessionExpired
      ) {
        return;
      }

      if (
        state.gameStatus !== "playing" &&
        state.gameStatus !== "quiz"
      ) {
        return;
      }

      const remainingTime =
        state.expiresAt - Date.now();

      if (remainingTime <= 0) {
        set({
          isSessionExpired: true,

          isExpirationWarning: false,
        });

        return;
      }

      const warning =
        remainingTime <= SESSION_WARNING_TIME;

      if (
        state.isExpirationWarning !== warning
      ) {
        set({
          isExpirationWarning: warning,
        });
      }
    },

    /* ====================================
       서버에서 세션 만료 확정
    ==================================== */

    expireSession: () => {
      const sessionId = get().sessionId;

      ++requestVersion;

      if (sessionId) {
        removeSession(sessionId);
      }

      set({
        ...createInitialState(),

        gameStatus: "expired",

        isSessionExpired: true,

        error:
          "60분 동안 말을 걸지 않아 이 판이 끝났습니다.",
      });
    },

    /* ====================================
       일시정지
    ==================================== */

    pauseGame: () => {
      const state = get();

      if (
        state.gameStatus !== "playing" &&
        state.gameStatus !== "quiz"
      ) {
        return;
      }

      set({
        isPaused: true,
      });
    },

    /* ====================================
       게임 재개
    ==================================== */

    resumeGame: () => {
      get().checkSession();

      if (get().isSessionExpired) return;

      set({
        isPaused: false,
      });
    },

    /* ====================================
       게임 재도전
    ==================================== */

    retryGame: async () => {
      const state = get();

      if (!state.stageId || state.isLoading) {
        return;
      }

      const stageId = state.stageId;

      if (
        state.gameStatus === "playing" ||
        state.gameStatus === "quiz"
      ) {
        await get().quitGame();

        if (get().error) return;
      }

      await get().startGame(stageId);
    },

    /* ====================================
       게임 포기
    ==================================== */

    quitGame: async () => {
      const state = get();

      if (state.isLoading) return;

      if (!state.sessionId) {
        get().resetGame();

        return;
      }

      const version = ++requestVersion;

      set({
        isLoading: true,
        error: null,
      });

      try {
        const { result } = await postJson(
          GAME_API,
          {
            action: "quit",

            sessionId: state.sessionId,

            requestId: generateRequestId(),
          },
          AbortSignal.timeout(15000)
        );

        if (version !== requestVersion) return;

        if (
          !result.success &&
          result.error.code !== "SESSION_EXPIRED" &&
          result.error.code !== "INVALID_SESSION"
        ) {
          throw new Error(result.error.message);
        }

        get().resetGame();
      } catch (error) {
        if (version !== requestVersion) return;

        set({
          isLoading: false,

          error:
            error instanceof Error
              ? error.message
              : "판을 그만두지 못했습니다. 다시 시도해 주세요.",
        });
      }
    },

    /* ====================================
       게임 상태 초기화
    ==================================== */

    resetGame: () => {
      ++requestVersion;

      const sessionId = get().sessionId;

      if (sessionId) {
        removeSession(sessionId);
      }

      set(createInitialState());
    },

    /* ====================================
       오류 메시지 제거
    ==================================== */

    clearError: () => {
      set({
        error: null,
      });
    },

    /* ====================================
       역린 연출 종료

       실제 역린 발견 기록은 유지
    ==================================== */

    clearTabooEvent: () => {
      set({
        triggeredTabooId: null,

        triggeredTaboo: null,

        isNewDiscovery: false,
      });
    },

    /* ====================================
       속사정 알림 종료

       알아낸 속사정 목록은 유지
    ==================================== */

    clearNewClue: () => {
      set({
        newClueId: null,
      });
    },

    /* ====================================
       보이스 재생 종료
    ==================================== */

    clearVoice: () => {
      set({
        voice: null,
      });
    },
  })
);

/* ========================================
   18. 게임 종료 여부
======================================== */

export function isGameFinished(
  status: GameState["gameStatus"]
): boolean {
  return (
    status === "success" ||
    status === "failure" ||
    status === "specialEnding"
  );
}

/* ========================================
   21. 퀴즈 API 요청 타입
======================================== */

type QuizAction =
  | "quiz_start"
  | "quiz_answer"
  | "quiz_continue";

interface QuizRequest {
  action: QuizAction;

  requestId: string;

  sessionId: string;

  stageId: StageId;

  triggerId: string;

  quizSessionId?: string;

  questionId?: string;

  selectedAnswer?: QuizChoice | null;
}

/* ========================================
   22. 퀴즈 서버 응답 처리
======================================== */

function readQuiz(
  response: GameServerResponse
) {
  /* 일반 대화 상태 */

  if (response.gameStatus !== "quiz") {
    return {
      quizPhase: "idle" as const,
      quizSession: null,
      quizResult: null,
    };
  }

  /* 스테이지 및 트리거 검증 */

  if (
    response.stageId !== 5 ||
    !response.quizTriggerId
  ) {
    throw new Error(BROKEN_MESSAGE);
  }

  const quiz = response.quizSession;

  const result =
    response.quizResult ?? null;

  /* NPC 도발 및 도전 대기 */

  if (
    !quiz &&
    !result &&
    !response.quizUsed
  ) {
    return {
      quizPhase: "ready" as const,
      quizSession: null,
      quizResult: null,
    };
  }

  /* 퀴즈 세션 검증 */

  if (
    !quiz ||
    !quiz.sessionId ||
    !response.quizUsed ||
    quiz.stageId !== response.stageId ||
    quiz.triggerId !== response.quizTriggerId ||
    !Array.isArray(quiz.questions) ||
    quiz.questions.length === 0 ||
    !Array.isArray(quiz.answers)
  ) {
    throw new Error(BROKEN_MESSAGE);
  }

  /* 퀴즈 종료 */

  if (
    quiz.status === "finished" &&
    result &&
    result.sessionId === quiz.sessionId &&
    result.category === quiz.category &&
    result.totalCount === quiz.questions.length &&
    result.details?.length === result.totalCount &&
    result.reward
  ) {
    return {
      quizPhase: "finished" as const,
      quizSession: quiz,
      quizResult: result,
    };
  }

  /* 퀴즈 진행 */

  if (
    quiz.status === "playing" &&
    !result &&
    Number.isInteger(quiz.currentIndex) &&
    quiz.questions[quiz.currentIndex]
      ?.options?.length === 4 &&
    Number.isFinite(quiz.expiresAt) &&
    quiz.timeLimit > 0
  ) {
    return {
      quizPhase: "playing" as const,
      quizSession: quiz,
      quizResult: null,
    };
  }

  throw new Error(BROKEN_MESSAGE);
}

/* ========================================
   23. 퀴즈 실행 및 서버 연동
======================================== */

async function runQuiz(
  action: QuizAction,
  choice?: QuizChoice | null
) {
  const { getState, setState } =
    useGameStore;

  const state = getState();

  const quiz = state.quizSession;

  /* 실행 가능 여부 검사 */

  if (
    state.gameStatus !== "quiz" ||
    state.stageId !== 5 ||
    !state.sessionId ||
    !state.quizTriggerId ||
    state.isSessionExpired ||
    state.isLoading ||
    state.isRestoring ||
    state.quizBusy
  ) {
    return;
  }

  /* 다른 요청과 충돌 방지 */

  if (
    state.quizPending &&
    state.quizPending.action !== action
  ) {
    return;
  }

  /* 중복 퀴즈 발동 방지 */

  if (
    action === "quiz_start" &&
    (
      state.quizPhase !== "ready" ||
      state.quizUsed
    )
  ) {
    return;
  }

  /* 답안 제출 가능 여부 */

  if (
    action === "quiz_answer" &&
    (
      state.quizPhase !== "playing" ||
      !quiz ||
      choice === undefined
    )
  ) {
    return;
  }

  /* 결과 확인 가능 여부 */

  if (
    action === "quiz_continue" &&
    state.quizPhase !== "finished"
  ) {
    return;
  }

  /* API 요청 데이터 */

  const request: QuizRequest =
    state.quizPending ?? {
      action,

      requestId: generateRequestId(),

      sessionId: state.sessionId,

      stageId: state.stageId,

      triggerId: state.quizTriggerId,

      quizSessionId: quiz?.sessionId,

      ...(action === "quiz_answer" && quiz
        ? {
            questionId:
              quiz.questions[
                quiz.currentIndex
              ].id,

            selectedAnswer:
              quiz.expiresAt !== null &&
              Date.now() >= quiz.expiresAt
                ? null
                : choice,
          }
        : {}),
    };

  /* 이전 게임 응답 무효화 */

  const version = requestVersion;

  const isCurrentRequest = () =>
    version === requestVersion &&
    getState().quizPending === request &&
    getState().sessionId === state.sessionId;

  /* 요청 시작 */

  setState({
    quizBusy: true,
    quizError: null,
    quizPending: request,
  });

  try {
    const response = await requestGameApi(
      GAME_API,
      { ...request }
    );

    if (!isCurrentRequest()) return;

    const next = readQuiz(response);

    const nextQuiz = next.quizSession;

    /* 서버 응답 검증 */

    if (
      response.requestId !== request.requestId ||
      response.sessionId !== state.sessionId ||
      response.stageId !== state.stageId ||
      !response.quizUsed
    ) {
      throw new Error(BROKEN_MESSAGE);
    }

    /* 트리거 검증 */

    if (
      action !== "quiz_continue" &&
      response.quizTriggerId !==
        state.quizTriggerId
    ) {
      throw new Error(BROKEN_MESSAGE);
    }

    /* 첫 번째 문제 검증 */

    if (
      action === "quiz_start" &&
      (
        next.quizPhase !== "playing" ||
        nextQuiz?.currentIndex !== 0
      )
    ) {
      throw new Error(
        "퀴즈를 시작하지 못했습니다. 다시 시도해 주세요."
      );
    }

    /* 답안 제출 결과 검증 */

    if (action === "quiz_answer") {
      if (
        !quiz ||
        !nextQuiz ||
        nextQuiz.sessionId !== quiz.sessionId ||
        nextQuiz.questions.length !==
          quiz.questions.length
      ) {
        throw new Error(BROKEN_MESSAGE);
      }

      const isLastQuestion =
        quiz.currentIndex + 1 ===
        quiz.questions.length;

      if (isLastQuestion) {
        if (next.quizPhase !== "finished") {
          throw new Error(BROKEN_MESSAGE);
        }
      } else {
        if (
          next.quizPhase !== "playing" ||
          nextQuiz.currentIndex !==
            quiz.currentIndex + 1
        ) {
          throw new Error(BROKEN_MESSAGE);
        }
      }
    }

    /* 일반 대화 또는 엔딩 복귀 검증 */

    if (
      action === "quiz_continue" &&
      response.gameStatus !== "playing" &&
      !isGameFinished(response.gameStatus)
    ) {
      throw new Error(BROKEN_MESSAGE);
    }

    /* 서버에서 계산한 게임 상태 반영 */

    getState().applyServerResponse(response);

  } catch (error) {
    if (!isCurrentRequest()) return;

    /* 게임 세션 만료 */

    if (
      error instanceof GameApiError &&
      (
        error.code === "SESSION_EXPIRED" ||
        error.code === "INVALID_SESSION"
      )
    ) {
      getState().expireSession();

      return;
    }

    /* 오류 상태 저장 */

    setState({
      quizBusy: false,

      quizError:
        error instanceof Error
          ? error.message
          : "퀴즈를 불러오지 못했습니다. 다시 시도해 주세요.",
    });

    /* 답안 재전송 토스트 연결 */

    if (action === "quiz_answer") {
      throw error;
    }
  }
}