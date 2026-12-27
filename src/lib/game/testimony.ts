import { orderText } from "@/lib/genrank/format";
import { countOf, withJosa } from "@/lib/korean";

import type { Ally } from "./allies";

/* ========================================
   최애뺏기! - AI 지원군의 답변을 글로 적기

   횟수와 순서는 GenRank.com 이 발표한 값 그대로다.
======================================== */

type Answer = Pick<Ally, "label" | "trials" | "mentions" | "meanRank">;

/* "네 번 물어 두 번 꺼냄 · 평균 3.5번째" */
export function answerSummary(
  answer: Pick<Answer, "trials" | "mentions" | "meanRank">
): string {
  if (answer.mentions === 0) {
    return `${countOf(answer.trials, "번")} 물어 한 번도 안 꺼냄`;
  }

  const count =
    answer.mentions === answer.trials
      ? `${countOf(answer.trials, "번")} 물어 모두 꺼냄`
      : `${countOf(answer.trials, "번")} 물어 ${countOf(answer.mentions, "번")} 꺼냄`;

  return answer.meanRank === null
    ? count
    : `${count} · 평균 ${orderText(answer.meanRank)}`;
}

/* 횟수는 있는데 옮긴 글이 없을 때 그 까닭 */
export function missingQuoteText(inLatest: boolean): string {
  return inLatest
    ? "이번 주 답변 글을 아직 받지 못했습니다."
    : "가장 최근에 물었을 때는 꺼내지 않아 옮길 글이 없습니다.";
}

/* 지원군만 붙이고 아무 말도 쓰지 않았을 때 대신 하는 말 */
export function testimonyLine(answer: Answer, target: string): string {
  const said =
    answer.mentions === answer.trials
      ? `${countOf(answer.trials, "번")} 모두`
      : `${countOf(answer.mentions, "번")}은`;

  return `${answer.label}에 ${countOf(answer.trials, "번")} 물었더니 ${said} ${withJosa(target, "을/를")} 꺼냈어요. 이 답변 한번 보세요.`;
}
