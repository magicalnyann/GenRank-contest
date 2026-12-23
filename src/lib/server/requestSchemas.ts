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
]);

export type GameRequest = z.infer<typeof gameRequestSchema>;

/* POST /api/chat
   플레이어 발언은 playerMessage 로 받는다.
   타입 정의(AIChatRequest)의 이름인 message 도 함께 받는다. */
const chatRequestSchema = z.object({
  sessionId: id,
  requestId: id,
  stageId: stageId.optional(),
  playerMessage: z.string().optional(),
  message: z.string().optional(),
});

export interface ChatRequest {
  sessionId: string;
  requestId: string;
  stageId?: number;
  playerMessage: string;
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

  const { sessionId, requestId, stageId: stage } = parsed.data;
  const text = (parsed.data.playerMessage ?? parsed.data.message ?? "").trim();

  if (!text) {
    throw new GameError("INVALID_INPUT", {
      message: "메시지를 입력해 주세요.",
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
  };
}
