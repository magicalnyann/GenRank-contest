import { revalidatePath } from "next/cache";

import { getGenRankService } from "@/lib/genrank/service";
import { refuseUnlessCron } from "@/lib/server/cron";
import { fail, ok } from "@/lib/server/http";

/* ========================================
   GET  /api/internal/genrank/sync
   POST /api/internal/genrank/sync
   ...?force=1  이미 최신이어도 다시 받는다 (스테이지 매핑을 바꿨을 때)

   GenRank 에 새 주간이 나왔는지 확인하고, 나왔으면 전 스테이지의 데이터를 받아 보관한다.
   응답은 GenRankSyncReport.

   Vercel Cron 이 하루에 한 번 호출한다. (vercel.json)
   GenRank 한도 때문에 한 번에 다 받지 못한 스테이지는 pending 으로 표시되고,
   다음 호출이나 그 스테이지를 여는 요청이 마저 받는다.
======================================== */

export const maxDuration = 60;

async function handle(request: Request) {
  const refused = refuseUnlessCron(request);

  if (refused) return refused;

  try {
    const force = ["1", "true"].includes(
      new URL(request.url).searchParams.get("force") ?? ""
    );

    const report = await getGenRankService().sync({ force });

    console.info(
      `[genrank] 정기 갱신: 최신 주 ${report.latestWeek ?? "-"}, ` +
        report.stages
          .map((stage) => `${stage.stageId}=${stage.status}`)
          .join(" ") +
        (report.error ? `, 오류: ${report.error}` : "")
    );

    /* 미리 만들어 둔 화면을 모두 새 데이터로 다시 만들게 한다.
       순위와 답변이 첫 화면부터 브랜드 페이지까지 두루 나온다. */
    if (report.stages.some((stage) => stage.status === "updated")) {
      revalidatePath("/", "layout");
    }

    return ok(report);
  } catch (error) {
    return fail(error, "api/internal/genrank/sync");
  }
}

export const GET = handle;
export const POST = handle;
