import "server-only";

import { timingSafeEqual } from "node:crypto";

/* ========================================
   최애뺏기! - 내부 작업 라우트 인증

   /api/internal/* 은 정해진 시각에 Vercel Cron 이 호출한다. (vercel.json)
   Vercel 은 환경변수 CRON_SECRET 이 있으면
   Authorization: Bearer <CRON_SECRET> 헤더를 붙여 호출한다.
   직접 실행할 때도 같은 헤더를 붙인다.
======================================== */

function refuse(status: number, code: string, message: string): Response {
  return Response.json(
    { success: false, error: { code, message, retryable: false } },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

/* 호출을 받아들일 수 없으면 거절 응답을, 받아들일 수 있으면 null 을 돌려준다. */
export function refuseUnlessCron(request: Request): Response | null {
  const secret = process.env.CRON_SECRET?.trim();

  /* 비밀 값이 없으면 누구도 실행할 수 없다. */
  if (!secret) {
    return refuse(503, "NOT_CONFIGURED", "CRON_SECRET 이 설정되지 않았습니다.");
  }

  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);

  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return refuse(401, "UNAUTHORIZED", "인증에 실패했습니다.");
  }

  return null;
}
