import "server-only";

/* ========================================
   최애뺏기! - 서버 설정

   환경변수는 호출 시점에 읽는다.
   (빌드 시점에는 값이 없어도 된다)
======================================== */

/* 무활동 세션 만료 시간.
   클라이언트 src/store/gameStore.ts 의 SESSION_DURATION 과 같아야 한다. */
export const SESSION_TTL_MS = 60 * 60 * 1000;

/* 플레이어 입력 길이 제한. 클라이언트 검증과 같은 값이다. */
export const MAX_MESSAGE_LENGTH = 500;

/* 요청 본문 크기 제한 (문자 수) */
export const MAX_BODY_LENGTH = 8 * 1024;

/* IP 기준 요청 제한. 같은 공유기 뒤의 여러 플레이어를 고려해 넉넉하게 둔다.
   사용자 단위 제한은 익명 인증이 붙은 뒤 추가한다. */
export const RATE_LIMITS = {
  start: { limit: 60, windowMs: 10 * 60 * 1000 },
  chat: { limit: 120, windowMs: 60 * 1000 },
} as const;

function readInt(name: string, fallback: number, min: number, max: number) {
  const raw = process.env[name]?.trim();

  if (!raw) return fallback;

  const value = Number(raw);

  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`환경변수 ${name} 값이 올바르지 않습니다: ${raw}`);
  }

  return value;
}

function readFlag(name: string, fallback: boolean) {
  const raw = process.env[name]?.trim().toLowerCase();

  if (!raw) return fallback;

  return raw === "true" || raw === "1";
}

/* ========================================
   AI 설정
======================================== */

export type AIProviderName = "openai" | "mock";

export interface AIConfig {
  provider: AIProviderName;
  timeoutMs: number;
  maxOutputTokens: number;
}

export function getAIConfig(): AIConfig {
  const raw = (process.env.AI_PROVIDER ?? "openai").trim().toLowerCase();

  if (raw !== "openai" && raw !== "mock") {
    throw new Error(`환경변수 AI_PROVIDER 값이 올바르지 않습니다: ${raw}`);
  }

  return {
    provider: raw,
    timeoutMs: readInt("AI_TIMEOUT_MS", 20_000, 1_000, 55_000),
    maxOutputTokens: readInt("AI_MAX_OUTPUT_TOKENS", 2_000, 200, 32_000),
  };
}

/* ========================================
   게임 설정
======================================== */

/* 퀴즈 역린 활성화 여부.
   꺼져 있으면 퀴즈 역린과 트리거를 AI 에게 전달하지 않는다. */
export function isQuizEnabled(): boolean {
  return readFlag("GAME_QUIZ_ENABLED", false);
}
