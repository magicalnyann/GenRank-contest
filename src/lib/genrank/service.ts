import "server-only";

import { getGenRankConfig } from "@/lib/server/config";
import { getGameRepository } from "@/lib/server/repository";

import { createGenRankClient, GenRankError } from "./client";
import { buildStageSnapshot, findRankingRow } from "./snapshot";
import { GENRANK_STAGE_IDS, GENRANK_STAGE_SOURCES } from "./stages";

import type {
  GenRankClient,
  GenRankHistory,
  GenRankQuestionResult,
  GenRankQuota,
  GenRankRankings,
} from "./client";
import type { GenRankStageSnapshot } from "./types";
import type { GameRepository } from "@/lib/server/repository";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - GenRank 데이터 서비스

   화면과 NPC 는 저장소에 보관한 스냅샷을 읽는다. 미리 만들어 두는 공개 페이지는
   보관한 것만 읽는다(listStoredSnapshots). GenRank 는 다음 두 경우에만 부른다.

   1. 정기 갱신(sync): 하루 한 번 새 주간이 나왔는지 확인하고 전 스테이지를 받아 온다.
   2. 필요할 때(getStageSnapshot): 스냅샷이 없거나 새 주간이 나올 때가 지났으면
      그 스테이지만 받아 온다. 실패하면 가지고 있던 것을 그대로 쓴다.

   GenRank 한국어 지수는 매주 일요일 새벽(한국 시간)에 새 주간이 확정되고
   그 사이에는 숫자가 바뀌지 않는다. 한도는 평소 분당 10회, 하루 100회, 한 달 1,000회다.
   GenRank 가 오래 응답하지 않거나 새 주간이 늦어져도 이 한도를 넘지 않도록
   다시 묻는 횟수에 상한을 둔다. 상한은 저장소에 두어 모든 서버가 함께 지킨다.
======================================== */

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;

/* 새 주간의 측정은 일요일 01:30 무렵 끝난다. 그 전에는 새 주간을 찾지 않는다. */
const NEXT_EDITION_DELAY_MS = WEEK_MS + 90 * MINUTE_MS;

/* 서버 인스턴스가 저장소의 스냅샷을 다시 읽기까지의 시간 */
const MEMO_TTL_MS = MINUTE_MS;

/* 새 주간이 나왔는지 GenRank 에 묻는 간격 (모든 서버를 합쳐서).
   나올 때가 막 지났을 때는 자주 묻고, 늦어질수록 드물게 묻는다. */
const WEEK_CHECK_MIN_MS = 10 * MINUTE_MS;

function weekCheckIntervalMs(overdueMs: number): number {
  if (overdueMs < 3 * HOUR_MS) return WEEK_CHECK_MIN_MS;
  if (overdueMs < DAY_MS) return HOUR_MS;

  return 6 * HOUR_MS;
}

/* 필요할 때 받아 오기가 하루에 새 주간을 확인하는 최대 횟수 */
const WEEK_CHECKS_PER_DAY = 48;

/* 한 스테이지를 받아 오다 실패했을 때 다시 시도하기까지의 간격과,
   같은 주간을 하루에 시도하는 최대 횟수. 그 뒤로는 정기 갱신에 맡긴다. */
const STAGE_RETRY_MS = 5 * MINUTE_MS;
const STAGE_TRIES = 3;
const STAGE_TRIES_WINDOW_MS = DAY_MS;

/* 키가 거부되었을 때 이 서버가 GenRank 를 부르지 않는 시간 */
const REFUSED_BLOCK_MS = HOUR_MS;

/* 화면 요청이 GenRank 응답을 기다려 주는 최대 시간 */
const ON_DEMAND_WAIT_MS = 8_000;

/* 정기 갱신 한 번이 쓰는 최대 시간 */
const SYNC_BUDGET_MS = 40_000;

/* 정기 갱신이 분당 한도를 다 쓰지 않고 남겨 두는 요청 수.
   그사이에 들어온 화면 요청이 쓸 몫이다. */
const SYNC_RESERVE = 1;

export interface GenRankServiceDeps {
  repo: Pick<
    GameRepository,
    "listGenRankSnapshots" | "saveGenRankSnapshot" | "takeQuota"
  >;

  /* GENRANK_API_KEY 가 없으면 null. 그때는 보관한 스냅샷만 쓴다. */
  getClient: () => GenRankClient | null;

  now: () => number;
}

export type GenRankSyncStatus =
  /* 이미 최신 주간이다. */
  | "current"
  /* 이번에 받아 왔다. */
  | "updated"
  /* 한도나 시간 때문에 다음으로 미뤘다. */
  | "pending"
  | "failed";

export interface GenRankSyncReport {
  /* GENRANK_API_KEY 가 설정되어 있는지 */
  configured: boolean;

  /* 측정이 끝난 가장 최근 주 */
  latestWeek: string | null;

  stages: Array<{
    stageId: StageId;
    status: GenRankSyncStatus;

    /* 지금 보관 중인 스냅샷의 기준 주 */
    weekStart: string | null;

    error?: string;
  }>;

  /* GenRank 가 알려 준 남은 한도 */
  quota: GenRankQuota | null;

  error?: string;
}

export interface GenRankService {
  /* 스테이지의 가장 최근 스냅샷. 받아 둔 것이 없고 받아 올 수도 없으면 null.
     오류를 던지지 않는다. */
  getStageSnapshot(stageId: StageId): Promise<GenRankStageSnapshot | null>;

  /* 보관한 스냅샷만 읽는다. GenRank 를 부르지 않는다.
     기억해 둔 값도 쓰지 않는다. 미리 만드는 화면은 DB 를 직접 읽어야
     새 데이터가 왔을 때 낡은 것으로 표시된다. (server/refreshPages.ts) */
  listStoredSnapshots(): Promise<Map<StageId, GenRankStageSnapshot>>;

  /* 전 스테이지를 가장 최근 주간으로 맞춘다. force 이면 이미 최신이어도 다시 받는다. */
  sync(options?: { force?: boolean }): Promise<GenRankSyncReport>;
}

function weekStartMs(weekStart: string): number {
  return Date.parse(`${weekStart}T00:00:00+09:00`);
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function warn(message: string, error?: unknown) {
  console.warn(
    `[genrank] ${message}${error === undefined ? "" : ` ${describe(error)}`}`
  );
}

function isNotFound(error: unknown): boolean {
  return error instanceof GenRankError && error.status === 404;
}

/* 키가 틀렸거나 권한이 없다. 다시 불러도 같은 결과다. */
function isDenied(error: unknown): boolean {
  return (
    error instanceof GenRankError &&
    (error.status === 401 || error.status === 403)
  );
}

function isRefused(error: unknown): boolean {
  return (
    isDenied(error) ||
    (error instanceof GenRankError && error.status === 429)
  );
}

/* 보관한 스냅샷이 지금의 스테이지 매핑(stages.ts)으로 만든 것인지.
   매핑을 바꾸면 예전 브랜드의 데이터를 쓰지 않고 다시 받아 온다. */
function matchesSource(snapshot: GenRankStageSnapshot): boolean {
  const source = GENRANK_STAGE_SOURCES[snapshot.stageId];

  const same = (
    brand: GenRankStageSnapshot["current"],
    ref: { id: string; slug: string }
  ) => brand.entityId === ref.id || brand.slug === ref.slug;

  return (
    snapshot.category.key === source.categoryKey &&
    (snapshot.question === null ||
      snapshot.question.slug === source.questionSlug) &&
    same(snapshot.current, source.current) &&
    same(snapshot.target, source.target)
  );
}

/* 남은 한도가 need 이상인지. 한도를 알 수 없으면 있다고 본다. */
function hasRoom(quota: GenRankQuota | null, need: number): boolean {
  if (!quota) return true;

  return [
    quota.minuteRemaining,
    quota.dayRemaining,
    quota.monthRemaining,
  ].every((remaining) => remaining === null || remaining >= need);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      }
    );
  });
}

export function createGenRankService(deps: GenRankServiceDeps): GenRankService {
  const { repo, now } = deps;

  /* 저장소에서 읽은 스냅샷. 요청마다 DB 를 읽지 않게 잠시 기억한다. */
  let memo: {
    at: number;
    byStage: Map<StageId, GenRankStageSnapshot>;
  } | null = null;

  /* GenRank 에 마지막으로 물어본 "측정이 끝난 가장 최근 주" */
  let weekCheck: { at: number; week: string | null } | null = null;
  let weekInFlight: Promise<string | null> | null = null;

  /* 이 시각까지는 GenRank 를 부르지 않는다.
     GenRank 가 기다리라고 했거나(429, 503 의 Retry-After) 키가 거부되었을 때 */
  let blockedUntil = 0;

  const refreshing = new Map<StageId, Promise<GenRankStageSnapshot | null>>();

  function getClient(): GenRankClient | null {
    try {
      return deps.getClient();
    } catch (error) {
      warn("설정을 읽지 못했습니다.", error);

      return null;
    }
  }

  function noteFailure(error: unknown) {
    const wait = Math.max(
      error instanceof GenRankError ? (error.retryAfterMs ?? 0) : 0,
      isDenied(error) ? REFUSED_BLOCK_MS : 0
    );

    if (wait > 0) blockedUntil = Math.max(blockedUntil, now() + wait);
  }

  async function listStoredSnapshots(): Promise<
    Map<StageId, GenRankStageSnapshot>
  > {
    const snapshots = await repo.listGenRankSnapshots();

    return new Map(
      snapshots.filter(matchesSource).map((item) => [item.stageId, item])
    );
  }

  async function loadSnapshots(): Promise<Map<StageId, GenRankStageSnapshot>> {
    if (memo && now() - memo.at < MEMO_TTL_MS) return memo.byStage;

    const byStage = await listStoredSnapshots();

    memo = { at: now(), byStage };

    return byStage;
  }

  async function store(snapshot: GenRankStageSnapshot): Promise<void> {
    await repo.saveGenRankSnapshot(snapshot);

    const known = memo?.byStage.get(snapshot.stageId);

    if (memo && (!known || known.weekStart <= snapshot.weekStart)) {
      memo.byStage.set(snapshot.stageId, snapshot);
    }
  }

  /* 새 주간이 나왔을 수 있는 시점인지 */
  function isDue(snapshot: GenRankStageSnapshot | null): boolean {
    if (!snapshot) return true;

    return now() >= weekStartMs(snapshot.weekStart) + NEXT_EDITION_DELAY_MS;
  }

  /* 측정이 끝난 가장 최근 주.

     필요할 때 받아 오기(force 아님): 최근 intervalMs 안에 확인했으면 그 값을 쓴다.
     다른 서버가 그사이에 확인했거나 하루 상한을 넘었으면 묻지 않고 null(모름).
     정기 갱신(force): 언제나 GenRank 에 묻는다. */
  function latestWeek(
    client: GenRankClient,
    options: { force: boolean; intervalMs: number }
  ): Promise<string | null> {
    const { force, intervalMs } = options;

    if (!force) {
      if (weekCheck && now() - weekCheck.at < intervalMs) {
        return Promise.resolve(weekCheck.week);
      }

      if (weekInFlight) return weekInFlight;
    }

    const asking = (async () => {
      /* 정기 갱신도 자리를 잡아 두어, 직후의 화면 요청이 또 묻지 않게 한다. */
      const claimed = await repo.takeQuota("genrank:runs", 1, intervalMs);

      if (!force) {
        const allowed =
          claimed &&
          (await repo.takeQuota(
            "genrank:runs:day",
            WEEK_CHECKS_PER_DAY,
            DAY_MS
          ));

        if (!allowed) {
          weekCheck = { at: now(), week: null };

          return null;
        }
      }

      const week = await client.latestCompletedWeek();

      weekCheck = { at: now(), week };

      return week;
    })();

    if (force) return asking;

    weekInFlight = asking.finally(() => {
      weekInFlight = null;
    });

    return weekInFlight;
  }

  /* 한 주간의 데이터를 읽어 스냅샷을 만든다.
     여러 스테이지가 같은 카테고리를 쓰면 순위표는 한 번만 읽는다. */
  function createFetcher(client: GenRankClient, week: string) {
    const tables = new Map<string, Promise<GenRankRankings>>();
    const loaded = new Map<string, GenRankRankings>();
    const questions = new Map<string, GenRankQuestionResult>();

    /* 스테이지가 쓰는 카테고리의 순위표. 한 번 읽기 시작한 것은 다시 요청하지 않는다. */
    function loadTable(stageId: StageId): Promise<GenRankRankings> {
      const { categoryKey } = GENRANK_STAGE_SOURCES[stageId];

      let table = tables.get(categoryKey);

      if (!table) {
        table = client.categoryRankings(categoryKey, { week }).then((rankings) => {
          loaded.set(categoryKey, rankings);

          return rankings;
        });

        tables.set(categoryKey, table);
      }

      return table;
    }

    return {
      loadTable,

      /* 이 스테이지를 받아 오려면 GenRank 를 적어도 몇 번 더 불러야 하는지.
         순위표를 이미 읽었다면 첫 장에 없는 항목의 수만큼이다. */
      callsNeeded(stageId: StageId): number {
        const source = GENRANK_STAGE_SOURCES[stageId];
        const rankings = loaded.get(source.categoryKey);

        if (!rankings) return 1;

        return (["current", "target"] as const).filter(
          (side) => !findRankingRow(rankings, source[side])
        ).length;
      },

      /* 측정 질문은 스테이지 수와 상관없이 요청 한 번으로 읽는다. */
      async loadQuestions(stageIds: StageId[]): Promise<void> {
        const slugs = [
          ...new Set(
            stageIds.map((id) => GENRANK_STAGE_SOURCES[id].questionSlug)
          ),
        ];

        for (const result of await client.questionResults(slugs)) {
          questions.set(result.question.slug, result);
        }
      },

      async build(stageId: StageId): Promise<GenRankStageSnapshot> {
        const source = GENRANK_STAGE_SOURCES[stageId];
        const rankings = await loadTable(stageId);

        const history: { current?: GenRankHistory; target?: GenRankHistory } =
          {};

        for (const side of ["current", "target"] as const) {
          if (findRankingRow(rankings, source[side])) continue;

          try {
            history[side] = await client.categoryHistory(
              source.categoryKey,
              source[side].id
            );
          } catch (error) {
            /* GenRank 에서 사라진 항목이면 순위 없음으로 둔다. */
            if (!isNotFound(error)) throw error;
          }
        }

        return buildStageSnapshot({
          stageId,
          source,
          rankings,
          history,
          question: questions.get(source.questionSlug) ?? null,
          fetchedAt: new Date(now()).toISOString(),
        });
      },
    };
  }

  async function refreshOnDemand(
    client: GenRankClient,
    stageId: StageId,
    stored: GenRankStageSnapshot | null
  ): Promise<GenRankStageSnapshot | null> {
    const snapshots = await loadSnapshots();
    const storedWeek = stored?.weekStart ?? null;

    const newestStored =
      [...snapshots.values()]
        .map((item) => item.weekStart)
        .sort()
        .at(-1) ?? null;

    /* 새 주간이 나올 때가 얼마나 지났는지. 받아 둔 것이 전혀 없으면 0 */
    const overdueMs =
      newestStored === null
        ? 0
        : now() - (weekStartMs(newestStored) + NEXT_EDITION_DELAY_MS);

    /* 다른 스테이지가 이미 더 새로운 주간을 받아 왔다면 그 주간으로 맞춘다.
       아니면 GenRank 에 새 주간이 나왔는지 묻는다. */
    const target =
      newestStored !== null && (storedWeek === null || newestStored > storedWeek)
        ? newestStored
        : await latestWeek(client, {
            force: false,
            intervalMs: weekCheckIntervalMs(overdueMs),
          });

    if (target === null) return null;
    if (storedWeek !== null && target <= storedWeek) return null;

    /* 여러 서버가 같은 스테이지를 동시에 받아 오지 않게 한다.
       실패하면 STAGE_RETRY_MS 뒤에 다시 시도하되, 같은 주간은 하루에 정해진 횟수까지만 한다. */
    const bucket = `genrank:stage:${stageId}:${target}`;

    const claimed =
      (await repo.takeQuota(bucket, 1, STAGE_RETRY_MS)) &&
      (await repo.takeQuota(
        `${bucket}:tries`,
        STAGE_TRIES,
        STAGE_TRIES_WINDOW_MS
      ));

    if (!claimed) return null;

    const fetcher = createFetcher(client, target);

    /* 화면이 기다리는 중이므로 질문 결과와 순위표를 함께 읽는다. */
    await Promise.all([
      fetcher.loadQuestions([stageId]),
      fetcher.loadTable(stageId),
    ]);

    const snapshot = await fetcher.build(stageId);

    await store(snapshot);

    console.info(
      `[genrank] 스테이지 ${stageId} 데이터를 받아 왔습니다. 기준 주 ${snapshot.weekStart}`
    );

    return snapshot;
  }

  async function getStageSnapshot(
    stageId: StageId
  ): Promise<GenRankStageSnapshot | null> {
    let stored: GenRankStageSnapshot | null;

    try {
      stored = (await loadSnapshots()).get(stageId) ?? null;
    } catch (error) {
      warn("보관한 데이터를 읽지 못했습니다.", error);

      return null;
    }

    if (!isDue(stored)) return stored;

    const client = getClient();

    if (!client || now() < blockedUntil) return stored;

    let running = refreshing.get(stageId);

    if (!running) {
      running = refreshOnDemand(client, stageId, stored)
        .catch((error: unknown) => {
          noteFailure(error);
          warn(`스테이지 ${stageId} 데이터를 받아 오지 못했습니다.`, error);

          return null;
        })
        .finally(() => {
          refreshing.delete(stageId);
        });

      refreshing.set(stageId, running);
    }

    return (await withTimeout(running, ON_DEMAND_WAIT_MS)) ?? stored;
  }

  async function sync(
    options: { force?: boolean } = {}
  ): Promise<GenRankSyncReport> {
    const force = options.force === true;
    const client = getClient();

    if (!client) {
      return { configured: false, latestWeek: null, stages: [], quota: null };
    }

    /* GenRank 가 기다리라고 한 동안에는 정기 갱신도 부르지 않는다. */
    const blockedMs = blockedUntil - now();

    if (blockedMs > 0) {
      return {
        configured: true,
        latestWeek: null,
        stages: [],
        quota: client.quota(),
        error: `GenRank 호출을 잠시 멈춘 상태입니다. ${Math.ceil(
          blockedMs / 1000
        )}초 뒤에 다시 시도하세요.`,
      };
    }

    const startedAt = now();

    let latest: string | null;

    try {
      latest = await latestWeek(client, {
        force: true,
        intervalMs: WEEK_CHECK_MIN_MS,
      });
    } catch (error) {
      noteFailure(error);

      return {
        configured: true,
        latestWeek: null,
        stages: [],
        quota: client.quota(),
        error: describe(error),
      };
    }

    if (latest === null) {
      return {
        configured: true,
        latestWeek: null,
        stages: [],
        quota: client.quota(),
        error: "측정이 끝난 주간이 없습니다.",
      };
    }

    /* 다른 서버가 저장한 것까지 반영해 다시 읽는다. */
    memo = null;

    const before = await loadSnapshots();
    const statuses = new Map<StageId, GenRankSyncStatus>();
    const errors = new Map<StageId, string>();

    const due = GENRANK_STAGE_IDS.filter((stageId) => {
      const week = before.get(stageId)?.weekStart;
      const outdated = force || week === undefined || week < latest;

      if (!outdated) statuses.set(stageId, "current");

      return outdated;
    });

    /* 질문 하나와 순위표 하나씩은 읽을 수 있는 만큼만 이번에 받는다. */
    const quota = client.quota();

    const affordable = [quota?.dayRemaining, quota?.monthRemaining].reduce<number>(
      (count, remaining) =>
        remaining == null ? count : Math.min(count, Math.floor(remaining / 2)),
      due.length
    );

    const batch = due.slice(0, affordable);

    for (const stageId of due.slice(affordable)) statuses.set(stageId, "pending");

    const fetcher = createFetcher(client, latest);

    let stopped = false;

    if (batch.length > 0) {
      try {
        await fetcher.loadQuestions(batch);
      } catch (error) {
        /* 질문 결과 없이 저장하면 이 주간이 반쪽으로 남으므로 전부 다음으로 미룬다. */
        noteFailure(error);

        for (const stageId of batch) {
          statuses.set(stageId, "failed");
          errors.set(stageId, describe(error));
        }

        stopped = true;
      }
    }

    for (const stageId of stopped ? [] : batch) {
      const outOfTime = now() - startedAt > SYNC_BUDGET_MS;
      const need = fetcher.callsNeeded(stageId);

      const outOfQuota =
        need > 0 && !hasRoom(client.quota(), need + SYNC_RESERVE);

      if (stopped || outOfTime || outOfQuota) {
        stopped = true;
        statuses.set(stageId, "pending");

        continue;
      }

      try {
        await store(await fetcher.build(stageId));

        statuses.set(stageId, "updated");
      } catch (error) {
        noteFailure(error);
        statuses.set(stageId, "failed");
        errors.set(stageId, describe(error));

        /* 한도를 넘었거나 키가 거부되면 더 부르지 않는다. */
        if (isRefused(error)) stopped = true;
      }
    }

    const after = await loadSnapshots();

    return {
      configured: true,
      latestWeek: latest,
      stages: GENRANK_STAGE_IDS.map((stageId) => {
        const error = errors.get(stageId);

        return {
          stageId,
          status: statuses.get(stageId) ?? "pending",
          weekStart: after.get(stageId)?.weekStart ?? null,
          ...(error ? { error } : {}),
        };
      }),
      quota: client.quota(),
    };
  }

  return { getStageSnapshot, listStoredSnapshots, sync };
}

/* ========================================
   기본 서비스

   라우트마다 모듈이 따로 로드되어도 기억해 둔 값과 진행 중인 요청을
   함께 쓰도록 globalThis 에 보관한다.
======================================== */

const SERVICE_KEY = Symbol.for("ntr.genRankService");
const CLIENT_KEY = Symbol.for("ntr.genRankClient");

type GlobalWithGenRank = typeof globalThis & {
  [SERVICE_KEY]?: GenRankService;
  [CLIENT_KEY]?: { apiKey: string; baseUrl: string; client: GenRankClient };
};

function defaultClient(): GenRankClient | null {
  const config = getGenRankConfig();

  if (!config) return null;

  const scope = globalThis as GlobalWithGenRank;
  const cached = scope[CLIENT_KEY];

  if (
    cached &&
    cached.apiKey === config.apiKey &&
    cached.baseUrl === config.baseUrl
  ) {
    return cached.client;
  }

  const client = createGenRankClient(config);

  scope[CLIENT_KEY] = {
    apiKey: config.apiKey,
    baseUrl: config.baseUrl,
    client,
  };

  return client;
}

export function getGenRankService(): GenRankService {
  const scope = globalThis as GlobalWithGenRank;

  scope[SERVICE_KEY] ??= createGenRankService({
    repo: getGameRepository(),
    getClient: defaultClient,
    now: Date.now,
  });

  return scope[SERVICE_KEY];
}
