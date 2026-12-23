import { RATE_LIMITS } from "@/lib/server/config";
import { getGameService } from "@/lib/server/gameService";
import { fail, ok, readJsonBody } from "@/lib/server/http";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";
import { parseChatRequest } from "@/lib/server/requestSchemas";

/* ========================================
   POST /api/chat

   { sessionId, stageId, playerMessage, requestId }

   플레이어 발언 하나를 처리한다.
   AI 판정 → 게임 엔진 → (게임이 끝났다면) 엔딩 장면 생성.
   같은 requestId 를 다시 보내면 처음 결과를 그대로 돌려준다.
======================================== */

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    /* 형식이 틀린 요청도 횟수에 넣도록 검증보다 먼저 센다. */
    assertRateLimit("chat", getClientKey(request), RATE_LIMITS.chat);

    const body = parseChatRequest(await readJsonBody(request));

    return ok(await getGameService().chat(body));
  } catch (error) {
    return fail(error, "api/chat");
  }
}
