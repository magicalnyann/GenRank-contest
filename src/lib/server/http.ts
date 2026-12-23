import "server-only";

import { MAX_BODY_LENGTH } from "./config";
import { GameError, toGameError } from "./errors";

/* ========================================
   최애뺏기! - 게임 API 공통 응답

   성공: { success: true, data }
   실패: { success: false, error: { code, message, retryable } }
======================================== */

const HEADERS = { "Cache-Control": "no-store" };

export function ok<T>(
  data: T,
  options: {
    /* Set-Cookie 헤더 값 */
    cookie?: string;

    /* 누구에게나 같은 응답일 때만 준다. 주지 않으면 캐시하지 않는다. */
    cacheControl?: string;
  } = {}
): Response {
  const headers = new Headers(HEADERS);

  if (options.cacheControl) headers.set("Cache-Control", options.cacheControl);
  if (options.cookie) headers.append("Set-Cookie", options.cookie);

  return Response.json({ success: true, data }, { headers });
}

export function fail(error: unknown, context: string): Response {
  const gameError = toGameError(error);

  /* 서버 쪽 문제만 기록한다. 플레이어 입력 원문은 남기지 않는다. */
  if (gameError.status >= 500) {
    console.error(
      `[${context}] ${gameError.code}`,
      gameError.cause ?? gameError
    );
  }

  return Response.json(
    { success: false, error: gameError.toResponse() },
    { status: gameError.status, headers: HEADERS }
  );
}

export async function readJsonBody(request: Request): Promise<unknown> {
  let text: string;

  try {
    text = await request.text();
  } catch (cause) {
    throw new GameError("INVALID_INPUT", { cause });
  }

  if (!text || text.length > MAX_BODY_LENGTH) {
    throw new GameError("INVALID_INPUT");
  }

  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new GameError("INVALID_INPUT", { cause });
  }
}
