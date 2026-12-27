import type {
  GenRankStageSnapshot,
  GenRankSurfaceAnswer,
} from "@/lib/genrank/types";

/* ========================================
   최애뺏기! - GenRank 데이터로 정하는 게임 규칙

   이번 주 GenRank.com 데이터가 한 판의 조건 세 가지를 정한다.

   1. AI 지원군
      측정 질문에 답하면서 플레이어가 권하는 브랜드를 꺼낸 AI 서비스다.
      한 판에 두 곳까지, 발언에 그 답변을 붙여 내밀 수 있다.
      얼마나 자주 꺼냈는지와 상대 브랜드보다 먼저 꺼냈는지에 따라 점수가 다르다.

   2. 마지막 10점
      지원군을 한 번도 부르지 않으면 설득도가 90 에서 멈춘다.
      말만으로는 끝낼 수 없고, 이번 주에 실제로 있었던 답변을 내밀어야 한다.

   3. 시작 점수
      권하는 브랜드가 순위에서 앞서거나 이번 주에 분위기가 기울었으면 조금 앞에서 시작한다.

   순위, 횟수, 답변은 GenRank 가 발표한 그대로 쓴다.
   여기서 계산하는 점수는 게임의 규칙이며 GenRank.com 의 평가가 아니다.
======================================== */

/* 한 판에 부를 수 있는 지원군의 수 */
export const MAX_ALLIES = 2;

/* 지원군 없이 올릴 수 있는 설득도의 상한 */
export const PROOF_LIMIT = 90;

/* 물을 때마다 꺼냈을 때의 점수와, 상대 브랜드보다 먼저 꺼냈을 때 더하는 점수 */
const FULL_MENTION_POINTS = 8;
const AHEAD_POINTS = 2;

const LEADING_POINTS = 5;
const MOMENTUM_POINTS = 3;

export interface Ally {
  /* GenRank 의 AI 서비스 식별자 */
  modelId: string;

  /* 화면과 대사에서 부르는 짧은 이름 */
  label: string;

  /* GenRank 에 적힌 이름 */
  name: string;

  /* 집계 기간에 물은 횟수, 그중 권하는 브랜드를 꺼낸 횟수, 꺼낸 순서의 평균 */
  trials: number;
  mentions: number;
  meanRank: number | null;

  /* 상대가 쓰는 브랜드보다 먼저 꺼냈는지 (상대 브랜드를 아예 꺼내지 않은 경우 포함) */
  ahead: boolean;

  /* 기준 주에 물었을 때도 꺼냈는지. 앞선 주에만 꺼냈으면 옮길 글이 없다. */
  inLatest: boolean;

  /* 기준 주의 답변에서 권하는 브랜드가 나온 부분. 발췌할 수 없으면 null */
  quote: string | null;

  /* 이 답변을 내밀었을 때 오르는 설득도 */
  points: number;
}

export type StartBonusReason = "leading" | "currentFell" | "targetRose";

export interface StartBonus {
  points: number;
  reasons: Array<{ type: StartBonusReason; points: number }>;
}

/* ========================================
   AI 서비스 이름

   GenRank 는 모델 이름을 그대로 쓴다. (GPT-6 Luna, Naver AI Briefing)
   대사와 버튼에서는 사람들이 부르는 이름으로 줄인다.
======================================== */

const SERVICE_LABELS: Array<[pattern: RegExp, label: string]> = [
  [/naver.*(overview|brief)/i, "네이버 AI 브리핑"],
  [/naver.*tab/i, "네이버 AI 탭"],
  [/google.*overview/i, "구글 AI 개요"],
  [/gemini/i, "제미나이"],
  [/claude/i, "클로드"],
  [/gpt/i, "GPT"],
  [/perplexity|sonar/i, "퍼플렉시티"],
  [/grok/i, "그록"],
];

export function serviceLabel(service: { modelId: string; name: string }) {
  return (
    SERVICE_LABELS.find(([pattern]) => pattern.test(service.modelId))?.[1] ??
    SERVICE_LABELS.find(([pattern]) => pattern.test(service.name))?.[1] ??
    service.name
  );
}

/* ========================================
   지원군 찾기
======================================== */

function comesFirst(
  target: GenRankSurfaceAnswer,
  current: GenRankSurfaceAnswer | undefined
): boolean {
  if (!current || current.mentions === 0) return true;
  if (target.meanRank === null || current.meanRank === null) return false;

  return target.meanRank < current.meanRank;
}

/* 점수가 큰 순서. 점수가 같으면 GenRank 가 나열한 순서를 지킨다. */
export function findAllies(snapshot: GenRankStageSnapshot): Ally[] {
  return snapshot.target.answers
    .filter((answer) => answer.trials > 0 && answer.mentions > 0)
    .map((answer) => {
      const ahead = comesFirst(
        answer,
        snapshot.current.answers.find((item) => item.modelId === answer.modelId)
      );

      const rate = Math.min(1, answer.mentions / answer.trials);

      return {
        modelId: answer.modelId,
        label: serviceLabel(answer),
        name: answer.name,
        trials: answer.trials,
        mentions: answer.mentions,
        meanRank: answer.meanRank,
        ahead,
        inLatest: answer.latestRank !== null,
        quote:
          snapshot.evidence?.find((item) => item.modelId === answer.modelId)
            ?.targetQuote ?? null,
        points:
          Math.max(1, Math.round(FULL_MENTION_POINTS * rate)) +
          (ahead ? AHEAD_POINTS : 0),
      };
    })
    .sort((a, b) => b.points - a.points);
}

/* 권하는 브랜드를 한 번도 꺼내지 않은 AI 서비스 */
export function findSilentServices(snapshot: GenRankStageSnapshot) {
  return snapshot.target.answers
    .filter((answer) => answer.mentions === 0)
    .map((answer) => ({
      modelId: answer.modelId,
      label: serviceLabel(answer),
      name: answer.name,
    }));
}

/* ========================================
   시작 점수
======================================== */

export function startBonusOf(snapshot: GenRankStageSnapshot): StartBonus {
  const { current, target } = snapshot;
  const reasons: StartBonus["reasons"] = [];

  if (
    target.rank !== null &&
    (current.rank === null || target.rank < current.rank)
  ) {
    reasons.push({ type: "leading", points: LEADING_POINTS });
  }

  if (
    current.rank !== null &&
    current.previousRank !== null &&
    current.rank > current.previousRank
  ) {
    reasons.push({ type: "currentFell", points: MOMENTUM_POINTS });
  }

  if (
    target.rank !== null &&
    target.previousRank !== null &&
    target.rank < target.previousRank
  ) {
    reasons.push({ type: "targetRose", points: MOMENTUM_POINTS });
  }

  return {
    points: reasons.reduce((sum, item) => sum + item.points, 0),
    reasons,
  };
}
