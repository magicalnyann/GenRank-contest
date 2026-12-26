import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - GenRank 스냅샷

   GenRank.com API 에서 읽어 온 값을 스테이지 단위로 정리한 형태다.
   숫자는 GenRank 가 발표한 그대로 담고, 여기서 다시 계산하지 않는다.

   타입만 들어 있어 화면 코드에서도 import type 으로 쓸 수 있다.
======================================== */

/* AI 서비스 하나가 측정 질문에 답한 결과 */
export interface GenRankSurfaceAnswer {
  /* GenRank 의 AI 서비스 식별자. 예: openai/gpt-6-luna */
  modelId: string;

  /* AI 서비스 이름. 예: GPT-6 Luna */
  name: string;

  /* 집계 기간에 이 서비스에 질문한 횟수 */
  trials: number;

  /* 그중 이 브랜드가 답변에 나온 횟수 */
  mentions: number;

  /* 답변에 나왔을 때 몇 번째로 언급됐는지의 평균. 나온 적이 없으면 null */
  meanRank: number | null;

  /* 기준 주의 답변에서 몇 번째로 언급됐는지. 나오지 않았으면 null */
  latestRank: number | null;
}

/* AI 서비스가 답변에서 인용한 웹 문서 */
export interface GenRankSource {
  title: string;
  domain: string;
  url: string;
}

/* AI 서비스 하나가 기준 주에 측정 질문에 답한 내용과 그 출처 */
export interface GenRankSurfaceEvidence {
  modelId: string;
  name: string;

  /* 답변에서 그 브랜드가 나온 부분의 발췌. 나오지 않았으면 null */
  currentQuote: string | null;
  targetQuote: string | null;

  /* 답변이 인용한 출처의 수와, 그중 앞에서부터 몇 개 */
  sourceCount: number;
  sources: GenRankSource[];
}

export interface GenRankBrandSnapshot {
  entityId: string;

  slug: string;

  /* GenRank 에 등록된 이름. 게임에서 부르는 이름과 다를 수 있다. */
  name: string;

  /* 카테고리 순위. 순위에 없으면 null */
  rank: number | null;

  /* GenRank 점수. 같은 카테고리, 같은 주 안에서만 비교할 수 있다. */
  score: number | null;

  /* 직전 주의 카테고리 순위. 새로 올랐거나 비교할 수 없으면 null */
  previousRank: number | null;

  /* 측정 질문에 대한 AI 서비스별 결과. 질문 데이터가 없으면 빈 배열 */
  answers: GenRankSurfaceAnswer[];
}

export interface GenRankStageSnapshot {
  stageId: StageId;

  /* 측정 기준 주. 그 주를 시작하는 일요일(한국 시간), YYYY-MM-DD */
  weekStart: string;

  methodologyVersion: string;

  /* GenRank 에서 읽어 온 시각 (ISO 8601) */
  fetchedAt: string;

  category: {
    key: string;
    name: string;

    /* 이 카테고리 순위에 오른 브랜드 수 */
    total: number;
  };

  /* AI 서비스별 답변을 집계한 질문. 기준 주에 측정되지 않았으면 null */
  question: {
    slug: string;
    text: string;

    /* 집계 기간의 첫 주와 마지막 주 */
    fromWeek: string;
    toWeek: string;
  } | null;

  /* 캐릭터가 지금 쓰는 브랜드 */
  current: GenRankBrandSnapshot;

  /* 플레이어가 권하는 브랜드 */
  target: GenRankBrandSnapshot;

  /* AI 서비스별 답변 발췌와 출처. 이 항목이 생기기 전에 저장한 스냅샷에는 없다. */
  evidence?: GenRankSurfaceEvidence[];
}
