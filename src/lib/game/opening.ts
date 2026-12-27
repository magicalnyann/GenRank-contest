import { STAGE_OPENINGS } from "@/data/openings";

import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { GameVoice } from "@/store/gameStore";
import type { AIEmotion } from "@/types/ai";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 첫 대사 고르기

   이번 주 순위에 맞는 대사를 골라 숫자를 채운다.
   서버가 게임을 시작할 때와 화면을 미리 그릴 때 같은 결과가 나온다.
======================================== */

export interface OpeningLine {
  message: string;
  emotion: AIEmotion;
  voice: GameVoice;
}

export function openingLineOf(
  stageId: StageId,
  snapshot: Pick<GenRankStageSnapshot, "current" | "target"> | null
): OpeningLine {
  const lines = STAGE_OPENINGS[stageId];
  const current = snapshot?.current.rank ?? null;
  const target = snapshot?.target.rank ?? null;

  if (current === null) {
    return { message: lines.plain, emotion: "normal", voice: "기본" };
  }

  const fill = (line: string) =>
    line
      .replaceAll("{current}", String(current))
      .replaceAll("{target}", String(target));

  if (target === null) {
    return { message: fill(lines.unranked), emotion: "doubt", voice: "의심" };
  }

  return target < current
    ? { message: fill(lines.behind), emotion: "doubt", voice: "의심" }
    : { message: fill(lines.ahead), emotion: "smile", voice: "비웃음" };
}
