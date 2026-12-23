import { RATE_LIMITS } from "@/lib/server/config";
import { fail, ok } from "@/lib/server/http";
import { getPlayerService } from "@/lib/server/playerService";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";
import { parseGenRankQuery } from "@/lib/server/requestSchemas";

/* ========================================
   GET /api/genrank/:stageId
   GET /api/genrank/:stageId?sessionId=...

   스테이지의 두 브랜드에 대한 GenRank.com 데이터. 응답은 StageGenRankResponse.

   - genRank    : 브리핑 화면의 stage.genRank 자리에 그대로 넣을 수 있는 값
   - detail     : 측정 질문, AI 서비스별 언급 횟수, 지난주 순위, GenRank 페이지 주소
   - attribution: 함께 표시하는 출처

   sessionId 를 주면 그 판을 시작할 때 고정한 데이터를 돌려준다.
   아직 받아 온 데이터가 없으면 genRank 와 detail 이 null 이다.

   GenRank API 는 서버에서만 부른다. 이 라우트는 보관해 둔 값을 읽고,
   새 주간이 나올 때가 지났을 때만 GenRank 에 다시 묻는다.
======================================== */

/* 스테이지 데이터는 누구에게나 같고 주 단위로만 바뀐다. */
const SHARED_CACHE = "public, max-age=60, s-maxage=300";

export async function GET(
  request: Request,
  context: { params: Promise<{ stageId: string }> }
) {
  try {
    assertRateLimit("read", getClientKey(request), RATE_LIMITS.read);

    const { stageId } = await context.params;
    const query = parseGenRankQuery(stageId, new URL(request.url));

    const data = await getPlayerService().stageGenRank({
      stageId: query.stageId,
      ...(query.sessionId !== undefined ? { sessionId: query.sessionId } : {}),
    });

    /* 한 판에 고정된 데이터와, 아직 받아 오지 못한 상태는 캐시하지 않는다. */
    const cacheable = query.sessionId === undefined && data.genRank !== null;

    return ok(data, cacheable ? { cacheControl: SHARED_CACHE } : {});
  } catch (error) {
    return fail(error, "api/genrank");
  }
}
