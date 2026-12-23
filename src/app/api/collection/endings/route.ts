import { RATE_LIMITS } from "@/lib/server/config";
import { fail, ok } from "@/lib/server/http";
import { readUserId } from "@/lib/server/identity";
import { getPlayerService } from "@/lib/server/playerService";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";

/* ========================================
   GET /api/collection/endings

   엔딩 도감. 응답은 EndingCollectionResponse.
   아직 보지 못한 엔딩은 번호, 스테이지, 종류만 내려간다.
======================================== */

export async function GET(request: Request) {
  try {
    assertRateLimit("read", getClientKey(request), RATE_LIMITS.read);

    return ok(await getPlayerService().endingCollection(readUserId(request)));
  } catch (error) {
    return fail(error, "api/collection/endings");
  }
}
