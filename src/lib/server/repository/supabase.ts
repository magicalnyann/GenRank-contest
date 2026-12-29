import "server-only";

import { parseStageSnapshot } from "@/lib/genrank/snapshot";

import { ALL_STAGE_IDS } from "../characters";
import { isUuid } from "../identity";

import type {
  CollectionRecord,
  EndingFacts,
  GameRepository,
  GameSession,
  PlayerContext,
  PlayerProgress,
  RankingPage,
  RankingQuery,
  RankingRow,
  SaveEffects,
  SecretAction,
  SessionNpcLine,
  SessionQuiz,
  StageRecord,
  StageStatsRow,
} from "./types";
import type { GameState as EngineState } from "@/lib/game/gameEngine";
import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { ServerSupabase } from "@/lib/supabase/server";
import type { GameChatMessage } from "@/store/gameStore";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - Supabase 저장소

   테이블과 함수는 supabase/migrations 에 정의되어 있다.
   여러 테이블을 함께 고치는 일은 DB 함수(ntr_*)에 맡겨
   한 트랜잭션으로 처리한다.
======================================== */

interface SessionRow {
  id: string;
  user_id: string;
  stage_id: number;
  status: string;
  state: EngineState;
  conversation: GameChatMessage[];
  npc: SessionNpcLine;
  ending_narration: string[] | null;
  quiz: SessionQuiz | null;
  genrank: unknown;
  version: number;
  created_at: string;
  last_activity_at: string;
  expires_at: string;
  finished_at: string | null;
}

interface CollectionRow {
  id: string;
  stage_id: number;
  first_session_id: string | null;
  count: number;
  first_at: number;
}

interface ProgressRow {
  taboos: CollectionRow[];
  endings: CollectionRow[];
  stages: Array<{
    stage_id: number;
    plays: number;
    successes: number;
    best_turns: number | null;
  }>;
}

interface EndingFactsRow {
  taboos: Array<{ id: string; count: number; first_at: number }>;
  ending_ids: string[];
  wins: Array<{ taboo_count: number; at: number }>;
  actions: Partial<Record<SecretAction, number>>;
}

interface RankingDbRow {
  rank: number;
  user_id: string;
  score: number;
  cleared_count: number;
  turns_used: number;
  duration_ms: number;
  achieved_at: number;
  top_stage_id: number;
}

interface RankingDbPage {
  entries: RankingDbRow[];
  me: RankingDbRow | null;
  total_players: number;
}

interface StatsDbRow {
  stage_id: number;
  plays: number;
  successes: number;
  failures: number;
  specials: number;
  average_success_turns: number | string | null;
}

function toIso(ms: number): string {
  return new Date(ms).toISOString();
}

function toMs(iso: string): number {
  return Date.parse(iso);
}

function statusOf(session: GameSession): string {
  return session.abandoned ? "abandoned" : session.state.gameStatus;
}

function toSession(row: SessionRow): GameSession {
  return {
    id: row.id,
    userId: row.user_id,
    stageId: row.stage_id as StageId,
    state: row.state,
    conversation: row.conversation,
    npc: row.npc,
    endingNarration: row.ending_narration,
    quiz: row.quiz,
    genRank: parseStageSnapshot(row.genrank),
    createdAt: toMs(row.created_at),
    lastActivityAt: toMs(row.last_activity_at),
    expiresAt: toMs(row.expires_at),
    finishedAt: row.finished_at ? toMs(row.finished_at) : null,
    abandoned: row.status === "abandoned",
    version: row.version,
  };
}

function toCollection(row: CollectionRow): CollectionRecord {
  return {
    id: row.id,
    stageId: row.stage_id as StageId,
    firstSessionId: row.first_session_id,
    count: Number(row.count),
    firstAt: Number(row.first_at),
  };
}

function toRankingRow(row: RankingDbRow): RankingRow {
  return {
    rank: Number(row.rank),
    userId: row.user_id,
    score: Number(row.score),
    clearedCount: Number(row.cleared_count),
    turnsUsed: Number(row.turns_used),
    durationMs: Number(row.duration_ms),
    achievedAt: Number(row.achieved_at),
    topStageId: row.top_stage_id as StageId,
  };
}

export class SupabaseGameRepository implements GameRepository {
  readonly kind = "supabase" as const;

  constructor(private readonly client: ServerSupabase) {}

  /* DB 함수 호출. 실패하면 원인을 담아 던진다. */
  private async call<T>(
    name: string,
    args: Record<string, unknown> = {}
  ): Promise<T> {
    const { data, error } = await this.client.rpc(name, args);

    if (error) {
      throw new Error(`DB 함수 ${name} 호출에 실패했습니다: ${error.message}`, {
        cause: error,
      });
    }

    return data as T;
  }

  async beginPlayer(userId: string, stageId: StageId): Promise<PlayerContext> {
    const data = await this.call<{
      discovered_taboo_ids: string[];
      previous_attempts: number;
    }>("ntr_begin_player", { p_user_id: userId, p_stage_id: stageId });

    return {
      discoveredTabooIds: data.discovered_taboo_ids ?? [],
      previousAttempts: Number(data.previous_attempts ?? 0),
    };
  }

  async takeQuota(
    bucket: string,
    limit: number,
    ttlMs: number,
    amount = 1
  ): Promise<boolean> {
    const allowed = await this.call<boolean>("ntr_take_quota", {
      p_bucket: bucket,
      p_limit: limit,
      p_ttl_seconds: Math.max(1, Math.ceil(ttlMs / 1000)),
      p_amount: amount,
    });

    return allowed === true;
  }

  async createSession(session: GameSession): Promise<void> {
    const { error } = await this.client.from("game_sessions").insert({
      id: session.id,
      user_id: session.userId,
      stage_id: session.stageId,
      status: statusOf(session),
      state: session.state,
      conversation: session.conversation,
      npc: session.npc,
      ending_narration: session.endingNarration,
      quiz: session.quiz,
      genrank: session.genRank,
      version: session.version,
      created_at: toIso(session.createdAt),
      last_activity_at: toIso(session.lastActivityAt),
      expires_at: toIso(session.expiresAt),
      finished_at:
        session.finishedAt === null ? null : toIso(session.finishedAt),
    });

    if (error) {
      throw new Error(`세션을 만들지 못했습니다: ${error.message}`, {
        cause: error,
      });
    }
  }

  async getSession(id: string): Promise<GameSession | null> {
    /* uuid 형식이 아니면 DB 가 오류를 내므로 없는 세션으로 본다. */
    if (!isUuid(id)) return null;

    const { data, error } = await this.client
      .from("game_sessions")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`세션을 읽지 못했습니다: ${error.message}`, {
        cause: error,
      });
    }

    return data ? toSession(data as SessionRow) : null;
  }

  async saveSession(
    session: GameSession,
    effects: SaveEffects = {}
  ): Promise<boolean> {
    const { turn, tabooId, outcome } = effects;

    const saved = await this.call<boolean>("ntr_save_session", {
      p_session: {
        id: session.id,
        status: statusOf(session),
        state: session.state,
        conversation: session.conversation,
        npc: session.npc,
        ending_narration: session.endingNarration,
        quiz: session.quiz,
        last_activity_at: toIso(session.lastActivityAt),
        expires_at: toIso(session.expiresAt),
        finished_at:
          session.finishedAt === null ? null : toIso(session.finishedAt),
      },

      p_expected_version: session.version,

      ...(turn
        ? {
            p_turn: {
              turn: turn.turn,
              player_message: turn.playerMessage,
              npc_message: turn.npcMessage,
              emotion: turn.emotion,
              decision_type: turn.decisionType,
              persuasion_grade: turn.persuasionGrade,
              taboo_id: turn.tabooId,
              rebuttal_id: turn.rebuttalId,
              quiz_trigger_id: turn.quizTriggerId,
              persuasion_before: turn.persuasionBefore,
              persuasion_after: turn.persuasionAfter,
            },
          }
        : {}),

      ...(tabooId ? { p_taboo_id: tabooId } : {}),

      ...(outcome
        ? {
            p_outcome: {
              outcome: outcome.outcome,
              ending_id: outcome.endingId,
              turns_used: outcome.turnsUsed,
              max_turns: outcome.maxTurns,
              final_persuasion: outcome.finalPersuasion,
              taboo_count: outcome.tabooCount,
              quiz_correct: outcome.quizCorrect,
              duration_ms: Math.min(outcome.durationMs, 2_147_483_647),
              secret_endings: (outcome.secretEndings ?? []).map(
                ({ id, type }) => ({ ending_id: id, ending_type: type })
              ),
            },
          }
        : {}),
    });

    return saved === true;
  }

  async getProgress(userId: string): Promise<PlayerProgress> {
    if (!isUuid(userId)) return { taboos: [], endings: [], stages: [] };

    const data = await this.call<ProgressRow>("ntr_player_progress", {
      p_user_id: userId,
    });

    const stages: StageRecord[] = (data.stages ?? []).map((row) => ({
      stageId: row.stage_id as StageId,
      plays: Number(row.plays),
      successes: Number(row.successes),
      bestTurns: row.best_turns === null ? null : Number(row.best_turns),
    }));

    return {
      taboos: (data.taboos ?? []).map(toCollection),
      endings: (data.endings ?? []).map(toCollection),
      stages,
    };
  }

  async getEndingFacts(userId: string, stageId: StageId): Promise<EndingFacts> {
    const data = await this.call<EndingFactsRow>("ntr_ending_facts", {
      p_user_id: userId,
      p_stage_id: stageId,
    });

    return {
      taboos: (data.taboos ?? []).map((row) => ({
        id: row.id,
        count: Number(row.count),
        firstAt: Number(row.first_at),
      })),
      endingIds: data.ending_ids ?? [],
      wins: (data.wins ?? []).map((row) => ({
        tabooCount: Number(row.taboo_count),
        at: Number(row.at),
      })),
      actions: {
        catView: Number(data.actions?.catView ?? 0),
        stadiumClick: Number(data.actions?.stadiumClick ?? 0),
      },
    };
  }

  async countAction(userId: string, action: SecretAction): Promise<void> {
    await this.call("ntr_count_action", { p_user_id: userId, p_action: action });
  }

  async getRanking(query: RankingQuery): Promise<RankingPage> {
    const { basePoints, stageId, limit, userId } = query;

    const page = await this.call<RankingDbPage>("ntr_score_ranking", {
      p_base_points: ALL_STAGE_IDS.map((id) => basePoints[id]),
      p_limit: limit,
      ...(stageId !== null ? { p_stage_id: stageId } : {}),
      ...(userId !== null && isUuid(userId) ? { p_user_id: userId } : {}),
    });

    return {
      entries: (page.entries ?? []).map(toRankingRow),
      me: page.me ? toRankingRow(page.me) : null,
      totalPlayers: Number(page.total_players ?? 0),
    };
  }

  async getStats(): Promise<StageStatsRow[]> {
    const rows = await this.call<StatsDbRow[]>("ntr_stage_stats");

    return (rows ?? []).map((row) => ({
      stageId: row.stage_id as StageId,
      plays: Number(row.plays),
      successes: Number(row.successes),
      failures: Number(row.failures),
      specials: Number(row.specials),
      averageSuccessTurns:
        row.average_success_turns === null
          ? null
          : Number(row.average_success_turns),
    }));
  }

  async purge(cutoff: number): Promise<number> {
    const removed = await this.call<number>("ntr_purge", {
      p_cutoff: toIso(cutoff),
    });

    return Number(removed ?? 0);
  }

  async listGenRankSnapshots(): Promise<GenRankStageSnapshot[]> {
    const rows = await this.call<Array<{ data: unknown }>>(
      "ntr_genrank_latest"
    );

    /* 형식이 맞지 않는 예전 스냅샷은 없는 것으로 본다. */
    return (rows ?? []).flatMap((row) => {
      const snapshot = parseStageSnapshot(row.data);

      return snapshot ? [snapshot] : [];
    });
  }

  async saveGenRankSnapshot(snapshot: GenRankStageSnapshot): Promise<void> {
    const { error } = await this.client.from("genrank_snapshots").upsert(
      {
        stage_id: snapshot.stageId,
        week_start: snapshot.weekStart,
        data: snapshot,
        fetched_at: snapshot.fetchedAt,
      },
      { onConflict: "stage_id,week_start" }
    );

    if (error) {
      throw new Error(
        `GenRank 스냅샷을 저장하지 못했습니다: ${error.message}`,
        { cause: error }
      );
    }
  }
}
