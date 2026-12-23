import { RATE_LIMITS } from "@/lib/server/config";
import { fail, ok } from "@/lib/server/http";
import { readUserId } from "@/lib/server/identity";
import { getPlayerService } from "@/lib/server/playerService";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";

/* ========================================
   GET /api/collection/taboos

   역린 도감. 응답은 TabooCollectionResponse.
   아직 발견하지 못한 역린은 번호와 스테이지만 내려간다.
======================================== */

export async function GET(request: Request) {
  try {
    assertRateLimit("read", getClientKey(request), RATE_LIMITS.read);

    return ok(await getPlayerService().tabooCollection(readUserId(request)));
  } catch (error) {
    return fail(error, "api/collection/taboos");
  }
}
