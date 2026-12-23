import "server-only";

import { createHash } from "node:crypto";

/* ========================================
   최애뺏기! - 익명 사용자 식별

   회원가입이 없으므로 서버가 임의의 ID 를 만들어 httpOnly 쿠키에 담는다.
   도감, 스테이지 진행, 랭킹 기록이 이 ID 에 쌓인다.
   쿠키 값은 응답 본문이나 랭킹에 그대로 내보내지 않는다.

   Request 의 Cookie 헤더를 직접 읽으므로 Next.js 요청 범위 밖(테스트)에서도 동작한다.
======================================== */

export const USER_COOKIE = "ntr_uid";

const MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

/* 쿠키에 담긴 사용자 ID. 없거나 형식이 다르면 null */
export function readUserId(request: Request): string | null {
  const header = request.headers.get("cookie");

  if (!header) return null;

  for (const part of header.split(";")) {
    const index = part.indexOf("=");

    if (index < 0 || part.slice(0, index).trim() !== USER_COOKIE) continue;

    const value = part.slice(index + 1).trim();

    return isUuid(value) ? value.toLowerCase() : null;
  }

  return null;
}

/* Set-Cookie 헤더 값 */
export function userCookie(userId: string): string {
  const attributes = [
    `${USER_COOKIE}=${userId}`,
    "Path=/",
    `Max-Age=${MAX_AGE_SECONDS}`,
    "HttpOnly",
    "SameSite=Lax",
  ];

  if (process.env.NODE_ENV === "production") attributes.push("Secure");

  return attributes.join("; ");
}

/* 랭킹에 보여 줄 익명 이름. 사용자 ID 를 되짚을 수 없게 해시에서 만든다. */
export function publicName(userId: string): string {
  const tag = createHash("sha256")
    .update(`ntr-ranking:${userId}`)
    .digest("hex")
    .slice(0, 4)
    .toUpperCase();

  return `익명의 설득가 #${tag}`;
}
