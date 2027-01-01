import "server-only";

import { cache } from "react";

import { normalStages } from "@/data/stages";
import { openingLineOf } from "@/lib/game/opening";
import { getStageBundle, NEEDS_PER_GAME } from "@/lib/server/characters";

import { weekFindings } from "./findings";
import { buildMatchup } from "./matchup";
import { getGenRankService } from "./service";
import { toStageGenRankResponse } from "./view";

import type { WeekFindings, WeekFindingsInput } from "./findings";
import type { Matchup } from "./matchup";
import type { GenRankStageSnapshot } from "./types";
import type { OpeningLine } from "@/lib/game/opening";
import type { GenRankDetail } from "@/lib/server/contracts";
import type { Stage, StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 미리 만드는 화면이 쓰는 이번 주 대결

   홈, 스테이지 선택, 플레이, 소개 화면은 서버에서 미리 만들어 둔다.
   보관해 둔 GenRank 데이터만 읽으므로 몇 명이 열어도 GenRank 를 부르지 않는다.
   데이터를 읽지 못해도 화면은 열린다. (예: DB 설정 없이 빌드할 때)

   화면은 10분마다 새로 만들고, 새 주간을 받아 오면
   /api/internal/genrank/sync 가 바로 다시 만들게 한다.
======================================== */

export interface Duel {
  stage: Stage;

  /* 받아 둔 데이터가 없으면 null */
  matchup: Matchup | null;

  /* 게임을 시작하면 상대가 하는 첫마디와 시작 설득도 */
  opening: OpeningLine;
  persuasion: number;

  /* 한 판에 숨어 있는 속사정의 수 */
  clueCount: number;
}

const loadSnapshot = cache(
  async (stageId: StageId): Promise<GenRankStageSnapshot | null> => {
    try {
      return await getGenRankService().getStoredSnapshot(stageId);
    } catch (error) {
      console.warn(
        `[weekly] STAGE ${stageId} 의 GenRank 데이터 없이 만듭니다. ${error instanceof Error ? error.message : String(error)}`
      );

      return null;
    }
  }
);

export const loadDuel = cache(async (stageId: StageId): Promise<Duel> => {
  const { stage, character } = getStageBundle(stageId)!;
  const snapshot = await loadSnapshot(stageId);

  const matchup = snapshot ? buildMatchup(snapshot, stage) : null;

  return {
    stage,
    matchup,
    opening: openingLineOf(stageId, snapshot),
    persuasion: Math.min(
      100,
      character.strategy.initialPersuasion + (matchup?.startBonus.points ?? 0)
    ),
    clueCount: NEEDS_PER_GAME,
  };
});

/* AI 서비스마다의 답변과 인용한 글까지. 받아 둔 데이터가 없으면 null */
export const loadDetail = cache(
  async (stageId: StageId): Promise<GenRankDetail | null> =>
    toStageGenRankResponse(
      stageId,
      getStageBundle(stageId)!.stage,
      await loadSnapshot(stageId)
    ).detail
);

/* 공개된 스테이지 전부. 히든 스테이지는 넣지 않는다. */
export const loadWeek = cache(
  (): Promise<Duel[]> =>
    Promise.all(normalStages.map((stage) => loadDuel(stage.id)))
);

/* 여섯 대결의 AI 답을 한데 모아 센 것. 견줄 데이터가 없으면 null */
export const loadFindings = cache(async (): Promise<WeekFindings | null> => {
  const rows = await Promise.all(
    normalStages.map(async (stage): Promise<WeekFindingsInput | null> => {
      const snapshot = await loadSnapshot(stage.id);

      return snapshot
        ? { stageId: stage.id, snapshot, matchup: buildMatchup(snapshot, stage) }
        : null;
    })
  );

  return weekFindings(
    rows.filter((row): row is WeekFindingsInput => row !== null)
  );
});
