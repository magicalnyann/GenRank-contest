import { RATE_LIMITS } from "@/lib/server/config";
import { fail, ok } from "@/lib/server/http";
import { getPlayerService } from "@/lib/server/playerService";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";

/* ========================================
   GET /api/stats

   스테이지별 전체 통계(끝까지 진행한 판 기준). 응답은 StatsResponse.
======================================== */

export async function GET(request: Request) {
  try {
    assertRateLimit("read", getClientKey(request), RATE_LIMITS.read);

    return ok(await getPlayerService().stats());
  } catch (error) {
    return fail(error, "api/stats");
  }
}
