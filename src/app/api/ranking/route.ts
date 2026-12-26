import { RATE_LIMITS } from "@/lib/server/config";
import { fail, ok } from "@/lib/server/http";
import { readUserId } from "@/lib/server/identity";
import { getPlayerService } from "@/lib/server/playerService";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";
import { parseRankingQuery } from "@/lib/server/requestSchemas";

/* ========================================
   GET /api/ranking?limit=20
   GET /api/ranking?stageId=5&limit=20

   전체 랭킹과 스테이지 랭킹. 응답은 RankingResponse.
   사용자마다 스테이지별 최고 점수 하나씩만 쓴다. (src/lib/game/score.ts)
======================================== */

export async function GET(request: Request) {
  try {
    assertRateLimit("read", getClientKey(request), RATE_LIMITS.read);

    const query = parseRankingQuery(new URL(request.url));

    return ok(
      await getPlayerService().ranking({
        userId: readUserId(request),
        ...(query.stageId !== undefined ? { stageId: query.stageId } : {}),
        ...(query.limit !== undefined ? { limit: query.limit } : {}),
      })
    );
  } catch (error) {
    return fail(error, "api/ranking");
  }
}
