import "server-only";

import { getAIConfig } from "@/lib/server/config";
import { GameError } from "@/lib/server/errors";

import { openAIProvider } from "./client";
import { mockProvider } from "./mock";
import {
  parseAnalysis,
  parseEnding,
  parseOpening,
  parseQuizReaction,
} from "./schema";
import { AIError } from "./types";

import type {
  AICallOptions,
  EndingInput,
  EndingScene,
  NpcAIProvider,
  NpcLine,
  QuizReactionInput,
  TurnAnalysis,
  TurnInput,
} from "./types";
import type { AIOpeningRequest } from "@/types/ai";

/* ========================================
   최애뺏기! - NPC 대화 생성

   제공자 호출, 응답 검증, 재시도, 실패 시 대체 처리를 맡는다.
   게임 상태는 건드리지 않는다.
======================================== */

/* 요청 하나에서 AI 호출에 쓸 수 있는 전체 시간.
   클라이언트는 60초에 요청을 끊는다. */
export const TURN_BUDGET_MS = 45_000;

/* 이보다 시간이 적게 남으면 새 호출을 시작하지 않는다. */
const MIN_ATTEMPT_MS = 4_000;

export class Deadline {
  private readonly endsAt: number;

  constructor(
    private readonly now: () => number,
    budgetMs: number = TURN_BUDGET_MS
  ) {
    this.endsAt = now() + budgetMs;
  }

  remaining(): number {
    return Math.max(0, this.endsAt - this.now());
  }
}

/* 설정이 잘못되었으면 GameError 를 던진다. */
export function getNpcAIProvider(): NpcAIProvider {
  let provider;

  try {
    provider = getAIConfig().provider;
  } catch (cause) {
    throw toGameError(
      new AIError("CONFIG", "AI 환경변수 값이 올바르지 않습니다.", cause)
    );
  }

  if (provider === "mock") {
    if (process.env.NODE_ENV === "production") {
      throw toGameError(
        new AIError(
          "CONFIG",
          "AI_PROVIDER=mock 은 프로덕션에서 사용할 수 없습니다."
        )
      );
    }

    return mockProvider;
  }

  return openAIProvider;
}

function toAIError(error: unknown): AIError {
  if (error instanceof AIError) return error;

  return new AIError(
    "UNAVAILABLE",
    error instanceof Error ? error.message : "알 수 없는 AI 오류",
    error
  );
}

function toGameError(error: AIError): GameError {
  switch (error.failure) {
    case "TIMEOUT":
      return new GameError("AI_TIMEOUT", { cause: error });

    case "UNAVAILABLE":
      return new GameError("AI_UNAVAILABLE", { cause: error });

    case "CONFIG":
      return new GameError("INTERNAL_ERROR", {
        message: "AI 설정에 문제가 있어 대화를 진행할 수 없습니다.",
        retryable: false,
        cause: error,
      });

    case "INVALID_RESPONSE":
    case "REFUSED":
      return new GameError("INVALID_AI_RESPONSE", { cause: error });
  }
}

function getTimeoutMs(): number {
  try {
    return getAIConfig().timeoutMs;
  } catch (cause) {
    throw new AIError("CONFIG", "AI 환경변수 값이 올바르지 않습니다.", cause);
  }
}

/* 일시적인 실패(시간 초과, 연결 실패, 형식 오류)는 남은 시간 안에서 다시 시도한다.
   설정 오류와 응답 거부는 다시 보내도 같으므로 바로 던진다. */
async function attempt<T>(
  label: string,
  deadline: Deadline,
  maxAttempts: number,
  call: (options: AICallOptions) => Promise<unknown>,
  parse: (raw: unknown) => T
): Promise<T> {
  const perAttemptMs = getTimeoutMs();

  let lastError: AIError | null = null;

  for (let count = 1; count <= maxAttempts; count += 1) {
    const timeoutMs = Math.min(perAttemptMs, deadline.remaining());

    if (timeoutMs < MIN_ATTEMPT_MS) break;

    try {
      return parse(
        await call({
          timeoutMs,
          ...(lastError?.failure === "INVALID_RESPONSE"
            ? { retryReason: lastError.message }
            : {}),
        })
      );
    } catch (error) {
      lastError = toAIError(error);

      if (lastError.failure === "CONFIG" || lastError.failure === "REFUSED") {
        throw lastError;
      }

      console.warn(
        `[ai] ${label} 실패 (${count}/${maxAttempts}) ${lastError.failure}: ${lastError.message}`
      );
    }
  }

  throw (
    lastError ?? new AIError("TIMEOUT", "AI 호출에 쓸 시간이 남지 않았습니다.")
  );
}

/* ========================================
   01. 턴 분석
======================================== */

/* 모델이 응답을 거부한 발언은 조작 시도와 같이 처리한다.
   턴은 소비되고 점수는 변하지 않는다. */
const REFUSED_TURN: TurnAnalysis = {
  analysis: {
    npcMessage: "…그 얘기에는 대답하지 않겠습니다.",
    emotion: "doubt",
    decision: { type: "invalid", reason: "irrelevantInput" },
    argumentSummary: "",
    discoveredClue: null,
  },
  voice: "거절",
  recommendsTarget: false,
};

export async function analyzeTurn(
  provider: NpcAIProvider,
  request: TurnInput,
  deadline: Deadline
): Promise<TurnAnalysis> {
  try {
    return await attempt(
      "analyze",
      deadline,
      2,
      (options) => provider.analyzeTurn(request, options),
      (raw) => parseAnalysis(raw, request)
    );
  } catch (error) {
    const aiError = toAIError(error);

    if (aiError.failure === "REFUSED") {
      console.warn("[ai] analyze: 모델이 응답을 거부해 invalid 로 처리합니다.");

      return structuredClone(REFUSED_TURN);
    }

    throw toGameError(aiError);
  }
}

/* ========================================
   02. 첫 등장 대사

   일시적인 실패는 준비된 대사로 대신해 게임을 시작한다.
   설정 오류는 숨기지 않고 그대로 알린다.
======================================== */

export async function generateOpening(
  provider: NpcAIProvider,
  request: AIOpeningRequest,
  deadline: Deadline,
  fallback: NpcLine | null
): Promise<NpcLine> {
  try {
    return await attempt(
      "opening",
      deadline,
      2,
      (options) => provider.generateOpening(request, options),
      parseOpening
    );
  } catch (error) {
    const aiError = toAIError(error);

    if (aiError.failure === "CONFIG" || !fallback) {
      throw toGameError(aiError);
    }

    console.warn(
      `[ai] opening: ${aiError.failure} — 준비된 첫 대사로 대신합니다.`
    );

    return fallback;
  }
}

/* ========================================
   03. 엔딩 장면

   승패는 이미 확정된 뒤이므로 실패해도 오류를 던지지 않는다.
======================================== */

export async function generateEnding(
  provider: NpcAIProvider,
  request: EndingInput,
  deadline: Deadline,
  fallback: EndingScene
): Promise<EndingScene> {
  try {
    return await attempt(
      "ending",
      deadline,
      1,
      (options) => provider.generateEnding(request, options),
      parseEnding
    );
  } catch (error) {
    const aiError = toAIError(error);

    console.error(
      `[ai] ending: ${aiError.failure} — 대체 문구로 대신합니다.`,
      aiError
    );

    return fallback;
  }
}

/* ========================================
   04. 퀴즈 결과 반응

   채점과 보상은 이미 끝난 뒤이므로 실패해도 오류를 던지지 않는다.
======================================== */

export async function generateQuizReaction(
  provider: NpcAIProvider,
  request: QuizReactionInput,
  deadline: Deadline,
  fallback: NpcLine
): Promise<NpcLine> {
  try {
    return await attempt(
      "quiz-reaction",
      deadline,
      1,
      (options) => provider.generateQuizReaction(request, options),
      parseQuizReaction
    );
  } catch (error) {
    const aiError = toAIError(error);

    console.warn(
      `[ai] quiz-reaction: ${aiError.failure} — 준비된 대사로 대신합니다.`
    );

    return fallback;
  }
}
