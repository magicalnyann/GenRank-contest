import { RATE_LIMITS } from "@/lib/server/config";
import { getGameService } from "@/lib/server/gameService";
import { fail, ok, readJsonBody } from "@/lib/server/http";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";
import { parseGameRequest } from "@/lib/server/requestSchemas";

/* ========================================
   POST /api/game

   { action: "start",   stageId, requestId }
   { action: "restore", sessionId, stageId, requestId }
   { action: "quit",    sessionId }

   start 는 NPC 의 첫 대사를 만들기 위해 AI 를 한 번 호출한다.
======================================== */

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = parseGameRequest(await readJsonBody(request));
    const service = getGameService();

    switch (body.action) {
      case "start":
        assertRateLimit("start", getClientKey(request), RATE_LIMITS.start);

        return ok(await service.start(body));

      case "restore":
        return ok(await service.restore(body));

      case "quit":
        return ok(await service.quit(body));
    }
  } catch (error) {
    return fail(error, "api/game");
  }
}
