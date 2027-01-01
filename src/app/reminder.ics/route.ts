import { reminderCalendar } from "@/lib/reminder";

/* ========================================
   GET /reminder.ics

   매주 일요일 오전 10시(한국 시간)에 울리는 일정 파일.
   받는 시각을 기준으로 다음 일요일부터 시작하므로 미리 만들어 두지 않는다.
======================================== */

export const dynamic = "force-dynamic";

export function GET() {
  return new Response(reminderCalendar(Date.now()), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="choeae-ppaetgi.ics"',
      "Cache-Control": "public, max-age=600",
    },
  });
}
