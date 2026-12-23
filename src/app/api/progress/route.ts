import { RATE_LIMITS } from "@/lib/server/config";
import { fail, ok } from "@/lib/server/http";
import { readUserId } from "@/lib/server/identity";
import { getPlayerService } from "@/lib/server/playerService";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";

/* ========================================
   GET /api/progress

   스테이지 선택 화면용 진행 상황. 응답은 ProgressResponse.
   스테이지별 클리어 여부와 도감 수집 수, 히든 스테이지 해금 여부.
======================================== */

export async function GET(request: Request) {
  try {
    assertRateLimit("read", getClientKey(request), RATE_LIMITS.read);

    return ok(await getPlayerService().progress(readUserId(request)));
  } catch (error) {
    return fail(error, "api/progress");
  }
}
