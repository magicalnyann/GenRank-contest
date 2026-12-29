import "server-only";

import { normalStages } from "@/data/stages";
import { clearBasePoints, clearScore } from "@/lib/game/score";
import { buildMatchup } from "@/lib/genrank/matchup";
import { getGenRankService } from "@/lib/genrank/service";
import { toStageGenRankResponse } from "@/lib/genrank/view";
import { PLAYER_ENDINGS } from "@/data/taboos/player";
import type { ExtraEnding } from "./contracts";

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
import { bestLineOf, breakdownOf, toGameClues } from "./turnView";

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

import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 사용자 기록 조회

   도감, 스테이지 진행, 랭킹, 통계,
   끝난 판의 결과, 스테이지의 GenRank 데이터.

   콘텐츠(제목·설명)는 src/data 에서,
   기록은 저장소에서 가져와 합친다.

   아직 발견하지 못한 항목의 제목과 설명은
   응답에 싣지 않는다.
======================================== */

export const RANKING_DEFAULT_LIMIT = 20;
export const RANKING_MAX_LIMIT = 100;

export interface PlayerServiceDeps {
  repo: GameRepository;
  quizEnabled: () => boolean;

  /* 스테이지의 가장 최근 GenRank 데이터.
     받아 둔 것이 없으면 null */

  genRank: (
    stageId: StageId
  ) => Promise<GenRankStageSnapshot | null>;
}

export interface PlayerService {
  tabooCollection(
    userId: string | null
  ): Promise<TabooCollectionResponse>;

  endingCollection(
    userId: string | null
  ): Promise<EndingCollectionResponse>;

  progress(
    userId: string | null
  ): Promise<ProgressResponse>;

  /* stageId 를 주지 않으면 전체 랭킹 */

  ranking(input: {
    stageId?: number;
    limit?: number;
    userId: string | null;
  }): Promise<RankingResponse>;

  stats(): Promise<StatsResponse>;

  gameResult(
    sessionId: string
  ): Promise<GameResultResponse>;

  /* sessionId 를 주면 그 판을 시작할 때 고정한 데이터를,
     주지 않으면 가장 최근 데이터를 돌려준다. */

  stageGenRank(input: {
    stageId: number;
    sessionId?: string;
  }): Promise<StageGenRankResponse>;
}

/* ========================================
   기본 진행 기록
======================================== */

const EMPTY_PROGRESS: PlayerProgress = {
  taboos: [],
  endings: [],
  stages: [],
};

/* 스테이지마다 클리어하면 받는 기본 점수 */

const BASE_POINTS = Object.fromEntries(
  ALL_STAGE_IDS.map((stageId) => [
    stageId,
    clearBasePoints(
      getStageBundle(stageId)!.stage.difficulty
    ),
  ])
) as Record<StageId, number>;

/* ========================================
   플레이어 서비스
======================================== */

export function createPlayerService(
  deps: PlayerServiceDeps
): PlayerService {
  const { repo } = deps;

  /* ========================================
     플레이어 진행 기록 불러오기
  ======================================== */

  function loadProgress(
    userId: string | null
  ): Promise<PlayerProgress> {
    /* 쿠키가 없는 방문자는 기록이 없다.
       DB 를 읽지 않는다. */

    return userId
      ? repo.getProgress(userId)
      : Promise.resolve(EMPTY_PROGRESS);
  }

  /* ========================================
     금기 도감
  ======================================== */

  async function tabooCollection(
    userId: string | null
  ): Promise<TabooCollectionResponse> {
    return tabooCollectionOf(
      (await loadProgress(userId)).taboos,
      deps.quizEnabled()
    );
  }

  /* ========================================
     엔딩 도감
  ======================================== */

  async function endingCollection(
    userId: string | null
  ): Promise<EndingCollectionResponse> {
    return endingCollectionOf(
      (await loadProgress(userId)).endings
    );
  }

  /* ========================================
     플레이어 전체 진행도
  ======================================== */

  async function progress(
    userId: string | null
  ): Promise<ProgressResponse> {
    const data = await loadProgress(userId);

    const foundTaboos = indexById(data.taboos);
    const foundEndings = indexById(data.endings);

    const taboos = visibleTaboos(
      foundTaboos,
      deps.quizEnabled()
    );

    const records = new Map(
      data.stages.map((stage) => [
        stage.stageId,
        stage,
      ])
    );

    /* 스테이지별 진행 기록 */

    const stages = ALL_STAGE_IDS.map((stageId) => {
      const record = records.get(stageId);

      const stageTaboos = taboos.filter(
        (taboo) => taboo.stageId === stageId
      );

      const stageEndings = ALL_ENDINGS.filter(
        (ending) => ending.stageId === stageId
      );

      return {
        stageId,

        plays: record?.plays ?? 0,

        cleared: (record?.successes ?? 0) > 0,

        bestTurns: record?.bestTurns ?? null,

        discoveredTaboos: stageTaboos.filter(
          (taboo) => foundTaboos.has(taboo.id)
        ).length,

        totalTaboos: stageTaboos.length,

        unlockedEndings: stageEndings.filter(
          (ending) => foundEndings.has(ending.id)
        ).length,

        totalEndings: stageEndings.length,
      };
    });

    /* 클리어한 스테이지 목록 */

    const clearedStageIds = stages
      .filter((stage) => stage.cleared)
      .map((stage) => stage.stageId);

    /* 일반 스테이지 목록 */

    const normalIds = new Set<StageId>(
      normalStages.map((stage) => stage.id)
    );

    /* 일반 스테이지 클리어 개수 */

    const normalClearedCount = clearedStageIds.filter(
      (stageId) => normalIds.has(stageId)
    ).length;

    return {
      stages,

      clearedStageIds,

      normalClearedCount,

      /* 히든 스테이지 해금 조건 유지 */

      hiddenUnlocked:
        normalIds.size > 0 &&
        normalClearedCount >= normalIds.size,

      /* 금기 수집 기록 */

      taboos: {
        discovered: taboos.filter(
          (taboo) => foundTaboos.has(taboo.id)
        ).length,

        total: taboos.length,
      },

      /* ========================================
         전체 엔딩 수집 기록

         캐릭터 엔딩 + 주인공 엔딩 6종
      ======================================== */

      endings: {
        unlocked:
          ALL_ENDINGS.filter((ending) =>
            foundEndings.has(ending.id)
          ).length +
          PLAYER_ENDINGS.filter((ending) =>
            foundEndings.has(ending.id)
          ).length,

        total:
          ALL_ENDINGS.length +
          PLAYER_ENDINGS.length,
      },
    };
  }

  /* ========================================
     랭킹
  ======================================== */

  async function ranking(input: {
    stageId?: number;
    limit?: number;
    userId: string | null;
  }): Promise<RankingResponse> {
    const { userId } = input;

    const stageId = input.stageId ?? null;

    if (
      stageId !== null &&
      !isStageId(stageId)
    ) {
      throw new GameError("INVALID_STAGE");
    }

    const limit = Math.min(
      RANKING_MAX_LIMIT,
      Math.max(
        1,
        input.limit ?? RANKING_DEFAULT_LIMIT
      )
    );

    const page = await repo.getRanking({
      basePoints: BASE_POINTS,
      stageId,
      limit,
      userId,
    });

    const toEntry = (
      row: RankingRow
    ): RankingEntry => ({
      rank: row.rank,

      name: publicName(row.userId),

      title:
        getStageBundle(row.topStageId)
          ?.character.strategy.endings.success
          .achievementTitle ?? null,

      score: row.score,

      clearedCount: row.clearedCount,

      turnsUsed: row.turnsUsed,

      durationMs: row.durationMs,

      achievedAt: row.achievedAt,

      isMe:
        userId !== null &&
        row.userId === userId,
    });

    return {
      stageId,

      entries: page.entries.map(toEntry),

      me: page.me
        ? toEntry(page.me)
        : null,

      totalPlayers: page.totalPlayers,
    };
  }

  /* ========================================
     전체 플레이 통계
  ======================================== */

  async function stats(): Promise<StatsResponse> {
    const rows = new Map(
      (await repo.getStats()).map((row) => [
        row.stageId,
        row,
      ])
    );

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

        clearRate:
          plays > 0
            ? Math.round(
                (successes / plays) * 1000
              ) / 1000
            : null,

        averageSuccessTurns:
          row?.averageSuccessTurns ?? null,
      };
    });

    return {
      stages,

      totalPlays: stages.reduce(
        (sum, stage) => sum + stage.plays,
        0
      ),

      totalSuccesses: stages.reduce(
        (sum, stage) => sum + stage.successes,
        0
      ),
    };
  }

  /* ========================================
     게임 결과 조회
  ======================================== */

  async function gameResult(
    sessionId: string
  ): Promise<GameResultResponse> {
    const session = await repo.getSession(sessionId);

    /* 존재하지 않거나 포기한 세션 */

    if (!session || session.abandoned) {
      throw new GameError("INVALID_SESSION");
    }

    const { state } = session;

    /* 아직 종료되지 않은 게임 */

    if (
      !isFinished(state.gameStatus) ||
      !state.endingType ||
      !state.endingId
    ) {
      throw new GameError("INVALID_INPUT", {
        message: "아직 끝나지 않은 판입니다.",
      });
    }

    const bundle = getStageBundle(session.stageId);

    if (!bundle) {
      throw new GameError("INVALID_STAGE");
    }

    /* ========================================
       기존 플레이어 수집 기록 불러오기

       기존 기록 수정 및 초기화 없음
    ======================================== */

    const data = await repo.getProgress(
      session.userId
    );

    const foundTaboos = indexById(data.taboos);
    const foundEndings = indexById(data.endings);

    /* ========================================
       캐릭터 엔딩 4종

       성공 / 실패 / 특수 / 히든

       기존 캐릭터 엔딩 판정 유지
    ======================================== */

    const stageEndings =
      bundle.character.strategy.endings;

    const hiddenEnding =
      stageEndings.hidden;

    const isHiddenEnding =
      state.endingType === "success" &&
      state.endingId === hiddenEnding.id;

    const ending = isHiddenEnding
      ? hiddenEnding
      : stageEndings[state.endingType];

    /* ========================================
       주인공 엔딩 6종

       이번 세션에서 최초 해금한 엔딩만 반환한다.

       - 엔딩별 개별 최초 해금 판정
       - 여러 엔딩 동시 해금 지원
       - 기존 해금 조건 유지
       - 기존 수집 기록 유지
       - 엔딩별 전용 이미지 및 BGM 유지

       실제 감상 여부는 ResultScreen.tsx에서 관리한다.
    ======================================== */

        const extraEndings: ExtraEnding[] = [];

    for (const item of PLAYER_ENDINGS) {
      const record = foundEndings.get(item.id);

      /* 미수집 엔딩 제외 */
      if (!record) {
        continue;
      }

      /* 이번 판에서 최초 해금한 엔딩만 표시 */
      if (record.firstSessionId !== session.id) {
        continue;
      }

      /* 이번 세션에서 최초 해금한 엔딩 추가 */

      extraEndings.push({
        id: item.id,

        collectionNumber: item.collectionNumber,

        category: "player",

        type: item.type,

        title: item.title,

        description: item.description,

        achievementTitle: item.achievementTitle,

        imagePath: item.imagePath,

        bgmPath: `/audio/bgm/${item.bgm}`,
      });
    }

    /* ========================================
       이번 판에서 발견한 금기
    ======================================== */

    const taboos = state.history.flatMap((item) => {
      const taboo = bundle.character.taboos.find(
        (candidate) => candidate.id === item.tabooId
      );

      if (!taboo) {
        return [];
      }

      return [
        {
          id: taboo.id,

          collectionNumber: taboo.collectionNumber,

          title: taboo.title,

          level: taboo.level,

          description: taboo.collectionDescription,

          isNew:
            foundTaboos.get(taboo.id)
              ?.firstSessionId === session.id,
        },
      ];
    });

    /* ========================================
       퀴즈 및 게임 종료 정보
    ======================================== */

    const quiz = session.quiz?.result;

    const finishedAt =
      session.finishedAt ??
      session.lastActivityAt;

    const { maxTurns } =
      bundle.character.strategy;

    /* ========================================
       최종 게임 결과 반환
    ======================================== */

    return {
      /* 이번 판에서 최초 해금한 주인공 엔딩 전체 */

      extraEndings,

      /* 기본 세션 정보 */

      sessionId: session.id,

      stageId: session.stageId,

      gameStatus: state.gameStatus,

      /* 캐릭터 엔딩 */

      endingType: ending.type,

      ending: {
        id: ending.id,

        collectionNumber: ending.collectionNumber,

        title: ending.title,

        description: ending.collectionDescription,

        achievementTitle:
          ending.achievementTitle ?? null,

        imagePath: ending.imagePath,

        bgmPath: ending.bgmPath,

        isNew:
          foundEndings.get(ending.id)
            ?.firstSessionId === session.id,
      },

      /* NPC 대사 및 감정 */

      npcMessage: session.npc.message,

      emotion: session.npc.emotion,

      /* 엔딩 내레이션 */

      narration: session.endingNarration ?? [],

      /* 턴 및 설득력 */

      turnsUsed: state.currentTurn,

      maxTurns,

      finalPersuasion: state.persuasion,

      /* 기존 점수 계산 유지 */

      score:
        state.endingType === "success"
          ? clearScore({
              difficulty: bundle.stage.difficulty,

              turnsUsed: state.currentTurn,

              maxTurns,
            })
          : null,

      /* 금기 발견 기록 */

      taboos,

      /* 게임 단서 */

      clues: toGameClues(state, bundle),

      /* 퀴즈 결과 */

      quiz: quiz
        ? {
            category: quiz.category,

            totalCount: quiz.totalCount,

            correctCount: quiz.correctCount,
          }
        : null,

      /* 결과 분석 */

      breakdown: breakdownOf(state),

      /* 최고의 대사 */

      bestLine: bestLineOf(state),

      /* 판정 결과 */

      verdict: state.verdict ?? null,

      /* GenRank 대결 정보 */

      matchup: session.genRank
        ? buildMatchup(
            session.genRank,
            bundle.stage
          )
        : null,

      /* 사용한 조력자 */

      usedAllies: state.allies ?? [],

      /* 플레이 시간 */

      durationMs: Math.max(
        0,
        finishedAt - session.createdAt
      ),

      finishedAt,
    };
  }

  /* ========================================
     스테이지 GenRank 데이터
  ======================================== */

  async function stageGenRank(input: {
    stageId: number;
    sessionId?: string;
  }): Promise<StageGenRankResponse> {
    const bundle = getStageBundle(input.stageId);

    if (!bundle) {
      throw new GameError("INVALID_STAGE");
    }

    let snapshot: GenRankStageSnapshot | null;

    /* 세션 정보가 없는 경우 최신 데이터 사용 */

    if (input.sessionId === undefined) {
      snapshot = await deps.genRank(
        bundle.stageId
      );
    } else {
      /* 해당 세션 시작 시 고정한 데이터 사용 */

      const session = await repo.getSession(
        input.sessionId
      );

      if (
        !session ||
        session.abandoned ||
        session.stageId !== bundle.stageId
      ) {
        throw new GameError("INVALID_SESSION");
      }

      snapshot = session.genRank;
    }

    return toStageGenRankResponse(
      bundle.stageId,
      bundle.stage,
      snapshot
    );
  }

  /* ========================================
     서비스 반환
  ======================================== */

  return {
    tabooCollection,

    endingCollection,

    progress,

    ranking,

    stats,

    gameResult,

    stageGenRank,
  };
}

/* ========================================
   기본 플레이어 서비스
======================================== */

let defaultService: PlayerService | null = null;

export function getPlayerService(): PlayerService {
  defaultService ??= createPlayerService({
    repo: getGameRepository(),

    quizEnabled: isQuizEnabled,

    genRank: (stageId) =>
      getGenRankService().getStageSnapshot(stageId),
  });

  return defaultService;
}