import { rankLabel, rankMove } from "@/lib/genrank/format";
import { withJosa } from "@/lib/korean";

import type { StartBonusReason } from "./allies";
import type { Matchup, MatchupBrand } from "@/lib/genrank/matchup";

/* ========================================
   최애뺏기! - 이번 주 순위와 한 주 사이에 바뀐 것을 글로 적기
======================================== */

/* 첫 화면 맨 위에서 "그래도 바꾸게 할 수 있을까요?" 앞에 놓는 말.
   상대의 최애가 정말 앞서 있을 때만 순위를 댄다. */
export function hookText(matchup: Matchup | null): string {
  const mine = matchup?.target.rank ?? Infinity;
  const theirs = matchup?.current.rank ?? Infinity;

  return matchup && theirs < mine
    ? `AI는 ${withJosa(matchup.current.label, "이/가")} ${rankLabel(theirs)}라는데`
    : "취향이 이렇게 확고한데";
}

/* "지난주 23위에서 25위로 내려감". 견줄 수 없으면 순위만 적는다.
   지난 주간의 순위를 보여 줄 때도 쓰므로 "이번 주"라고 하지 않는다. */
export function moveText(item: MatchupBrand): string {
  const move = rankMove(item);

  if (move === null) return rankLabel(item.rank);
  if (move === "same") return `지난주와 같은 ${rankLabel(item.rank)}`;

  return `지난주 ${rankLabel(item.previousRank)}에서 ${withJosa(rankLabel(item.rank), "으로/로")} ${move === "up" ? "올라감" : "내려감"}`;
}

const REASONS: Record<StartBonusReason, (matchup: Matchup) => string> = {
  leading: ({ current, target }) =>
    `${withJosa(target.label, "이/가")} ${current.label}보다 앞서 있음`,
  currentFell: ({ current }) =>
    `${withJosa(current.label, "이/가")} 지난주보다 내려감`,
  targetRose: ({ target }) =>
    `${withJosa(target.label, "이/가")} 지난주보다 올라감`,
};

/* 시작 설득력이 0 보다 높은 까닭. 없으면 빈 목록 */
export function startBonusReasons(
  matchup: Matchup
): Array<{ text: string; points: number }> {
  return matchup.startBonus.reasons.map(({ type, points }) => ({
    text: REASONS[type](matchup),
    points,
  }));
}
