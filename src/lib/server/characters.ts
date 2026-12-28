import "server-only";

import { stage01Character } from "@/data/taboos/stage01";
import { stage02Character } from "@/data/taboos/stage02";
import { stage03Character } from "@/data/taboos/stage03";
import { stage04Character } from "@/data/taboos/stage04";
import { stage05Character } from "@/data/taboos/stage05";
import { stage06Character } from "@/data/taboos/stage06";
import { stage07Character } from "@/data/taboos/stage07";
import { getQuizTriggersByStage } from "@/data/taboos/quizTriggers";
import { STAGE_NEEDS } from "@/data/needs";
import { getStageById } from "@/data/stages";

import type { Stage, StageId } from "@/types/game";
import type { StageNeed } from "@/types/need";
import type { QuizTrigger } from "@/types/quiz";
import type { StageCharacterData, StageEnding, Taboo } from "@/types/taboo";

/* ========================================
   최애뺏기! - 스테이지별 캐릭터 데이터 조회

   역린 페널티, 엔딩 조건, 공략법이 들어 있으므로
   서버에서만 사용한다.
======================================== */

const CHARACTERS: Record<StageId, StageCharacterData> = {
  1: stage01Character,
  2: stage02Character,
  3: stage03Character,
  4: stage04Character,
  5: stage05Character,
  6: stage06Character,
  7: stage07Character,
};

export interface StageBundle {
  stageId: StageId;
  stage: Stage;
  character: StageCharacterData;
  quizTriggers: QuizTrigger[];

  /* 이 스테이지에 준비된 속사정 전체 */
  needs: StageNeed[];
}

export function isStageId(value: unknown): value is StageId {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 7
  );
}

export function getStageBundle(stageId: number): StageBundle | null {
  if (!isStageId(stageId)) return null;

  const stage = getStageById(stageId);
  const character = CHARACTERS[stageId];

  if (!stage || !character) return null;

  return {
    stageId,
    stage,
    character,
    quizTriggers: getQuizTriggersByStage(stageId),
    needs: STAGE_NEEDS[stageId],
  };
}

/* 한 판에서 캐릭터가 품는 속사정의 수 */
export const NEEDS_PER_GAME = 2;

/* 준비된 속사정 가운데 이번 판에 쓸 것을 무작위로 고른다. */
export function pickNeedIds(
  needs: StageNeed[],
  random: () => number
): string[] {
  const rest = needs.map((need) => need.id);
  const picked: string[] = [];

  while (picked.length < NEEDS_PER_GAME && rest.length > 0) {
    const index = Math.min(rest.length - 1, Math.floor(random() * rest.length));

    picked.push(...rest.splice(index, 1));
  }

  return picked;
}

export const ALL_STAGE_IDS: StageId[] = [1, 2, 3, 4, 5, 6, 7];

/* ========================================
   도감용 전체 목록 (도감 번호 순)
======================================== */

const byCollectionNumber = (
  a: { collectionNumber: number },
  b: { collectionNumber: number }
) => a.collectionNumber - b.collectionNumber;

export const ALL_TABOOS: Taboo[] = ALL_STAGE_IDS.flatMap(
  (stageId) => CHARACTERS[stageId].taboos
).sort(byCollectionNumber);

export const ALL_ENDINGS: StageEnding[] = ALL_STAGE_IDS.flatMap((stageId) => {
  const { success, failure, special, hidden } =
    CHARACTERS[stageId].strategy.endings;

  return [success, failure, special, hidden];
}).sort(byCollectionNumber);

/* 퀴즈를 거쳐야만 볼 수 있는 역린인지 */
export function isQuizTaboo(taboo: Taboo): boolean {
  return taboo.eventType === "quiz";
}
