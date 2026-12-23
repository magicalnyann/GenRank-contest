import "server-only";

import { stage01Character } from "@/data/taboos/stage01";
import { stage02Character } from "@/data/taboos/stage02";
import { stage03Character } from "@/data/taboos/stage03";
import { stage04Character } from "@/data/taboos/stage04";
import { stage05Character } from "@/data/taboos/stage05";
import { stage06Character } from "@/data/taboos/stage06";
import { stage07Character } from "@/data/taboos/stage07";
import { getQuizTriggersByStage } from "@/data/taboos/quizTriggers";
import { getStageById } from "@/data/stages";

import type { Stage, StageId } from "@/types/game";
import type { QuizTrigger } from "@/types/quiz";
import type { StageCharacterData } from "@/types/taboo";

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
  };
}

export const ALL_STAGE_IDS: StageId[] = [1, 2, 3, 4, 5, 6, 7];
