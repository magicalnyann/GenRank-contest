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

/* ========================================
   랜덤 닉네임 - 수식어 50개
======================================== */

const NICKNAME_ACTIONS = [
  "배고픈", "게임하는", "추파를 던지는", "야근하는", "졸린",
  "춤추는", "노래하는", "방귀 뀌는", "잠자는", "출근하는",
  "퇴근하는", "산책하는", "운동하는", "공부하는", "멍때리는",
  "커피 마시는", "라면 먹는", "코 고는", "양치하는", "샤워하는",
  "요리하는", "설거지하는", "청소하는", "빨래하는", "쇼핑하는",
  "여행하는", "낚시하는", "독서하는", "운전하는", "수영하는",
  "달리는", "점프하는", "구르는", "웃고 있는", "삐진",
  "화난", "당황한", "부끄러운", "외로운", "설레는",
  "짝사랑하는", "고백하는", "눈치 보는", "몰래 먹는", "도망가는",
  "지각한", "놀란", "꿈꾸는", "하품하는", "뒹굴거리는",
] as const;

/* ========================================
   랜덤 닉네임 - 동물 50개
======================================== */

const NICKNAME_ANIMALS = [
  "고양이", "강아지", "물범", "까마귀", "카피바라",
  "수달", "햄스터", "토끼", "여우", "늑대",
  "호랑이", "사자", "판다", "너구리", "라쿤",
  "다람쥐", "고슴도치", "펭귄", "오리", "거위",
  "병아리", "참새", "비둘기", "갈매기", "부엉이",
  "올빼미", "독수리", "앵무새", "코알라", "나무늘보",
  "알파카", "라마", "기린", "코끼리", "하마",
  "코뿔소", "돼지", "염소", "양", "당나귀",
  "원숭이", "고릴라", "치타", "표범", "돌고래",
  "상어", "문어", "개구리", "거북이", "악어",
] as const;

/* ========================================
   랭킹용 익명 닉네임 생성

   기존 SHA-256 해시 방식 유지
   실제 사용자 UUID는 외부에 노출하지 않는다.
   동일한 사용자 ID는 동일한 닉네임을 생성한다.
   총 25,000,000가지 조합
======================================== */

export function publicName(userId: string): string {
  const hash = createHash("sha256")
  
    .update(`ntr-ranking:${userId}`)
    .digest();

  const action =
    NICKNAME_ACTIONS[
      hash.readUInt32BE(0) % NICKNAME_ACTIONS.length
    ];

  const animal =
    NICKNAME_ANIMALS[
      hash.readUInt32BE(4) % NICKNAME_ANIMALS.length
    ];

  const tag = String(
    hash.readUInt32BE(8) % 10000
  ).padStart(4, "0");

  return `${action} ${animal} #${tag}`;
}
