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
    message: "보낸 내용을 읽지 못했습니다. 새로 고침한 뒤 다시 해 주세요.",
    retryable: false,
  },
  INVALID_SESSION: {
    status: 404,
    message: "이 판을 찾을 수 없습니다.",
    retryable: false,
  },
  SESSION_EXPIRED: {
    status: 410,
    message: "60분 동안 말을 걸지 않아 이 판이 끝났습니다.",
    retryable: false,
  },
  INVALID_STAGE: {
    status: 400,
    message: "없는 상대입니다.",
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
  INVALID_ALLY: {
    status: 400,
    message: "이번 판에서는 부를 수 없는 AI 지원군입니다.",
    retryable: false,
  },
  RATE_LIMIT: {
    status: 429,
    message: "너무 빠르게 여러 번 눌렀습니다. 잠시 후 다시 시도해 주세요.",
    retryable: true,
  },
  GAME_ALREADY_FINISHED: {
    status: 409,
    message: "이미 끝난 판입니다.",
    retryable: false,
  },
  QUIZ_IN_PROGRESS: {
    status: 409,
    message: "퀴즈를 먼저 풀어야 합니다.",
    retryable: false,
  },
  DUPLICATE_REQUEST: {
    status: 409,
    message: "앞서 보낸 말에 아직 대답하는 중입니다.",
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
  INVALID_ALLY: "INVALID_ALLY",
};

export function toGameError(error: unknown): GameError {
  if (error instanceof GameError) return error;

  if (error instanceof Error) {
    const code = ENGINE_ERROR_CODES[error.message];

    if (code) return new GameError(code, { cause: error });
  }

  return new GameError("INTERNAL_ERROR", { cause: error });
}
