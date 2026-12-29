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
   서버 인스턴스마다 따로 세고, 하루 단위 한도는 getGameLimits() 의 값을 저장소에서 센다. */
export const RATE_LIMITS = {
  start: { limit: 60, windowMs: 10 * 60 * 1000 },
  chat: { limit: 120, windowMs: 60 * 1000 },
  quiz: { limit: 120, windowMs: 60 * 1000 },
  read: { limit: 240, windowMs: 60 * 1000 },

  /* 숨은 엔딩의 조건이 되는 행동. 손으로 빠르게 눌러도 걸리지 않을 만큼 둔다. */
  action: { limit: 240, windowMs: 60 * 1000 },
} as const;

/* 하루 한도를 세는 날짜 기준 시간대 (한국 표준시, UTC+9) */
const DAY_OFFSET_MS = 9 * 60 * 60 * 1000;

export const DAY_MS = 24 * 60 * 60 * 1000;

/* now 가 속한 날짜를 YYYY-MM-DD 로 돌려준다. */
export function dayKey(now: number): string {
  return new Date(now + DAY_OFFSET_MS).toISOString().slice(0, 10);
}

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

/* ========================================
   사용량 한도

   AI 호출 비용이 예상 밖으로 커지는 것을 막는다.
   0 으로 두면 그 한도는 적용하지 않는다.
======================================== */

export interface GameLimits {
  /* 하루 동안 처리할 AI 요청 수. 대화 한 턴을 1회로 센다. 게임 시작은 AI 를 부르지 않는다.
     요청 하나가 모델을 두 번까지 부를 수 있다.
     퀴즈 대결의 마무리 대사는 판마다 한 번뿐이라 따로 세지 않는다. */
  dailyAIRequests: number;

  /* 사용자 한 명이 하루에 시작할 수 있는 판 수 */
  dailyGamesPerUser: number;

  /* 접속 주소(IP) 하나가 하루에 할 수 있는 대화와 시작할 수 있는 판 수.
     쿠키를 지우면 사용자 한도를 피할 수 있으므로 함께 센다.
     학교나 회사, 이동통신망에서는 여러 사람이 주소 하나를 함께 쓰므로 넉넉하게 둔다. */
  dailyChatsPerIp: number;
  dailyGamesPerIp: number;
}

export function getGameLimits(): GameLimits {
  return {
    dailyAIRequests: readInt("AI_DAILY_REQUEST_LIMIT", 20_000, 0, 100_000_000),
    dailyGamesPerUser: readInt("USER_DAILY_GAME_LIMIT", 100, 0, 1_000_000),
    dailyChatsPerIp: readInt("IP_DAILY_REQUEST_LIMIT", 2_000, 0, 100_000_000),
    dailyGamesPerIp: readInt("IP_DAILY_GAME_LIMIT", 500, 0, 1_000_000),
  };
}

/* 대화 원문이 들어 있는 세션과 대화 기록의 보관 기간(일) */
export function getRetentionDays(): number {
  return readInt("DATA_RETENTION_DAYS", 30, 1, 3_650);
}

/* ========================================
   GenRank 설정

   키가 없으면 GenRank 를 부르지 않고, 이미 받아 둔 데이터만 쓴다.
   받아 둔 것도 없으면 AI 지원군과 시작 점수 없이 대화만 할 수 있다.
======================================== */

export interface GenRankConfig {
  apiKey: string;
  baseUrl: string;
  timeoutMs: number;
}

export function getGenRankConfig(): GenRankConfig | null {
  const apiKey = process.env.GENRANK_API_KEY?.trim();

  if (!apiKey) return null;

  return {
    apiKey,
    baseUrl:
      process.env.GENRANK_API_URL?.trim() || "https://www.genrank.com/api/v2",
    timeoutMs: readInt("GENRANK_TIMEOUT_MS", 8_000, 1_000, 30_000),
  };
}

/* ========================================
   Supabase 설정

   서버는 RLS 를 우회하는 secret(service_role) 키로만 접속한다.
   브라우저에 공개되는 anon(publishable) 키로는 기록을 쓸 수 없으므로
   그 키만 있으면 설정되지 않은 것으로 본다.
======================================== */

export type SupabaseConfig =
  | { status: "ready"; url: string; secretKey: string }
  | { status: "missing" }
  | { status: "publicKeyOnly" };

type SupabaseKeyKind = "secret" | "public" | "unknown";

export function classifySupabaseKey(key: string): SupabaseKeyKind {
  if (key.startsWith("sb_secret_")) return "secret";
  if (key.startsWith("sb_publishable_")) return "public";

  /* 예전 형식: JWT 의 role 로 구분한다. */
  const payload = key.split(".")[1];

  if (!payload) return "unknown";

  try {
    const claims: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    const role =
      typeof claims === "object" && claims !== null && "role" in claims
        ? claims.role
        : undefined;

    if (role === "service_role") return "secret";
    if (role === "anon") return "public";
  } catch {
    /* JWT 가 아니다. */
  }

  return "unknown";
}

export function getSupabaseConfig(): SupabaseConfig {
  const url = process.env.SUPABASE_URL?.trim();

  const keys = [
    process.env.SUPABASE_SECRET_KEY,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_API_KEY,
  ]
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value));

  if (!url || keys.length === 0) return { status: "missing" };

  const secretKey = keys.find((key) => classifySupabaseKey(key) !== "public");

  if (!secretKey) return { status: "publicKeyOnly" };

  return { status: "ready", url: url.replace(/\/+$/, ""), secretKey };
}

/* 프로덕션에서 메모리 저장소를 허용할지 여부.
   서버 프로세스가 하나뿐인 환경(직접 띄운 next start 등)에서만 켠다. */
export function isMemoryStoreAllowed(): boolean {
  return readFlag("ALLOW_MEMORY_STORE", false);
}
