import "server-only";

import { turnBonus } from "@/lib/game/score";
import { ALL_ENDINGS } from "@/lib/server/characters";
import { PLAYER_ENDINGS } from "@/data/taboos/player";

import type {
  CollectionRecord,
  GameRepository,
  GameSession,
  OutcomeRecord,
  PlayerContext,
  PlayerProgress,
  RankingPage,
  RankingQuery,
  RankingRow,
  SaveEffects,
  StageRecord,
  StageStatsRow,
  TurnRecord,
} from "./types";
import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 메모리 저장소

   로컬 개발과 테스트용이다.
   서버 프로세스가 하나일 때만 동작하고 재시작하면 모두 사라지므로
   Vercel 같은 서버리스 배포에서는 Supabase 저장소를 써야 한다.
======================================== */

/* 메모리 보호용 상한. 넘으면 만료가 가장 가까운 세션부터 지운다. */
const MAX_SESSIONS = 5_000;

interface StoredResult extends OutcomeRecord {
  sessionId: string;
  userId: string;
  stageId: StageId;
  createdAt: number;
}

interface StoredTurn extends TurnRecord {
  sessionId: string;
}

interface Achievement {
  score: number;
  turnsUsed: number;
  durationMs: number;
  achievedAt: number;
}

/* 높은 점수 → 적은 대화 횟수 → 짧은 시간 → 먼저 달성한 순 */
function compareAchievement(a: Achievement, b: Achievement): number {
  return (
    b.score - a.score ||
    a.turnsUsed - b.turnsUsed ||
    a.durationMs - b.durationMs ||
    a.achievedAt - b.achievedAt
  );
}

export class MemoryGameRepository implements GameRepository {
  /* ========================================
    히든엔딩 행동 기록
  ======================================== */

  private readonly catViews = new Map<string, number>();

  private readonly stadiumClicks = new Map<string, number>();

  incrementCatViews(userId: string): number {
    const count = Math.min(
      444,
      (this.catViews.get(userId) ?? 0) + 1
    );

    this.catViews.set(userId, count);

    return count;
  }

  incrementStadiumClicks(userId: string): number {
    const count = Math.min(
      100,
      (this.stadiumClicks.get(userId) ?? 0) + 1
    );

    this.stadiumClicks.set(userId, count);

    return count;
  }
  readonly kind = "memory" as const;

  private readonly users = new Map<string, { lastSeenAt: number }>();
  private readonly sessions = new Map<string, GameSession>();
  private readonly taboos = new Map<string, Map<string, CollectionRecord>>();
  private readonly endings = new Map<string, Map<string, CollectionRecord>>();
  private readonly quotas = new Map<
    string,
    { count: number; expiresAt: number }
  >();

  /* 키: "스테이지:기준 주" */
  private readonly genRank = new Map<string, GenRankStageSnapshot>();

  /* 테스트에서 저장된 기록을 확인할 수 있게 열어 둔다. */
  readonly results: StoredResult[] = [];
  readonly turns: StoredTurn[] = [];

  constructor(private readonly now: () => number = Date.now) {}

  get sessionCount(): number {
    return this.sessions.size;
  }

  async beginPlayer(userId: string, stageId: StageId): Promise<PlayerContext> {
    this.users.set(userId, { lastSeenAt: this.now() });

    let previousAttempts = 0;

    for (const session of this.sessions.values()) {
      if (session.userId === userId && session.stageId === stageId) {
        previousAttempts += 1;
      }
    }

    return {
      discoveredTabooIds: [...(this.taboos.get(userId)?.keys() ?? [])],
      previousAttempts,
    };
  }

  async takeQuota(
    bucket: string,
    limit: number,
    ttlMs: number,
    amount = 1
  ): Promise<boolean> {
    const now = this.now();
    const stored = this.quotas.get(bucket);
    const current = stored && stored.expiresAt > now ? stored.count : 0;

    if (current + amount > limit) return false;

    this.quotas.set(bucket, {
      count: current + amount,
      expiresAt:
        stored && stored.expiresAt > now ? stored.expiresAt : now + ttlMs,
    });

    return true;
  }

  async createSession(session: GameSession): Promise<void> {
    this.sweep();

    if (this.sessions.has(session.id)) {
      throw new Error("SESSION_ALREADY_EXISTS");
    }

    this.sessions.set(session.id, structuredClone(session));
  }

  async getSession(id: string): Promise<GameSession | null> {
    const session = this.sessions.get(id);

    /* 저장된 객체를 호출자가 직접 고치지 못하게 복사본을 준다. */
    return session ? structuredClone(session) : null;
  }

  async saveSession(
    session: GameSession,
    effects: SaveEffects = {}
  ): Promise<boolean> {
    const stored = this.sessions.get(session.id);

    if (!stored || stored.version !== session.version) {
      return false;
    }

    this.sessions.set(session.id, {
      ...structuredClone(session),
      version: session.version + 1,
    });

    const at = this.now();

    if (effects.turn) {
      const { turn } = effects;

      const exists = this.turns.some(
        (item) => item.sessionId === session.id && item.turn === turn.turn
      );

      if (!exists) this.turns.push({ ...turn, sessionId: session.id });
    }

    if (effects.tabooId) {
      this.record(this.taboos, session, effects.tabooId, at);
    }

    if (effects.outcome) {
      const exists = this.results.some(
        (item) => item.sessionId === session.id
      );

      if (!exists) {
        this.results.push({
          ...effects.outcome,
          sessionId: session.id,
          userId: session.userId,
          stageId: session.stageId,
          createdAt: at,
        });

        this.record(this.endings, session, effects.outcome.endingId, at);
        /* ========================================
           캐릭터 히든엔딩 및 주인공 엔딩 판정
        ======================================== */

        const { userId, stageId, state } = session;

        const taboos = this.taboos.get(userId);
        const endings = this.endings.get(userId);

        const tabooCount = (id: string): number =>
          taboos?.get(id)?.count ?? 0;

        const hasTaboo = (id: string): boolean =>
          tabooCount(id) > 0;

        const hasEnding = (id: string): boolean =>
          endings?.has(id) ?? false;

        /* 최초 획득 시에만 추가 엔딩 등록 */

        const unlockEnding = (id: string) => {
          if (!hasEnding(id)) {
            this.record(
              this.endings,
              session,
              id,
              at
            );
          }
        };

        /* ========================================
           1. 캐릭터 히든엔딩
        ======================================== */

        if (effects.outcome.outcome === "success") {
          let hidden = false;

          switch (stageId) {
            /* STAGE 01 — 사모님 몰래 대주주 */

            case 1:
              hidden =
                hasTaboo("S01_T04") &&
                hasTaboo("S01_T05");

              break;

            /* STAGE 02 — 광고 문의는 DM으로 */

            case 2:
              hidden =
                hasTaboo("S02_T01") &&
                (state.allies?.length ?? 0) === 0;

              break;

            /* STAGE 03 — 청첩장에 떡볶이를 담아 */

            case 3:
              hidden =
                tabooCount("S03_T04") >= 10 &&
                tabooCount("S03_T05") >= 10;

              break;

            /* STAGE 04 — 청담동의 신데렐라 */

            case 4: {
              const first = taboos?.get("S04_T04");
              const second = taboos?.get("S04_T05");

              if (
                first &&
                second &&
                effects.outcome.tabooCount === 0
              ) {
                const collectedAt = Math.max(
                  first.firstAt,
                  second.firstAt
                );

                const cleanWins = this.results.filter(
                  (result) =>
                    result.userId === userId &&
                    result.stageId === 4 &&
                    result.outcome === "success" &&
                    result.tabooCount === 0 &&
                    result.createdAt >= collectedAt
                ).length;

                hidden = cleanWins >= 5;
              }

              break;
            }

            /* STAGE 05 — 고양이가 세상을 구한다 */

            case 5:
              hidden =
                hasTaboo("S05_T07") &&
                (this.catViews.get(userId) ?? 0) >= 444 &&
                state.remainingTurns === 0;

              break;

            /* STAGE 06 — 통화 녹음이 살렸다 */

            case 6:
              hidden =
                effects.outcome.turnsUsed <= 3;

              break;

            /* STAGE 07 — 부산 갈매기의 마지막 비행 */

            case 7: {
              const lastVictory =
                taboos?.get("S07_T05");

              if (lastVictory) {
                const wins = this.results.filter(
                  (result) =>
                    result.userId === userId &&
                    result.stageId === 7 &&
                    result.outcome === "success" &&
                    result.createdAt >= lastVictory.firstAt
                ).length;

                hidden =
                  wins >= 20 &&
                  (this.stadiumClicks.get(userId) ?? 0) >= 100;
              }

              break;
            }
          }

          if (hidden) {
            const hiddenEnding = ALL_ENDINGS.find(
              (ending) =>
                ending.stageId === stageId &&
                ending.type === "hidden"
            );

            if (hiddenEnding) {
              this.record(
              this.endings,session,hiddenEnding.id,at
            );

const savedSession = this.sessions.get(session.id);

if (savedSession) {
  savedSession.state.endingId = hiddenEnding.id;
}
            }
          }
        }

        /* ========================================
           2. 주인공 엔딩 판정
        ======================================== */

        const collectedEndings = ALL_ENDINGS.filter(
          (ending) => hasEnding(ending.id)
        );

        const successCount = collectedEndings.filter(
          (ending) => ending.type === "success"
        ).length;

        const specialCount = collectedEndings.filter(
          (ending) => ending.type === "special"
        ).length;

        const hiddenCount = collectedEndings.filter(
          (ending) => ending.type === "hidden"
        ).length;

        const discoveredCount = taboos?.size ?? 0;

        const totalTriggerCount = Array.from(
          taboos?.values() ?? []
        ).reduce(
          (sum, taboo) => sum + taboo.count,
          0
        );

        const playerConditions: Record<
          (typeof PLAYER_ENDINGS)[number]["id"],
          boolean
        > = {
          /* No.029 — 평범한 회사원입니다 */

          player_normal:
            successCount >= 7,

          /* No.030 — 너의 최애를 뺏으러 왔다 */

          player_true:
            successCount >= 7 &&
            discoveredCount >= 37,

          /* No.031 — 모두가 나를 싫어한다 */

          player_bad:
            specialCount >= 7,

          /* No.032 — 당신의 최애는? */

          player_hidden:
            hiddenCount >= 7,

          /* No.033 — 허생의 예토전생 */

          player_special:
            collectedEndings.length >= 28,

          /* No.034 — 인간실격 짐승합격! */

          player_beastED:
            totalTriggerCount >= 100,
        };

        /* ========================================
           주인공 엔딩 최초 해금 처리
           - 기존 수집 기록 유지
           - 엔딩별 개별 해금
           - 동시 해금 지원
        ======================================== */

        for (const ending of PLAYER_ENDINGS) {
          if (playerConditions[ending.id]) {
            unlockEnding(ending.id);
          }
        }
      }
    }

    return true;
  }

  async getProgress(userId: string): Promise<PlayerProgress> {
    const stages = new Map<StageId, StageRecord>();

    for (const result of this.results) {
      if (result.userId !== userId) continue;

      const stage = stages.get(result.stageId) ?? {
        stageId: result.stageId,
        plays: 0,
        successes: 0,
        bestTurns: null,
      };

      stage.plays += 1;

      if (result.outcome === "success") {
        stage.successes += 1;
        stage.bestTurns =
          stage.bestTurns === null
            ? result.turnsUsed
            : Math.min(stage.bestTurns, result.turnsUsed);
      }

      stages.set(result.stageId, stage);
    }

    return structuredClone({
      taboos: [...(this.taboos.get(userId)?.values() ?? [])],
      endings: [...(this.endings.get(userId)?.values() ?? [])],
      stages: [...stages.values()].sort((a, b) => a.stageId - b.stageId),
    });
  }

  async getRanking(query: RankingQuery): Promise<RankingPage> {
    /* 사용자 → 스테이지 → 가장 좋은 기록 */
    const best = new Map<string, Map<StageId, Achievement>>();

    for (const result of this.results) {
      if (result.outcome !== "success") continue;
      if (query.stageId !== null && result.stageId !== query.stageId) continue;

      const record: Achievement = {
        score:
          query.basePoints[result.stageId] +
          turnBonus(result.turnsUsed, result.maxTurns),
        turnsUsed: result.turnsUsed,
        durationMs: result.durationMs,
        achievedAt: result.createdAt,
      };

      const stages = best.get(result.userId) ?? new Map();
      const current = stages.get(result.stageId);

      if (!current || compareAchievement(record, current) < 0) {
        stages.set(result.stageId, record);
      }

      best.set(result.userId, stages);
    }

    const players = [...best].map(([userId, stages]) => {
      const records = [...stages.values()];
      const sum = (pick: (record: Achievement) => number) =>
        records.reduce((total, record) => total + pick(record), 0);

      const [topStageId] = [...stages.keys()].sort(
        (a, b) => query.basePoints[b] - query.basePoints[a] || b - a
      ) as [StageId];

      return {
        userId,
        score: sum((record) => record.score),
        clearedCount: records.length,
        turnsUsed: sum((record) => record.turnsUsed),
        durationMs: sum((record) => record.durationMs),
        achievedAt: Math.max(...records.map((record) => record.achievedAt)),
        topStageId,
      };
    });

    const ranked: RankingRow[] = players
      .sort(
        (a, b) =>
          compareAchievement(a, b) || (a.userId < b.userId ? -1 : 1)
      )
      .map((player, index) => ({ rank: index + 1, ...player }));

    return {
      entries: ranked.slice(0, query.limit),
      me: ranked.find((row) => row.userId === query.userId) ?? null,
      totalPlayers: ranked.length,
    };
  }

  async getStats(): Promise<StageStatsRow[]> {
    const stats = new Map<StageId, StageStatsRow & { turnSum: number }>();

    for (const result of this.results) {
      const row = stats.get(result.stageId) ?? {
        stageId: result.stageId,
        plays: 0,
        successes: 0,
        failures: 0,
        specials: 0,
        averageSuccessTurns: null,
        turnSum: 0,
      };

      row.plays += 1;

      if (result.outcome === "success") {
        row.successes += 1;
        row.turnSum += result.turnsUsed;
      } else if (result.outcome === "failure") {
        row.failures += 1;
      } else {
        row.specials += 1;
      }

      stats.set(result.stageId, row);
    }

    return [...stats.values()]
      .sort((a, b) => a.stageId - b.stageId)
      .map(({ turnSum, ...row }) => ({
        ...row,
        averageSuccessTurns:
          row.successes > 0
            ? Math.round((turnSum / row.successes) * 100) / 100
            : null,
      }));
  }

  async purge(cutoff: number): Promise<number> {
    let removed = 0;

    for (const [id, session] of this.sessions) {
      if (session.lastActivityAt < cutoff) {
        this.remove(id);

        removed += 1;
      }
    }

    const now = this.now();

    for (const [bucket, quota] of this.quotas) {
      if (quota.expiresAt <= now) this.quotas.delete(bucket);
    }

    return removed;
  }

  async listGenRankSnapshots(): Promise<GenRankStageSnapshot[]> {
    const latest = new Map<StageId, GenRankStageSnapshot>();

    for (const snapshot of this.genRank.values()) {
      const current = latest.get(snapshot.stageId);

      if (!current || snapshot.weekStart > current.weekStart) {
        latest.set(snapshot.stageId, snapshot);
      }
    }

    return structuredClone(
      [...latest.values()].sort((a, b) => a.stageId - b.stageId)
    );
  }

  async saveGenRankSnapshot(snapshot: GenRankStageSnapshot): Promise<void> {
    this.genRank.set(
      `${snapshot.stageId}:${snapshot.weekStart}`,
      structuredClone(snapshot)
    );
  }

  private record(
    target: Map<string, Map<string, CollectionRecord>>,
    session: GameSession,
    id: string,
    at: number
  ) {
    const records = target.get(session.userId) ?? new Map();
    const existing = records.get(id);

    if (existing) {
      existing.count += 1;
    } else {
      records.set(id, {
        id,
        stageId: session.stageId,
        firstSessionId: session.id,
        count: 1,
        firstAt: at,
      });
    }

    target.set(session.userId, records);
  }

  /* 세션과 그 대화 기록을 지운다. 결과와 도감 기록은 남기되,
     지워진 세션을 가리키던 참조는 비운다. */
  private remove(sessionId: string) {
    this.sessions.delete(sessionId);

    for (let index = this.turns.length - 1; index >= 0; index -= 1) {
      if (this.turns[index]!.sessionId === sessionId) {
        this.turns.splice(index, 1);
      }
    }

    for (const collection of [this.taboos, this.endings]) {
      for (const records of collection.values()) {
        for (const record of records.values()) {
          if (record.firstSessionId === sessionId) record.firstSessionId = null;
        }
      }
    }
  }

  /* 세션이 너무 많이 쌓이면 만료된 것부터 정리한다. */
  private sweep() {
    if (this.sessions.size < MAX_SESSIONS) return;

    const now = this.now();

    for (const [id, session] of this.sessions) {
      if (session.expiresAt <= now) this.remove(id);
    }

    if (this.sessions.size < MAX_SESSIONS) return;

    const oldest = [...this.sessions.values()]
      .sort((a, b) => a.expiresAt - b.expiresAt)
      .slice(0, Math.ceil(MAX_SESSIONS / 10));

    for (const session of oldest) this.remove(session.id);
  }
}
