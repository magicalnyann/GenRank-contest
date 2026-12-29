import "server-only";

import type { StageBundle } from "./characters";
import type { GameResultResponse } from "./contracts";
import type { GameState as EngineState } from "@/lib/game/gameEngine";
import type { GameClues, TriggeredTaboo } from "@/store/gameStore";
import type { StageEnding } from "@/types/taboo";

/* ========================================
   최애뺏기! - 판의 진행 내용을 화면에 보여 줄 형태로 바꾸기

   공략법(발동 기준, 해결 방법)은 싣지 않는다.
======================================== */

/* 이번 판의 속사정. 알아내지 못한 것은 개수만 알린다. */
export function toGameClues(
  state: EngineState,
  bundle: StageBundle
): GameClues {
  return {
    total: state.needIds?.length ?? 0,
    found: (state.foundNeedIds ?? []).flatMap((id) => {
      const need = bundle.needs.find((item) => item.id === id);

      return need
        ? [{ id: need.id, title: need.title, description: need.clue }]
        : [];
    }),
  };
}

/* 방금 발동한 역린의 이름과 등급 */
export function toTriggeredTaboo(
  tabooId: string | null,
  bundle: StageBundle
): TriggeredTaboo | null {
  const taboo = tabooId
    ? bundle.character.taboos.find((item) => item.id === tabooId)
    : undefined;

  return taboo
    ? {
        id: taboo.id,
        title: taboo.title,
        level: taboo.level,
        collectionNumber: taboo.collectionNumber,
      }
    : null;
}

/* ========================================
   끝난 판
======================================== */

/* 이 판의 엔딩. 아직 끝나지 않았으면 null
   히든 엔딩은 성공한 판에서 열리므로 endingId 로만 알아볼 수 있다. */
export function endingOf(
  state: EngineState,
  bundle: StageBundle
): StageEnding | null {
  const { endings } = bundle.character.strategy;

  if (!state.endingType) return null;

  return state.endingId === endings.hidden.id
    ? endings.hidden
    : endings[state.endingType];
}

/* 이번 판에서 역린을 밟은 횟수 */
export function tabooCountOf(state: EngineState): number {
  return state.history.reduce((count, item) => count + item.triggerCount, 0);
}

/* ========================================
   끝난 판의 설득 분석
======================================== */

/* 마지막 설득도를 시작 점수, 말, 지원군으로 나눈다. */
export function breakdownOf(
  state: EngineState
): GameResultResponse["breakdown"] {
  const start = state.startBonus ?? 0;

  const allies = state.turns.reduce(
    (sum, turn) => sum + (turn.gain?.ally ?? 0),
    0
  );

  return { start, allies, words: state.persuasion - start - allies };
}

/* 말만으로 설득도를 가장 많이 올린 발언. 같으면 먼저 한 말을 고른다. */
export function bestLineOf(state: EngineState): GameResultResponse["bestLine"] {
  let best: GameResultResponse["bestLine"] = null;

  state.turns.forEach((turn, index) => {
    const points = turn.gain?.words ?? 0;

    if (points > (best?.points ?? 0)) {
      best = { turn: index + 1, message: turn.playerMessage, points };
    }
  });

  return best;
}
