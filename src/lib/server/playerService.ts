import "server-only";

import { normalStages } from "@/data/stages";
import { PLAYER_ENDINGS } from "@/data/taboos/player";
import { clearBasePoints, clearScore } from "@/lib/game/score";
import { buildMatchup } from "@/lib/genrank/matchup";
import { getGenRankService } from "@/lib/genrank/service";
import { toStageGenRankResponse } from "@/lib/genrank/view";

import {
  ALL_ENDINGS,
  ALL_STAGE_IDS,
  getStageBundle,
  isStageId,
} from "./characters";
import {
  endingCollectionOf,
  indexById,
  tabooCollectionOf,
  visibleTaboos,
} from "./collections";
import { isQuizEnabled } from "./config";
import { GameError } from "./errors";
import { publicName } from "./identity";
import { getGameRepository } from "./repository";
import { isFinished } from "./status";
import { bestLineOf, breakdownOf, endingOf, toGameClues } from "./turnView";

import type {
  EndingCollectionResponse,
  GameResultResponse,
  ProgressResponse,
  RankingEntry,
  RankingResponse,
  StageGenRankResponse,
  StatsResponse,
  TabooCollectionResponse,
} from "./contracts";
import type {
  GameRepository,
  PlayerProgress,
  RankingRow,
} from "./repository";
import type { SecretActionRequest } from "./requestSchemas";
import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 사용자 기록 조회

   도감, 스테이지 진행, 랭킹, 통계, 끝난 판의 결과, 스테이지의 GenRank 데이터.
   콘텐츠(제목·설명)는 src/data 에서, 기록은 저장소에서 가져와 합친다.
   아직 발견하지 못한 항목의 제목과 설명은 응답에 싣지 않는다.

   기록을 바꾸는 것은 숨은 엔딩의 조건이 되는 행동을 세는 recordAction 뿐이다.
======================================== */

export const RANKING_DEFAULT_LIMIT = 20;
export const RANKING_MAX_LIMIT = 100;

/* 이 카드를 여러 번 열어 보는 것이 STAGE 05 히든 엔딩의 조건이다. */
const CAT_TABOO_ID = "S05_T07";

/* 배경을 여러 번 누르는 것이 히든 엔딩의 조건인 스테이지 */
const STADIUM_STAGE_ID: StageId = 7;

export interface PlayerServiceDeps {
  repo: GameRepository;
  now: () => number;
  quizEnabled: () => boolean;

  /* 스테이지의 가장 최근 GenRank 데이터. 받아 둔 것이 없으면 null */
  genRank: (stageId: StageId) => Promise<GenRankStageSnapshot | null>;
}

export interface PlayerService {
  tabooCollection(userId: string | null): Promise<TabooCollectionResponse>;

  endingCollection(userId: string | null): Promise<EndingCollectionResponse>;

  progress(userId: string | null): Promise<ProgressResponse>;

  /* stageId 를 주지 않으면 전체 랭킹 */
  ranking(input: {
    stageId?: number;
    limit?: number;
    userId: string | null;
  }): Promise<RankingResponse>;

  stats(): Promise<StatsResponse>;

  gameResult(sessionId: string): Promise<GameResultResponse>;

  /* 숨은 엔딩의 조건이 되는 행동을 센다. (secretEndings.ts) */
  recordAction(
    userId: string | null,
    input: SecretActionRequest
  ): Promise<void>;

  /* sessionId 를 주면 그 판을 시작할 때 고정한 데이터를,
     주지 않으면 가장 최근 데이터를 돌려준다. */
  stageGenRank(input: {
    stageId: number;
    sessionId?: string;
  }): Promise<StageGenRankResponse>;
}

const EMPTY_PROGRESS: PlayerProgress = { taboos: [], endings: [], stages: [] };

/* 스테이지마다 클리어하면 받는 기본 점수 */
const BASE_POINTS = Object.fromEntries(
  ALL_STAGE_IDS.map((stageId) => [
    stageId,
    clearBasePoints(getStageBundle(stageId)!.stage.difficulty),
  ])
) as Record<StageId, number>;

export function createPlayerService(deps: PlayerServiceDeps): PlayerService {
  const { repo } = deps;

  function loadProgress(userId: string | null): Promise<PlayerProgress> {
    /* 쿠키가 없는 방문자는 기록이 없다. DB 를 읽지 않는다. */
    return userId ? repo.getProgress(userId) : Promise.resolve(EMPTY_PROGRESS);
  }

  async function tabooCollection(
    userId: string | null
  ): Promise<TabooCollectionResponse> {
    return tabooCollectionOf(
      (await loadProgress(userId)).taboos,
      deps.quizEnabled()
    );
  }

  async function endingCollection(
    userId: string | null
  ): Promise<EndingCollectionResponse> {
    return endingCollectionOf((await loadProgress(userId)).endings);
  }

  async function progress(userId: string | null): Promise<ProgressResponse> {
    const data = await loadProgress(userId);

    const foundTaboos = indexById(data.taboos);
    const foundEndings = indexById(data.endings);
    const taboos = visibleTaboos(foundTaboos, deps.quizEnabled());
    const records = new Map(data.stages.map((stage) => [stage.stageId, stage]));

    const stages = ALL_STAGE_IDS.map((stageId) => {
      const record = records.get(stageId);
      const stageTaboos = taboos.filter((taboo) => taboo.stageId === stageId);
      const stageEndings = ALL_ENDINGS.filter(
        (ending) => ending.stageId === stageId
      );

      return {
        stageId,
        plays: record?.plays ?? 0,
        cleared: (record?.successes ?? 0) > 0,
        bestTurns: record?.bestTurns ?? null,
        discoveredTaboos: stageTaboos.filter((taboo) =>
          foundTaboos.has(taboo.id)
        ).length,
        totalTaboos: stageTaboos.length,
        unlockedEndings: stageEndings.filter((ending) =>
          foundEndings.has(ending.id)
        ).length,
        totalEndings: stageEndings.length,
      };
    });

    const clearedStageIds = stages
      .filter((stage) => stage.cleared)
      .map((stage) => stage.stageId);

    const normalIds = new Set<StageId>(normalStages.map((stage) => stage.id));

    const normalClearedCount = clearedStageIds.filter((stageId) =>
      normalIds.has(stageId)
    ).length;

    return {
      stages,
      clearedStageIds,
      normalClearedCount,
      hiddenUnlocked: normalIds.size > 0 && normalClearedCount >= normalIds.size,
      taboos: {
        discovered: taboos.filter((taboo) => foundTaboos.has(taboo.id)).length,
        total: taboos.length,
      },

      /* 캐릭터 엔딩과 주인공 엔딩을 함께 센다. */
      endings: {
        unlocked: [...ALL_ENDINGS, ...PLAYER_ENDINGS].filter((ending) =>
          foundEndings.has(ending.id)
        ).length,
        total: ALL_ENDINGS.length + PLAYER_ENDINGS.length,
      },
    };
  }

  async function ranking(input: {
    stageId?: number;
    limit?: number;
    userId: string | null;
  }): Promise<RankingResponse> {
    const { userId } = input;
    const stageId = input.stageId ?? null;

    if (stageId !== null && !isStageId(stageId)) {
      throw new GameError("INVALID_STAGE");
    }

    const limit = Math.min(
      RANKING_MAX_LIMIT,
      Math.max(1, input.limit ?? RANKING_DEFAULT_LIMIT)
    );

    const page = await repo.getRanking({
      basePoints: BASE_POINTS,
      stageId,
      limit,
      userId,
    });

    const toEntry = (row: RankingRow): RankingEntry => ({
      rank: row.rank,
      name: publicName(row.userId),
      title:
        getStageBundle(row.topStageId)?.character.strategy.endings.success
          .achievementTitle ?? null,
      score: row.score,
      clearedCount: row.clearedCount,
      turnsUsed: row.turnsUsed,
      durationMs: row.durationMs,
      achievedAt: row.achievedAt,
      isMe: userId !== null && row.userId === userId,
    });

    return {
      stageId,
      entries: page.entries.map(toEntry),
      me: page.me ? toEntry(page.me) : null,
      totalPlayers: page.totalPlayers,
    };
  }

  async function stats(): Promise<StatsResponse> {
    const rows = new Map((await repo.getStats()).map((row) => [row.stageId, row]));

    const stages = ALL_STAGE_IDS.map((stageId) => {
      const row = rows.get(stageId);
      const plays = row?.plays ?? 0;
      const successes = row?.successes ?? 0;

      return {
        stageId,
        plays,
        successes,
        failures: row?.failures ?? 0,
        specials: row?.specials ?? 0,
        clearRate: plays > 0 ? Math.round((successes / plays) * 1000) / 1000 : null,
        averageSuccessTurns: row?.averageSuccessTurns ?? null,
      };
    });

    return {
      stages,
      totalPlays: stages.reduce((sum, stage) => sum + stage.plays, 0),
      totalSuccesses: stages.reduce((sum, stage) => sum + stage.successes, 0),
    };
  }

  async function gameResult(sessionId: string): Promise<GameResultResponse> {
    const session = await repo.getSession(sessionId);

    if (!session || session.abandoned) throw new GameError("INVALID_SESSION");

    const { state } = session;

    const bundle = getStageBundle(session.stageId);

    if (!bundle) throw new GameError("INVALID_STAGE");

    const ending = endingOf(state, bundle);

    if (!isFinished(state.gameStatus) || !ending) {
      throw new GameError("INVALID_INPUT", {
        message: "아직 끝나지 않은 판입니다.",
      });
    }

    const data = await repo.getProgress(session.userId);
    const foundTaboos = indexById(data.taboos);
    const foundEndings = indexById(data.endings);

    const taboos = state.history.flatMap((item) => {
      const taboo = bundle.character.taboos.find(
        (candidate) => candidate.id === item.tabooId
      );

      if (!taboo) return [];

      return [
        {
          id: taboo.id,
          collectionNumber: taboo.collectionNumber,
          title: taboo.title,
          level: taboo.level,
          description: taboo.collectionDescription,
          isNew: foundTaboos.get(taboo.id)?.firstSessionId === session.id,
        },
      ];
    });

    /* 이 판으로 처음 열린 것만 보여 준다. 나머지는 도감에서 다시 볼 수 있다. */
    const playerEndings = PLAYER_ENDINGS.filter(
      ({ id }) => foundEndings.get(id)?.firstSessionId === session.id
    ).map((item) => ({
      id: item.id,
      collectionNumber: item.collectionNumber,
      type: item.type,
      title: item.title,
      description: item.description,
      achievementTitle: item.achievementTitle,
      imagePath: item.imagePath,
      bgmPath: item.bgmPath,
    }));

    const quiz = session.quiz?.result;
    const finishedAt = session.finishedAt ?? session.lastActivityAt;
    const { maxTurns } = bundle.character.strategy;

    return {
      sessionId: session.id,
      stageId: session.stageId,
      gameStatus: state.gameStatus,
      endingType: ending.type,
      ending: {
        id: ending.id,
        collectionNumber: ending.collectionNumber,
        title: ending.title,
        description: ending.collectionDescription,
        achievementTitle: ending.achievementTitle ?? null,
        imagePath: ending.imagePath,
        bgmPath: ending.bgmPath,
        isNew: foundEndings.get(ending.id)?.firstSessionId === session.id,
      },
      playerEndings,
      npcMessage: session.npc.message,
      emotion: session.npc.emotion,
      narration: session.endingNarration ?? [],
      turnsUsed: state.currentTurn,
      maxTurns,
      finalPersuasion: state.persuasion,
      score:
        state.endingType === "success"
          ? clearScore({
              difficulty: bundle.stage.difficulty,
              turnsUsed: state.currentTurn,
              maxTurns,
            })
          : null,
      taboos,
      clues: toGameClues(state, bundle),
      quiz: quiz
        ? {
            category: quiz.category,
            totalCount: quiz.totalCount,
            correctCount: quiz.correctCount,
          }
        : null,
      breakdown: breakdownOf(state),
      bestLine: bestLineOf(state),
      verdict: state.verdict ?? null,
      matchup: session.genRank
        ? buildMatchup(session.genRank, bundle.stage)
        : null,
      usedAllies: state.allies ?? [],
      durationMs: Math.max(0, finishedAt - session.createdAt),
      finishedAt,
    };
  }

  async function recordAction(
    userId: string | null,
    input: SecretActionRequest
  ): Promise<void> {
    if (!userId) throw new GameError("INVALID_SESSION");

    if (input.action === "catView") {
      const { taboos } = await repo.getProgress(userId);

      if (!indexById(taboos).has(CAT_TABOO_ID)) {
        throw new GameError("INVALID_INPUT", {
          message: "아직 발견하지 못한 역린입니다.",
        });
      }
    } else {
      const session = await repo.getSession(input.sessionId);

      if (
        !session ||
        session.userId !== userId ||
        session.stageId !== STADIUM_STAGE_ID ||
        session.abandoned ||
        session.expiresAt <= deps.now() ||
        session.state.gameStatus !== "playing"
      ) {
        throw new GameError("INVALID_SESSION");
      }
    }

    await repo.countAction(userId, input.action);
  }

  async function stageGenRank(input: {
    stageId: number;
    sessionId?: string;
  }): Promise<StageGenRankResponse> {
    const bundle = getStageBundle(input.stageId);

    if (!bundle) throw new GameError("INVALID_STAGE");

    let snapshot: GenRankStageSnapshot | null;

    if (input.sessionId === undefined) {
      snapshot = await deps.genRank(bundle.stageId);
    } else {
      const session = await repo.getSession(input.sessionId);

      if (
        !session ||
        session.abandoned ||
        session.stageId !== bundle.stageId
      ) {
        throw new GameError("INVALID_SESSION");
      }

      snapshot = session.genRank;
    }

    return toStageGenRankResponse(bundle.stageId, bundle.stage, snapshot);
  }

  return {
    tabooCollection,
    endingCollection,
    progress,
    ranking,
    stats,
    gameResult,
    recordAction,
    stageGenRank,
  };
}

let defaultService: PlayerService | null = null;

export function getPlayerService(): PlayerService {
  defaultService ??= createPlayerService({
    repo: getGameRepository(),
    now: Date.now,
    quizEnabled: isQuizEnabled,
    genRank: (stageId) => getGenRankService().getStageSnapshot(stageId),
  });

  return defaultService;
}
