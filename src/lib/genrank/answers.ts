import { serviceLabel } from "@/lib/game/allies";

import type { GenRankSource } from "./types";
import type { GenRankDetail } from "@/lib/server/contracts";

/* ========================================
   최애뺏기! - AI 서비스마다 두 브랜드를 어떻게 꺼냈는지

   횟수, 순서, 발췌는 GenRank.com 이 측정한 그대로다.
======================================== */

export interface AnswerTally {
  trials: number;
  mentions: number;
  meanRank: number | null;

  /* 기준 주의 답변에서 꺼낸 순서. 꺼내지 않았으면 null */
  latestRank: number | null;
}

/* 게임에서 누구 편에 서는지
     ally    내가 권하는 브랜드를 꺼냈다. 지원군으로 부를 수 있다.
     rival   상대의 최애만 꺼냈다.
     silent  둘 다 꺼내지 않았다. */
export type AnswerSide = "ally" | "rival" | "silent";

export interface ServiceAnswer {
  modelId: string;

  /* 부르는 이름과 GenRank 에 적힌 이름 */
  label: string;
  name: string;

  side: AnswerSide;

  current: AnswerTally;
  target: AnswerTally;

  currentQuote: string | null;
  targetQuote: string | null;

  /* 답변이 인용한 글 */
  sourceCount: number;
  sources: GenRankSource[];
}

const NOTHING: AnswerTally = {
  trials: 0,
  mentions: 0,
  meanRank: null,
  latestRank: null,
};

const SIDE_ORDER: AnswerSide[] = ["ally", "rival", "silent"];

export function serviceAnswers(
  detail: Pick<GenRankDetail, "current" | "target" | "evidence">
): ServiceAnswer[] {
  const { current, target, evidence } = detail;

  return target.answers
    .map((answer): ServiceAnswer => {
      const { modelId, name } = answer;
      const own =
        current.answers.find((item) => item.modelId === modelId) ?? NOTHING;
      const text = evidence.find((item) => item.modelId === modelId);

      return {
        modelId,
        label: serviceLabel(answer),
        name,
        side:
          answer.mentions > 0 ? "ally" : own.mentions > 0 ? "rival" : "silent",
        current: own,
        target: answer,
        currentQuote: text?.currentQuote ?? null,
        targetQuote: text?.targetQuote ?? null,
        sourceCount: text?.sourceCount ?? 0,
        sources: text?.sources ?? [],
      };
    })
    .sort(
      (a, b) =>
        SIDE_ORDER.indexOf(a.side) - SIDE_ORDER.indexOf(b.side) ||
        b.target.mentions - a.target.mentions
    );
}
