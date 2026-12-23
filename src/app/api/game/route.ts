import { RATE_LIMITS } from "@/lib/server/config";
import { getGameService } from "@/lib/server/gameService";
import { fail, ok, readJsonBody } from "@/lib/server/http";
import { readUserId, userCookie } from "@/lib/server/identity";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";
import { parseGameRequest } from "@/lib/server/requestSchemas";

/* ========================================
   POST /api/game

   { action: "start",   stageId, requestId }
   { action: "restore", sessionId, stageId, requestId }
   { action: "quit",    sessionId }

   start 는 NPC 의 첫 대사를 만들기 위해 AI 를 한 번 호출한다.
   처음 온 사용자에게는 익명 ID 쿠키(ntr_uid)를 발급한다.
======================================== */

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = parseGameRequest(await readJsonBody(request));
    const service = getGameService();

    switch (body.action) {
      case "start": {
        assertRateLimit("start", getClientKey(request), RATE_LIMITS.start);

        const started = await service.start({
          stageId: body.stageId,
          requestId: body.requestId,
          userId: readUserId(request),
        });

        return ok(started.response, { cookie: userCookie(started.userId) });
      }

      case "restore":
        assertRateLimit("read", getClientKey(request), RATE_LIMITS.read);

        return ok(await service.restore(body));

      case "quit":
        assertRateLimit("read", getClientKey(request), RATE_LIMITS.read);

        return ok(await service.quit(body));
    }
  } catch (error) {
    return fail(error, "api/game");
  }
}
