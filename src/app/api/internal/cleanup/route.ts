import { DAY_MS, getRetentionDays } from "@/lib/server/config";
import { refuseUnlessCron } from "@/lib/server/cron";
import { fail, ok } from "@/lib/server/http";
import { getGameRepository } from "@/lib/server/repository";

/* ========================================
   GET /api/internal/cleanup

   보관 기간(DATA_RETENTION_DAYS)이 지난 세션과 대화 기록을 지운다.
   결과와 도감 기록은 남는다.

   Vercel Cron 이 하루에 한 번 호출한다. (vercel.json)
======================================== */

export const maxDuration = 60;

export async function GET(request: Request) {
  const refused = refuseUnlessCron(request);

  if (refused) return refused;

  try {
    const retentionDays = getRetentionDays();
    const cutoff = Date.now() - retentionDays * DAY_MS;
    const removedSessions = await getGameRepository().purge(cutoff);

    console.info(
      `[cleanup] ${retentionDays}일이 지난 세션 ${removedSessions}개를 지웠습니다.`
    );

    return ok({ removedSessions, retentionDays, cutoff });
  } catch (error) {
    return fail(error, "api/internal/cleanup");
  }
}
