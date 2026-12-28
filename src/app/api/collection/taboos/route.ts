import { RATE_LIMITS } from "@/lib/server/config";
import { fail, ok } from "@/lib/server/http";
import { readUserId } from "@/lib/server/identity";
import { getPlayerService } from "@/lib/server/playerService";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";
import { getGameRepository } from "@/lib/server/repository";
import { MemoryGameRepository } from "@/lib/server/repository/memory";

/* ========================================
   GET /api/collection/taboos

   역린 도감. 응답은 TabooCollectionResponse.
   아직 발견하지 못한 역린은 번호와 스테이지만 내려간다.
======================================== */
/* ========================================
   POST /api/collection/taboos

   히든엔딩 행동 기록
======================================== */

export async function POST(request: Request) {
  try {
    const userId = readUserId(request);

    if (!userId) {
      return Response.json(
        { error: "사용자 정보 없음" },
        { status: 401 }
      );
    }

    if (
      request.headers.get("origin") !==
      new URL(request.url).origin
    ) {
      return Response.json(
        { error: "잘못된 요청" },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);

    const repo = getGameRepository();

    /* 메모리 저장소에서 행동 기록 */

    if (!(repo instanceof MemoryGameRepository)) {
      return Response.json(
        { error: "Supabase 행동 기록 연동 필요" },
        { status: 501 }
      );
    }

    /* STAGE 05 — 내 사랑 뚱냥이 */

    if (body?.action === "catView") {
      const progress = await repo.getProgress(userId);

      const discovered = progress.taboos.some(
        (item) =>
          item.id === "S05_T07" &&
          item.count > 0
      );

      if (!discovered) {
        return Response.json(
          { error: "미발견 역린" },
          { status: 403 }
        );
      }

      repo.incrementCatViews(userId);

      return ok({ saved: true });
    }

    /* STAGE 07 — 사직구장 배경 클릭 */

    if (
      body?.action === "stadiumClick" &&
      typeof body.sessionId === "string"
    ) {
      const session = await repo.getSession(
        body.sessionId
      );

      if (
        !session ||
        session.userId !== userId ||
        session.stageId !== 7 ||
        session.abandoned ||
        session.expiresAt <= Date.now() ||
        session.state.gameStatus !== "playing"
      ) {
        return Response.json(
          { error: "유효하지 않은 게임 상태" },
          { status: 403 }
        );
      }

      repo.incrementStadiumClicks(userId);

      return ok({ saved: true });
    }

    return Response.json(
      { error: "잘못된 행동" },
      { status: 400 }
    );
  } catch (error) {
    return fail(error, "api/collection/taboos");
  }
}

export async function GET(request: Request) {
  try {
    assertRateLimit("read", getClientKey(request), RATE_LIMITS.read);

    return ok(await getPlayerService().tabooCollection(readUserId(request)));
  } catch (error) {
    return fail(error, "api/collection/taboos");
  }
}
