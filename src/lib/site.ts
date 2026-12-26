/* ========================================
   최애뺏기! - 사이트 주소와 소개 문구

   검색 엔진과 공유 미리보기에 쓴다. 서버에서만 읽는다.
======================================== */

/* 운영 주소. SITE_URL 을 정하지 않으면 Vercel 이 알려 주는 운영 주소를 쓴다. */
function readSiteUrl(): string {
  const configured = process.env.SITE_URL?.trim();

  if (configured) {
    if (!URL.canParse(configured)) {
      throw new Error(
        `환경변수 SITE_URL 값이 올바르지 않습니다: ${configured} (예: https://example.com)`
      );
    }

    return new URL(configured).origin;
  }

  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;

  return production ? `https://${production}` : "http://localhost:3000";
}

export const SITE_URL = readSiteUrl();

export const SITE_NAME = "최애뺏기!";

export const SITE_DESCRIPTION =
  "확고한 취향을 가진 상대를 대화로 설득해 최애를 바꾸는 AI 게임. " +
  "상대는 GenRank.com 의 실제 AI 추천 순위를 알고 반박합니다.";
