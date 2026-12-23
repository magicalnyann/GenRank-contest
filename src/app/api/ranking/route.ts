import { RATE_LIMITS } from "@/lib/server/config";
import { fail, ok } from "@/lib/server/http";
import { readUserId } from "@/lib/server/identity";
import { getPlayerService } from "@/lib/server/playerService";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";
import { parseRankingQuery } from "@/lib/server/requestSchemas";

/* ========================================
   GET /api/ranking?stageId=5&limit=20

   스테이지별 랭킹. 응답은 RankingResponse.
   사용자마다 가장 좋은 성공 기록 하나만, 적은 대화 횟수 → 짧은 시간 순.
======================================== */

export async function GET(request: Request) {
  try {
    assertRateLimit("read", getClientKey(request), RATE_LIMITS.read);

    const query = parseRankingQuery(new URL(request.url));

    return ok(
      await getPlayerService().ranking({
        stageId: query.stageId,
        userId: readUserId(request),
        ...(query.limit !== undefined ? { limit: query.limit } : {}),
      })
    );
  } catch (error) {
    return fail(error, "api/ranking");
  }
}
