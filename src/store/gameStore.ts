"use client";

import { create } from "zustand";

import type {
  AIChatResponse,
  AIAnalysisResult,
  AIGameStatus,
} from "@/types/ai";

import type { StageId } from "@/types/game";
import type {
  QuizSession,
  QuizResult,
  QuizChoice,
} from "@/types/quiz";
import type { EndingType } from "@/types/taboo";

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

export interface GameServerResponse
  extends AIChatResponse {
  stageId: StageId;

  maxTurns: number;

  lastActivityAt: number;
  expiresAt: number;

  voice?: GameVoice;

  conversationHistory: GameChatMessage[];

  triggeredTabooIds: string[];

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

  isNewDiscovery: boolean;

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

  isPaused: boolean;

  isRestoring: boolean;

  /* 오류 */

  error: string | null;

  /* 네트워크 재시도 */

  pendingRequestId: string | null;

  pendingMessage: string | null;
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

  sendMessage: (message: string) => Promise<void>;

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

  isNewDiscovery: false,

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

  isPaused: false,

  isRestoring: false,

  error: null,

  pendingRequestId: null,

  pendingMessage: null,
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

/* ========================================
   15. 공통 API 요청
======================================== */

async function requestGameApi(
  url: string,
  body: Record<string, unknown>
): Promise<GameServerResponse> {
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 60000);

  try {
    const response = await fetch(url, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(body),

      signal: controller.signal,

      cache: "no-store",
    });

    const contentType =
      response.headers.get("content-type");

    if (!contentType?.includes("application/json")) {
      throw new Error(
        "게임 서버에 연결할 수 없습니다."
      );
    }

    const result =
      (await response.json()) as GameApiResult;

    if (!result.success) {
      throw new GameApiError(
        result.error.code,
        result.error.message,
        result.error.retryable
      );
    }

    if (!response.ok) {
      throw new Error(
        "서버 요청 처리에 실패했습니다."
      );
    }

    const data = result.data;

    if (
      !data ||
      typeof data.sessionId !== "string" ||
      !Array.isArray(data.conversationHistory) ||
      !Array.isArray(data.triggeredTabooIds) ||
      !Number.isFinite(data.persuasion) ||
      !Number.isInteger(data.remainingTurns) ||
      !Number.isFinite(data.expiresAt)
    ) {
      throw new Error(
        "게임 서버의 응답 형식이 올바르지 않습니다."
      );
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
          throw new Error(
            "스테이지 정보가 일치하지 않습니다."
          );
        }

        get().applyServerResponse(response);
      } catch (error) {
        if (version !== requestVersion) return;

        set({
          isLoading: false,

          error:
            error instanceof Error
              ? error.message
              : "게임 시작에 실패했습니다.",
        });
      }
    },

    /* ====================================
       플레이어 메시지 전송
    ==================================== */

    sendMessage: async (message) => {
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
          error: "메시지를 입력해 주세요.",
        });

        return;
      }

      if (text.length > 500) {
        set({
          error: "메시지는 500자까지 입력할 수 있습니다.",
        });

        return;
      }

      if (
        state.pendingMessage &&
        state.pendingMessage !== text
      ) {
        set({
          error:
            "이전 메시지의 처리 결과를 먼저 확인해 주세요.",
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

        triggeredTabooId: null,

        isNewDiscovery: false,

        pendingRequestId: requestId,

        pendingMessage: text,
      });

      try {
        const response = await requestGameApi(
          CHAT_API,
          {
            sessionId: state.sessionId,

            stageId: state.stageId,

            playerMessage: text,

            requestId,
          }
        );

        if (version !== requestVersion) return;

        if (
          response.sessionId !== state.sessionId ||
          response.requestId !== requestId
        ) {
          throw new Error(
            "게임 응답 정보가 일치하지 않습니다."
          );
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

          error:
            error instanceof Error
              ? error.message
              : "메시지 전송에 실패했습니다.",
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
        state.pendingMessage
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

        currentTurn: response.currentTurn,

        remainingTurns:
          response.remainingTurns,

        maxTurns: response.maxTurns,

        npcMessage: response.npcMessage,

        emotion: response.emotion,

        voice: selectedVoice,

        voiceSequence:
          state.voiceSequence + 1,

        conversationHistory:
          response.conversationHistory,

        triggeredTabooId:
          response.triggeredTabooId,

        triggeredTabooIds:
          response.triggeredTabooIds,

        isNewDiscovery:
          response.isNewDiscovery,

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

        isRestoring: false,

        error: null,

        pendingRequestId: null,

        pendingMessage: null,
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
          throw new Error(
            "복구할 게임 정보가 일치하지 않습니다."
          );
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
              : "게임 복구에 실패했습니다.",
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
          "60분 동안 활동이 없어 게임 세션이 만료되었습니다.",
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
        const response = await fetch(GAME_API, {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            action: "quit",

            sessionId: state.sessionId,

            requestId: generateRequestId(),
          }),

          signal: AbortSignal.timeout(15000),
        });

        const result = await response.json();

        if (version !== requestVersion) return;

        if (
          !result.success &&
          result.error?.code !== "SESSION_EXPIRED" &&
          result.error?.code !== "INVALID_SESSION"
        ) {
          throw new Error(
            result.error?.message ??
              "게임 종료에 실패했습니다."
          );
        }

        get().resetGame();
      } catch (error) {
        if (version !== requestVersion) return;

        set({
          isLoading: false,

          error:
            error instanceof Error
              ? error.message
              : "게임 종료에 실패했습니다.",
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

        isNewDiscovery: false,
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
   18. 캐릭터 감정별 이미지 경로
======================================== */

const CHARACTER_IMAGE_MAP: Record<GameEmotion, string> = {
  normal: "메인",
  smile: "미소",
  doubt: "의심",
  angry: "분노",
  surprised: "당황",
  defeat: "함락",
};

export function getCharacterImagePath(
  stageId: StageId,
  emotion: GameEmotion = "normal"
): string {
  let imageName = CHARACTER_IMAGE_MAP[emotion] ?? "메인";

  // STAGE 05 음침녀 전용 이미지
  if (stageId === 5) {
    if (emotion === "smile") imageName = "비웃음";
    if (emotion === "doubt") imageName = "째려보기";
  }

  return `/images/characters/${stageId}_${imageName}.png`;
}

/* ========================================
   19. 캐릭터 보이스 경로
======================================== */

export function getVoicePath(
  stageId: StageId,
  voice: GameVoice
): string {
  return `/audio/voices/${stageId}_${voice}.wav`;
}

/* ========================================
   20. 게임 종료 여부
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
    throw new Error(
      "퀴즈 발동 정보가 누락되었습니다."
    );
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
    throw new Error(
      "퀴즈 세션이 일치하지 않습니다."
    );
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

  throw new Error(
    "문제 또는 채점 결과를 확인할 수 없습니다."
  );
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
      throw new Error(
        "퀴즈 응답 정보가 일치하지 않습니다."
      );
    }

    /* 트리거 검증 */

    if (
      action !== "quiz_continue" &&
      response.quizTriggerId !==
        state.quizTriggerId
    ) {
      throw new Error(
        "퀴즈 트리거가 일치하지 않습니다."
      );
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
        "퀴즈를 시작할 수 없습니다."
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
        throw new Error(
          "퀴즈 세션이 일치하지 않습니다."
        );
      }

      const isLastQuestion =
        quiz.currentIndex + 1 ===
        quiz.questions.length;

      if (isLastQuestion) {
        if (next.quizPhase !== "finished") {
          throw new Error(
            "퀴즈 결과를 확인할 수 없습니다."
          );
        }
      } else {
        if (
          next.quizPhase !== "playing" ||
          nextQuiz.currentIndex !==
            quiz.currentIndex + 1
        ) {
          throw new Error(
            "다음 문제를 불러올 수 없습니다."
          );
        }
      }
    }

    /* 일반 대화 또는 엔딩 복귀 검증 */

    if (
      action === "quiz_continue" &&
      response.gameStatus !== "playing" &&
      !isGameFinished(response.gameStatus)
    ) {
      throw new Error(
        "게임 진행 상태를 확인할 수 없습니다."
      );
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
          : "퀴즈 요청에 실패했습니다.",
    });

    /* 답안 재전송 토스트 연결 */

    if (action === "quiz_answer") {
      throw error;
    }
  }
}
/* ========================================
   22. 엔딩 도감 영구 저장
======================================== */

export const ENDING_BOOK_KEY =
  "ntr_ending_collection_v1";

export type EndingBook = Record<
  string,
  {
    count: number;
    firstUnlockedAt: string;
    lastSessionId: string;
  }
>;

/* ========================================
   엔딩 획득 기록 추가
======================================== */

export function addEndingWin(
  book: EndingBook,
  id: string,
  session: string
): EndingBook {
  const old = book[id];

  // 동일 세션 중복 저장 방지
  if (old?.lastSessionId === session) {
    return book;
  }

  return {
    ...book,

    [id]: {
      count: (old?.count ?? 0) + 1,

      firstUnlockedAt:
        old?.firstUnlockedAt ??
        new Date().toISOString(),

      lastSessionId: session,
    },
  };
}

/* ========================================
   엔딩 도감 기록 불러오기
======================================== */

export function loadEndingBook(): EndingBook {
  const raw = localStorage.getItem(
    ENDING_BOOK_KEY
  );

  if (raw === null) return {};

  const book: EndingBook = JSON.parse(raw);

  if (
    !book ||
    typeof book !== "object" ||
    Array.isArray(book) ||
    Object.values(book).some(
      (v) =>
        !v ||
        !Number.isInteger(v.count) ||
        v.count < 1 ||
        !Number.isFinite(
          Date.parse(v.firstUnlockedAt)
        )
    )
  ) {
    throw new Error("엔딩 기록 형식 오류");
  }

  return book;
}

/* ========================================
   게임 엔딩 발생 자동 감지
======================================== */

if (typeof window !== "undefined") {
  useGameStore.subscribe((state, prev) => {
    const {
      stageId,
      sessionId,
      gameStatus,
    } = state;

    if (
      !stageId ||
      !sessionId ||
      (
        prev.sessionId === sessionId &&
        prev.gameStatus === gameStatus
      )
    ) {
      return;
    }

    const slot =
      gameStatus === "success"
        ? 1
        : gameStatus === "failure"
        ? 2
        : gameStatus === "specialEnding"
        ? 3
        : 0;

    if (!slot) return;

    try {
      const book = loadEndingBook();

      const next = addEndingWin(
        book,
        "S0" + stageId + "_E0" + slot,
        sessionId
      );

      if (next === book) return;

      localStorage.setItem(
        ENDING_BOOK_KEY,
        JSON.stringify(next)
      );

      window.dispatchEvent(
        new Event("ntr:endings-changed")
      );
    } catch (error) {
      console.error(
        "엔딩 기록 저장 실패",
        error
      );
    }
  });
}