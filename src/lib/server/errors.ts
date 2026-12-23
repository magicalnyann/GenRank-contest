import type { AIErrorCode, AIErrorResponse } from "@/types/ai";

/* ========================================
   최애뺏기! - 게임 API 오류

   message 는 플레이 화면에 그대로 표시된다.
   retryable 이 true 이면 클라이언트는 같은 requestId 로
   같은 메시지를 다시 보낸다.
======================================== */

interface ErrorSpec {
  status: number;
  message: string;
  retryable: boolean;
}

const AI_RETRY_MESSAGE =
  "상대방의 대답을 받지 못했습니다. 다시 시도해 주세요.";

const ERROR_SPECS: Record<AIErrorCode, ErrorSpec> = {
  INVALID_INPUT: {
    status: 400,
    message: "요청 형식이 올바르지 않습니다.",
    retryable: false,
  },
  INVALID_SESSION: {
    status: 404,
    message: "게임 세션을 찾을 수 없습니다.",
    retryable: false,
  },
  SESSION_EXPIRED: {
    status: 410,
    message: "게임 세션이 만료되었습니다.",
    retryable: false,
  },
  INVALID_STAGE: {
    status: 400,
    message: "존재하지 않는 스테이지입니다.",
    retryable: false,
  },
  AI_TIMEOUT: {
    status: 504,
    message: "상대방의 대답이 늦어지고 있습니다. 다시 시도해 주세요.",
    retryable: true,
  },
  AI_UNAVAILABLE: {
    status: 503,
    message: "지금은 대화를 이어갈 수 없습니다. 잠시 후 다시 시도해 주세요.",
    retryable: true,
  },
  INVALID_AI_RESPONSE: {
    status: 502,
    message: AI_RETRY_MESSAGE,
    retryable: true,
  },
  INVALID_TABOO_ID: {
    status: 502,
    message: AI_RETRY_MESSAGE,
    retryable: true,
  },
  INVALID_REBUTTAL_ID: {
    status: 502,
    message: AI_RETRY_MESSAGE,
    retryable: true,
  },
  INVALID_QUIZ_ID: {
    status: 502,
    message: AI_RETRY_MESSAGE,
    retryable: true,
  },
  RATE_LIMIT: {
    status: 429,
    message: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
    retryable: true,
  },
  GAME_ALREADY_FINISHED: {
    status: 409,
    message: "이미 종료된 게임입니다.",
    retryable: false,
  },
  QUIZ_IN_PROGRESS: {
    status: 409,
    message: "퀴즈가 진행 중입니다.",
    retryable: false,
  },
  DUPLICATE_REQUEST: {
    status: 409,
    message: "이전 메시지를 처리하는 중입니다.",
    retryable: false,
  },
  INTERNAL_ERROR: {
    status: 500,
    message: "서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
    retryable: true,
  },
};

export class GameError extends Error {
  readonly code: AIErrorCode;

  readonly status: number;

  readonly retryable: boolean;

  constructor(
    code: AIErrorCode,
    options: {
      /* 화면에 표시할 문구를 바꿀 때만 지정 */
      message?: string;
      retryable?: boolean;
      cause?: unknown;
    } = {}
  ) {
    const spec = ERROR_SPECS[code];

    super(options.message ?? spec.message, { cause: options.cause });

    this.name = "GameError";
    this.code = code;
    this.status = spec.status;
    this.retryable = options.retryable ?? spec.retryable;
  }

  toResponse(): AIErrorResponse {
    return {
      code: this.code,
      message: this.message,
      retryable: this.retryable,
    };
  }
}

/* 게임 엔진(src/lib/game)이 던지는 오류 코드 → API 오류 코드.
   캐릭터 데이터 자체의 결함은 내부 오류로 처리한다. */
const ENGINE_ERROR_CODES: Partial<Record<string, AIErrorCode>> = {
  INVALID_STAGE: "INVALID_STAGE",
  INVALID_INPUT: "INVALID_INPUT",
  DUPLICATE_REQUEST: "DUPLICATE_REQUEST",
  QUIZ_IN_PROGRESS: "QUIZ_IN_PROGRESS",
  GAME_ALREADY_FINISHED: "GAME_ALREADY_FINISHED",
  INVALID_AI_RESPONSE: "INVALID_AI_RESPONSE",
  INVALID_TABOO_ID: "INVALID_TABOO_ID",
  INVALID_REBUTTAL_ID: "INVALID_REBUTTAL_ID",
  INVALID_QUIZ_ID: "INVALID_QUIZ_ID",
};

export function toGameError(error: unknown): GameError {
  if (error instanceof GameError) return error;

  if (error instanceof Error) {
    const code = ENGINE_ERROR_CODES[error.message];

    if (code) return new GameError(code, { cause: error });
  }

  return new GameError("INTERNAL_ERROR", { cause: error });
}
