import { RATE_LIMITS } from "@/lib/server/config";
import { fail, ok } from "@/lib/server/http";
import { getPlayerService } from "@/lib/server/playerService";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";

/* ========================================
   GET /api/game/:id/result

   끝난 판의 결과 화면용 데이터. 응답은 GameResultResponse.
   엔딩 정보, 이번 판에서 건드린 역린, 새로 해금한 도감 항목이 들어 있다.
   아직 끝나지 않은 판이면 400 을 돌려준다.
======================================== */

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertRateLimit("read", getClientKey(request), RATE_LIMITS.read);

    const { id } = await context.params;

    return ok(await getPlayerService().gameResult(id));
  } catch (error) {
    return fail(error, "api/game/result");
  }
}
