import { normalStages } from "@/data/stages";
import { countOf, withJosa } from "@/lib/korean";

import { MAX_ALLIES, PROOF_LIMIT } from "./allies";
import { CHARACTER_NAMES } from "./labels";

import type { Ally } from "./allies";
import type { Matchup } from "@/lib/genrank/matchup";
import type { GameResultResponse } from "@/lib/server/contracts";
import type { Stage, StageId } from "@/types/game";
import type { EndingType } from "@/types/taboo";

/* ========================================
   최애뺏기! - 끝난 판을 글로 적기

   순위와 답변은 GenRank.com 이 측정한 그대로 옮긴다.
======================================== */

/* 견주어 보여 줄 AI 답변의 수 */
const MAX_ANSWERS = 3;

type Outcome = Pick<GameResultResponse, "endingType" | "stageId" | "taboos">;

/* 설득에 성공한 판인지. 히든 엔딩도 성공한 판에서만 열린다. */
export function isWin(endingType: EndingType): boolean {
  return endingType === "success" || endingType === "hidden";
}

/* 즉사 역린을 밟으면 대화가 남아 있어도 그 자리에서 끝난다.
   특수 엔딩이 아니라 실패 엔딩으로 이어지는 것도 있다. */
export function endedByTaboo({
  taboos,
}: Pick<GameResultResponse, "taboos">): boolean {
  return taboos.some((taboo) => taboo.level === "instant");
}

/* "이 과장의 최애가 진라면으로 바뀌었습니다" */
export function outcomeText(
  { endingType, stageId, taboos }: Outcome,
  stage: Pick<Stage, "currentBrand" | "targetBrand">
): string {
  const name = CHARACTER_NAMES[stageId];

  if (endingType === "hidden") return `${name}의 숨겨진 결말을 발견했습니다`;

  if (endingType === "success") {
    return `${name}의 최애가 ${withJosa(stage.targetBrand, "으로/로")} 바뀌었습니다`;
  }

  return endingType === "special" || endedByTaboo({ taboos })
    ? `${name}의 역린을 밟아 대화가 끝났습니다`
    : `${name}의 최애는 그대로 ${stage.currentBrand}입니다`;
}

/* 이번 주 순위와 비교한 결과. "AI 추천 순위 25위 진라면이 1위 신라면을 이겼습니다." */
export function upsetText(
  isSuccess: boolean,
  { current, target }: Pick<Matchup, "current" | "target">
): string {
  const targetLeads =
    target.rank !== null &&
    (current.rank === null || target.rank < current.rank);

  if (targetLeads) {
    return isSuccess
      ? `AI 추천 순위에서 앞선 ${withJosa(target.label, "이/가")} 사람의 마음도 얻었습니다.`
      : `AI 추천 순위는 ${withJosa(target.label, "이/가")} 앞서지만, 이번에는 넘어오지 않았습니다.`;
  }

  const rival =
    current.rank === null
      ? current.label
      : `${current.rank}위 ${current.label}`;

  if (!isSuccess) return `AI 추천 순위 ${rival}의 벽을 넘지 못했습니다.`;

  const mine =
    target.rank === null
      ? `AI 추천 순위에 없던 ${target.label}`
      : `AI 추천 순위 ${target.rank}위 ${target.label}`;

  return `${withJosa(mine, "이/가")} ${withJosa(rival, "을/를")} 이겼습니다.`;
}

/* 내 말과 AI 들의 이유를 견준 자리의 제목 */
export function reasonsTitle({
  endingType,
  bestLine,
  verdict,
}: Pick<GameResultResponse, "endingType" | "bestLine" | "verdict">): string {
  if (!isWin(endingType)) {
    return bestLine
      ? "여기까지는 흔들렸습니다"
      : "이번에는 흔들 말을 찾지 못했습니다";
  }

  if (!verdict || verdict.sameAsAI === null) return "이 말이 통했습니다";

  return verdict.sameService
    ? `${withJosa(verdict.sameService, "과/와")} 같은 이유로 이겼습니다`
    : "AI들이 꺼내지 않은 이유로 이겼습니다";
}

/* 견줄 AI 답변. 같은 이유를 든 것, 이번 판에 내민 것의 차례로 앞에 둔다. */
export function answersToCompare(
  matchup: Pick<Matchup, "allies">,
  usedAllies: GameResultResponse["usedAllies"],
  sameService: string | null = null
): Ally[] {
  const used = new Set(usedAllies.map((item) => item.modelId));

  const weight = (ally: Ally) =>
    (ally.label === sameService ? 2 : 0) + (used.has(ally.modelId) ? 1 : 0);

  return matchup.allies
    .filter((ally) => ally.quote)
    .sort((a, b) => weight(b) - weight(a))
    .slice(0, MAX_ANSWERS);
}

/* 이번 판에 부르지 않은 지원군 */
export function unusedAllies({
  matchup,
  usedAllies,
}: Pick<GameResultResponse, "matchup" | "usedAllies">): Ally[] {
  return (matchup?.allies ?? []).filter(
    (ally) => !usedAllies.some((item) => item.modelId === ally.modelId)
  );
}

/* 이기지 못했을 때, 다음 판에 해 볼 것 */
export function retryTips(
  result: Pick<
    GameResultResponse,
    "matchup" | "usedAllies" | "clues" | "taboos" | "finalPersuasion"
  >
): string[] {
  const { matchup, usedAllies, clues, taboos, finalPersuasion } = result;
  const tips: string[] = [];

  const unused = unusedAllies(result);

  if (usedAllies.length < MAX_ALLIES && unused.length > 0) {
    const [first] = unused;
    const calls = Math.min(MAX_ALLIES, unused.length + usedAllies.length);

    if (usedAllies.length > 0) {
      tips.push(
        `지원군을 한 곳 더 부를 수 있었습니다. ${first!.label}의 답변은 설득력을 ${first!.points} 올립니다.`
      );
    } else if (finalPersuasion >= PROOF_LIMIT && matchup?.proofLimit) {
      tips.push(
        `설득력 ${PROOF_LIMIT}%에서 멈췄습니다. AI의 답변을 하나라도 내밀면 그 위로 올라갑니다.`
      );
    } else {
      tips.push(
        `AI의 답변을 한 번도 내밀지 않았습니다. ${countOf(calls, "곳")}까지 부를 수 있고, ${withJosa(first!.label, "은/는")} 설득력을 ${first!.points} 올립니다.`
      );
    }
  }

  const missed = clues.total - clues.found.length;

  if (missed > 0) {
    tips.push(
      `듣지 못한 속사정이 ${countOf(missed, "가지")} 있습니다. 권하기 전에 요즘 불편한 점부터 물어보세요.`
    );
  }

  if (taboos.length === 0) return tips;

  const avoid = `이번에 밟은 역린 「${taboos.map((taboo) => taboo.title).join("」, 「")}」에 걸리는 말은 피하세요.`;

  /* 역린 때문에 끝난 판에는 그 말부터 한다. */
  return endedByTaboo(result) ? [avoid, ...tips] : [...tips, avoid];
}

/* 아직 이기지 못한 다음 상대. 모두 이겼으면 null */
export function nextOpponent(
  stageId: StageId,
  clearedStageIds: readonly StageId[]
): Stage | null {
  const rest = normalStages.filter(
    (stage) => stage.id !== stageId && !clearedStageIds.includes(stage.id)
  );

  return rest.find((stage) => stage.id > stageId) ?? rest[0] ?? null;
}
