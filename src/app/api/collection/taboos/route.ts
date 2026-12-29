import { RATE_LIMITS } from "@/lib/server/config";
import { fail, ok, readJsonBody } from "@/lib/server/http";
import { readUserId } from "@/lib/server/identity";
import { getPlayerService } from "@/lib/server/playerService";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";
import { parseSecretAction } from "@/lib/server/requestSchemas";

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

/* ========================================
   POST /api/collection/taboos

   숨은 엔딩의 조건이 되는 행동을 센다. 몇 번째인지는 알려 주지 않는다.
     { action: "catView" }                    고양이 역린 카드를 열어 봄
     { action: "stadiumClick", sessionId }    STAGE 07 의 배경을 누름
======================================== */

export async function POST(request: Request) {
  try {
    assertRateLimit("action", getClientKey(request), RATE_LIMITS.action);

    await getPlayerService().recordAction(
      readUserId(request),
      parseSecretAction(await readJsonBody(request))
    );

    return ok({ saved: true });
  } catch (error) {
    return fail(error, "api/collection/taboos");
  }
}
