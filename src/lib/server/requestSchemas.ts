import { z } from "zod";

import { MAX_MESSAGE_LENGTH } from "./config";
import { GameError } from "./errors";

/* ========================================
   최애뺏기! - 게임 API 요청 검증

   클라이언트(src/store/gameStore.ts)가 보내는 형태를 기준으로 한다.
======================================== */

const id = z.string().trim().min(8).max(100);

const stageId = z.number().int().min(1).max(7);

/* POST /api/game */
const gameRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("start"),
    stageId,
    requestId: id,
  }),
  z.object({
    action: z.literal("restore"),
    sessionId: id,
    stageId: stageId.optional(),
    requestId: id,
  }),
  z.object({
    action: z.literal("quit"),
    sessionId: id,
  }),

  /* 퀴즈. 클라이언트가 함께 보내는 triggerId 는 서버가 세션에서 알고 있어 읽지 않는다. */
  z.object({
    action: z.literal("quiz_start"),
    sessionId: id,
    stageId: stageId.optional(),
    requestId: id,
  }),
  z.object({
    action: z.literal("quiz_answer"),
    sessionId: id,
    stageId: stageId.optional(),
    requestId: id,
    quizSessionId: id,
    questionId: z.string().trim().min(1).max(100),

    /* 고르지 못하고 시간이 끝났으면 null */
    selectedAnswer: z
      .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])
      .nullable(),
  }),
  z.object({
    action: z.literal("quiz_continue"),
    sessionId: id,
    stageId: stageId.optional(),
    requestId: id,
    quizSessionId: id,
  }),
]);

export type GameRequest = z.infer<typeof gameRequestSchema>;

/* POST /api/chat
   플레이어 발언은 playerMessage 로 받는다.
   타입 정의(AIChatRequest)의 이름인 message 도 함께 받는다.
   allyId 는 발언에 붙일 AI 지원군(GenRank 의 AI 서비스 식별자)이다. */
const chatRequestSchema = z.object({
  sessionId: id,
  requestId: id,
  stageId: stageId.optional(),
  playerMessage: z.string().optional(),
  message: z.string().optional(),
  allyId: z.string().trim().min(1).max(100).nullish(),
});

export interface ChatRequest {
  sessionId: string;
  requestId: string;
  stageId?: number;
  playerMessage: string;
  allyId?: string;
}

/* GET /api/ranking?stageId=5&limit=20
   stageId 가 없으면 전체 랭킹이다. */
const rankingQuerySchema = z.object({
  stageId: z.coerce.number().pipe(stageId).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export type RankingQuery = z.infer<typeof rankingQuerySchema>;

/* GET /api/genrank/:stageId?sessionId=... */
const genRankQuerySchema = z.object({
  stageId: z.coerce.number().pipe(stageId),
  sessionId: id.optional(),
});

export type GenRankQuery = z.infer<typeof genRankQuerySchema>;

/* POST /api/collection/taboos
   숨은 엔딩의 조건이 되는 행동: 고양이 카드 열어 보기, 사직구장 배경 누르기 */
const secretActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("catView") }),
  z.object({ action: z.literal("stadiumClick"), sessionId: id }),
]);

export type SecretActionRequest = z.infer<typeof secretActionSchema>;

export function parseSecretAction(body: unknown): SecretActionRequest {
  const parsed = secretActionSchema.safeParse(body);

  if (!parsed.success) {
    throw new GameError("INVALID_INPUT", { cause: parsed.error });
  }

  return parsed.data;
}

export function parseGameRequest(body: unknown): GameRequest {
  const parsed = gameRequestSchema.safeParse(body);

  if (!parsed.success) {
    throw new GameError("INVALID_INPUT", { cause: parsed.error });
  }

  return parsed.data;
}

export function parseChatRequest(body: unknown): ChatRequest {
  const parsed = chatRequestSchema.safeParse(body);

  if (!parsed.success) {
    throw new GameError("INVALID_INPUT", { cause: parsed.error });
  }

  const { sessionId, requestId, stageId: stage, allyId } = parsed.data;
  const text = (parsed.data.playerMessage ?? parsed.data.message ?? "").trim();

  if (!text) {
    throw new GameError("INVALID_INPUT", {
      message: "할 말을 적어 주세요.",
    });
  }

  if (text.length > MAX_MESSAGE_LENGTH) {
    throw new GameError("INVALID_INPUT", {
      message: `메시지는 ${MAX_MESSAGE_LENGTH}자까지 입력할 수 있습니다.`,
    });
  }

  return {
    sessionId,
    requestId,
    playerMessage: text,
    ...(stage !== undefined ? { stageId: stage } : {}),
    ...(allyId ? { allyId } : {}),
  };
}

export function parseRankingQuery(url: URL): RankingQuery {
  const parsed = rankingQuerySchema.safeParse({
    stageId: url.searchParams.get("stageId") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    throw new GameError("INVALID_INPUT", { cause: parsed.error });
  }

  return parsed.data;
}

export function parseGenRankQuery(stage: string, url: URL): GenRankQuery {
  const parsed = genRankQuerySchema.safeParse({
    stageId: stage,
    sessionId: url.searchParams.get("sessionId") ?? undefined,
  });

  if (!parsed.success) {
    throw new GameError("INVALID_INPUT", { cause: parsed.error });
  }

  return parsed.data;
}
