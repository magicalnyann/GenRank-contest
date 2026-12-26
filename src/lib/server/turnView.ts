import "server-only";

import type { StageBundle } from "./characters";
import type { GameState as EngineState } from "@/lib/game/gameEngine";
import type { GameClues, TriggeredTaboo } from "@/store/gameStore";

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
