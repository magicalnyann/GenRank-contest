import { randomUUID } from "node:crypto";

import { beforeAll, describe, expect, it } from "vitest";

import { createGame } from "@/lib/game/gameEngine";
import { clearBasePoints, clearScore } from "@/lib/game/score";
import { MemoryGameRepository } from "@/lib/server/repository/memory";
import { SupabaseGameRepository } from "@/lib/server/repository/supabase";

import { createLocalSupabase, isLocalDbReady } from "../db/localSupabase";
import { NEXT_WEEK, PREVIOUS_WEEK, stage5Snapshot, WEEK } from "../helpers/genrank";
import { bundleOf } from "../helpers/stage";

import type {
  GameRepository,
  GameSession,
  OutcomeRecord,
  RankingQuery,
  TurnRecord,
} from "@/lib/server/repository";
import type { StageId } from "@/types/game";

/* ========================================
   저장소 공통 동작

   메모리 저장소와 Supabase 저장소가 같은 규칙을 지키는지 확인한다.
   Supabase 쪽은 로컬 테스트 DB 가 떠 있을 때만 실행한다.

     npm run db:test:up     로컬 Postgres + PostgREST 시작, 마이그레이션 적용
     npm run test:db        DB 가 없으면 실패로 처리하며 실행
     npm run db:test:down   정리
======================================== */

const HOUR = 60 * 60 * 1000;

/* 스테이지마다 클리어하면 받는 기본 점수 */
const BASE_POINTS = Object.fromEntries(
  ([1, 2, 3, 4, 5, 6, 7] as const).map((stageId) => [
    stageId,
    clearBasePoints(bundleOf(stageId).stage.difficulty),
  ])
) as Record<StageId, number>;

const dbReady = await isLocalDbReady();

if (process.env.REQUIRE_TEST_DB === "1" && !dbReady) {
  throw new Error(
    "로컬 테스트 DB 에 연결할 수 없습니다. npm run db:test:up 을 먼저 실행하세요."
  );
}

function makeSession(
  userId: string,
  stageId: StageId = 5,
  overrides: Partial<GameSession> = {}
): GameSession {
  /* DB 는 밀리초보다 정밀하게 저장하므로 정수 밀리초면 그대로 돌아온다. */
  const now = Date.now();

  return {
    id: randomUUID(),
    userId,
    stageId,
    state: createGame(bundleOf(stageId).character),
    conversation: [
      { id: "m0", role: "npc", content: "엑박이요…? 풉.", timestamp: now },
    ],
    npc: { message: "엑박이요…? 풉.", emotion: "normal", eventType: "normal" },
    endingNarration: null,
    quiz: null,
    genRank: null,
    createdAt: now,
    lastActivityAt: now,
    expiresAt: now + HOUR,
    finishedAt: null,
    abandoned: false,
    version: 0,
    ...overrides,
  };
}

function makeTurn(turn: number, overrides: Partial<TurnRecord> = {}): TurnRecord {
  return {
    turn,
    playerMessage: `${turn}번째 발언`,
    npcMessage: "그래서요?",
    emotion: "doubt",
    decisionType: "normal",
    persuasionGrade: "neutral",
    tabooId: null,
    rebuttalId: null,
    quizTriggerId: null,
    persuasionBefore: 0,
    persuasionAfter: 3,
    ...overrides,
  };
}

function makeOutcome(overrides: Partial<OutcomeRecord> = {}): OutcomeRecord {
  return {
    outcome: "success",
    endingId: "S05_E01",
    turnsUsed: 5,
    maxTurns: 7,
    finalPersuasion: 100,
    tabooCount: 0,
    quizCorrect: null,
    durationMs: 60_000,
    ...overrides,
  };
}

interface Implementation {
  name: string;
  available: boolean;
  create(): GameRepository;

  /* 다른 테스트 파일이나 이전 실행이 남긴 기록을 지운다. */
  reset(): Promise<void>;
}

const implementations: Implementation[] = [
  {
    name: "메모리",
    available: true,
    create: () => new MemoryGameRepository(),
    reset: async () => {},
  },
  {
    name: "Supabase(로컬 PostgREST)",
    available: dbReady,
    create: () => new SupabaseGameRepository(createLocalSupabase()),
    reset: async () => {
      const client = createLocalSupabase();

      /* users 를 지우면 세션, 대화 기록, 결과, 도감이 함께 지워진다. */
      const users = await client.from("users").delete().not("id", "is", null);
      const counters = await client
        .from("usage_counters")
        .delete()
        .not("bucket", "is", null);

      const snapshots = await client
        .from("genrank_snapshots")
        .delete()
        .not("stage_id", "is", null);

      if (users.error || counters.error || snapshots.error) {
        throw new Error("테스트 DB 를 비우지 못했습니다.", {
          cause: users.error ?? counters.error ?? snapshots.error,
        });
      }
    },
  },
];

describe.each(implementations)("저장소: $name", (implementation) => {
  const suite = implementation.available ? describe : describe.skip;

  suite("공통 동작", () => {
    let repo: GameRepository;

    /* 사용자를 등록하고 세션 하나를 만든다. */
    async function seed(stageId: StageId = 5, userId: string = randomUUID()) {
      await repo.beginPlayer(userId, stageId);

      const session = makeSession(userId, stageId);

      await repo.createSession(session);

      return session;
    }

    /* 끝난 판 하나를 기록한다. */
    async function finish(
      userId: string,
      stageId: StageId,
      outcome: Partial<OutcomeRecord>
    ) {
      const session = await seed(stageId, userId);

      expect(
        await repo.saveSession(session, { outcome: makeOutcome(outcome) })
      ).toBe(true);

      return session;
    }

    beforeAll(async () => {
      await implementation.reset();

      repo = implementation.create();
    });

    describe("세션", () => {
      it("저장한 세션을 그대로 읽는다", async () => {
        const session = await seed();

        expect(await repo.getSession(session.id)).toEqual(session);
      });

      it("없는 세션은 null 이다", async () => {
        expect(await repo.getSession(randomUUID())).toBeNull();
        expect(await repo.getSession("uuid-가-아닌-값")).toBeNull();
      });

      it("같은 ID 로 두 번 만들 수 없다", async () => {
        const session = await seed();

        await expect(repo.createSession(session)).rejects.toThrow();
      });

      it("읽어 온 세션을 고쳐도 저장된 값은 바뀌지 않는다", async () => {
        const session = await seed();
        const loaded = await repo.getSession(session.id);

        loaded!.state.persuasion = 99;
        loaded!.conversation.push({
          id: "m1",
          role: "player",
          content: "몰래 추가",
          timestamp: 0,
        });

        expect(await repo.getSession(session.id)).toEqual(session);
      });

      it("저장할 때마다 version 이 오른다", async () => {
        const session = await seed();

        const next: GameSession = {
          ...session,
          state: { ...session.state, persuasion: 28, currentTurn: 1 },
          npc: { message: "흠.", emotion: "smile", eventType: "normal", voice: "긍정" },
          endingNarration: ["장면 1", "장면 2"],
          lastActivityAt: session.lastActivityAt + 5_000,
          expiresAt: session.expiresAt + 5_000,
        };

        expect(await repo.saveSession(next)).toBe(true);
        expect(await repo.getSession(session.id)).toEqual({ ...next, version: 1 });
      });

      it("다른 요청이 먼저 저장했다면 저장하지 않고 기록도 남기지 않는다", async () => {
        const session = await seed();

        expect(
          await repo.saveSession({
            ...session,
            state: { ...session.state, persuasion: 18 },
          })
        ).toBe(true);

        /* 예전 version 으로 저장을 시도한다. */
        const stale = await repo.saveSession(
          { ...session, state: { ...session.state, persuasion: 50 } },
          {
            tabooId: "S05_T03",
            outcome: makeOutcome(),
            turn: makeTurn(1),
          }
        );

        expect(stale).toBe(false);

        const stored = await repo.getSession(session.id);

        expect(stored?.state.persuasion).toBe(18);
        expect(stored?.version).toBe(1);

        expect(await repo.getProgress(session.userId)).toEqual({
          taboos: [],
          endings: [],
          stages: [],
        });
      });

      it("동시에 저장하면 하나만 성공한다", async () => {
        const session = await seed();

        const results = await Promise.all(
          [10, 20, 30, 40].map((persuasion) =>
            repo.saveSession(
              { ...session, state: { ...session.state, persuasion } },
              { tabooId: "S05_T01" }
            )
          )
        );

        expect(results.filter(Boolean)).toHaveLength(1);

        const progress = await repo.getProgress(session.userId);

        expect(progress.taboos).toEqual([
          expect.objectContaining({ id: "S05_T01", count: 1 }),
        ]);
      });

      it("없는 세션은 저장할 수 없다", async () => {
        expect(await repo.saveSession(makeSession(randomUUID()))).toBe(false);
      });

      it("포기한 판과 끝난 판의 상태를 보존한다", async () => {
        const session = await seed();
        const finishedAt = session.createdAt + 30_000;

        await repo.saveSession({ ...session, abandoned: true, finishedAt });

        expect(await repo.getSession(session.id)).toMatchObject({
          abandoned: true,
          finishedAt,
          version: 1,
        });
      });
    });

    describe("사용자 기록", () => {
      it("처음 온 사용자는 기록이 없다", async () => {
        const userId = randomUUID();

        expect(await repo.beginPlayer(userId, 5)).toEqual({
          discoveredTabooIds: [],
          previousAttempts: 0,
        });

        /* 다시 불러도 같다. */
        expect(await repo.beginPlayer(userId, 5)).toEqual({
          discoveredTabooIds: [],
          previousAttempts: 0,
        });

        expect(await repo.getProgress(userId)).toEqual({
          taboos: [],
          endings: [],
          stages: [],
        });
      });

      it("스테이지별 도전 횟수와 발견한 역린을 돌려준다", async () => {
        const userId = randomUUID();
        const first = await seed(5, userId);

        await seed(5, userId);
        await seed(3, userId);

        expect(await repo.saveSession(first, { tabooId: "S05_T03" })).toBe(true);

        expect(await repo.beginPlayer(userId, 5)).toEqual({
          discoveredTabooIds: ["S05_T03"],
          previousAttempts: 2,
        });

        /* 발견한 역린은 스테이지와 관계없이 모두 돌려준다. */
        expect(await repo.beginPlayer(userId, 3)).toEqual({
          discoveredTabooIds: ["S05_T03"],
          previousAttempts: 1,
        });

        expect(await repo.beginPlayer(userId, 1)).toMatchObject({
          previousAttempts: 0,
        });
      });

      it("역린은 발동할 때마다 횟수를 세고 처음 발견한 판을 기억한다", async () => {
        const userId = randomUUID();
        const first = await seed(5, userId);
        const second = await seed(5, userId);

        await repo.saveSession(first, { tabooId: "S05_T03" });
        await repo.saveSession({ ...first, version: 1 }, { tabooId: "S05_T04" });
        await repo.saveSession(second, { tabooId: "S05_T03" });

        const { taboos } = await repo.getProgress(userId);

        expect(taboos).toHaveLength(2);

        expect(taboos).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              id: "S05_T03",
              stageId: 5,
              count: 2,
              firstSessionId: first.id,
            }),
            expect.objectContaining({
              id: "S05_T04",
              stageId: 5,
              count: 1,
              firstSessionId: first.id,
            }),
          ])
        );

        for (const taboo of taboos) {
          expect(Math.abs(taboo.firstAt - Date.now())).toBeLessThan(60_000);
        }
      });

      it("턴 기록은 같은 턴을 두 번 남기지 않는다", async () => {
        const session = await seed();

        expect(await repo.saveSession(session, { turn: makeTurn(1) })).toBe(true);

        expect(
          await repo.saveSession({ ...session, version: 1 }, { turn: makeTurn(1) })
        ).toBe(true);

        expect(
          await repo.saveSession(
            { ...session, version: 2 },
            {
              turn: makeTurn(2, {
                decisionType: "quiz",
                persuasionGrade: null,
                tabooId: "S05_T06",
                quizTriggerId: "Q01",
              }),
            }
          )
        ).toBe(true);
      });

      it("끝난 판의 결과와 엔딩은 한 번만 기록한다", async () => {
        const userId = randomUUID();
        const session = await seed(5, userId);

        await repo.saveSession(session, {
          outcome: makeOutcome({ turnsUsed: 6 }),
        });

        /* 같은 판의 결과가 다시 들어와도 무시한다. */
        await repo.saveSession(
          { ...session, version: 1 },
          { outcome: makeOutcome({ turnsUsed: 2 }) }
        );

        const other = await seed(5, userId);

        await repo.saveSession(other, {
          outcome: makeOutcome({ turnsUsed: 4 }),
        });

        const failed = await seed(5, userId);

        await repo.saveSession(failed, {
          outcome: makeOutcome({
            outcome: "failure",
            endingId: "S05_E02",
            turnsUsed: 7,
            finalPersuasion: 40,
          }),
        });

        const progress = await repo.getProgress(userId);

        expect(progress.stages).toEqual([
          { stageId: 5, plays: 3, successes: 2, bestTurns: 4 },
        ]);

        expect(progress.endings).toHaveLength(2);
        expect(progress.endings).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              id: "S05_E01",
              stageId: 5,
              count: 2,
              firstSessionId: session.id,
            }),
            expect.objectContaining({
              id: "S05_E02",
              count: 1,
              firstSessionId: failed.id,
            }),
          ])
        );
      });

      it("성공한 적이 없는 스테이지는 최고 기록이 없다", async () => {
        const userId = randomUUID();

        await finish(userId, 2, {
          outcome: "special",
          endingId: "S02_E03",
          turnsUsed: 1,
        });

        expect((await repo.getProgress(userId)).stages).toEqual([
          { stageId: 2, plays: 1, successes: 0, bestTurns: null },
        ]);
      });
    });

    describe("숨은 엔딩", () => {
      const NO_ACTIONS = { catView: 0, stadiumClick: 0 };

      it("처음 온 사용자는 판정에 쓸 기록이 없다", async () => {
        expect(await repo.getEndingFacts(randomUUID(), 5)).toEqual({
          taboos: [],
          endingIds: [],
          wins: [],
          actions: NO_ACTIONS,
        });
      });

      it("밟은 역린, 본 엔딩, 이 스테이지에서 이긴 판을 모아 준다", async () => {
        const userId = randomUUID();
        const before = Date.now();
        const session = await seed(4, userId);

        await repo.saveSession(session, { tabooId: "S04_T01" });
        await repo.saveSession(
          { ...session, version: 1 },
          {
            tabooId: "S04_T01",
            outcome: makeOutcome({ endingId: "S04_E01", tabooCount: 2 }),
          }
        );

        /* 진 판과 다른 스테이지의 판은 wins 에 넣지 않는다. */
        await finish(userId, 4, {
          outcome: "failure",
          endingId: "S04_E02",
          tabooCount: 0,
        });
        await finish(userId, 5, { endingId: "S05_E01" });

        /* 다른 사람의 기록은 섞이지 않는다. */
        await finish(randomUUID(), 4, { endingId: "S04_E01" });

        const facts = await repo.getEndingFacts(userId, 4);

        expect(facts.taboos).toEqual([
          { id: "S04_T01", count: 2, firstAt: expect.any(Number) },
        ]);
        expect([...facts.endingIds].sort()).toEqual([
          "S04_E01",
          "S04_E02",
          "S05_E01",
        ]);
        expect(facts.wins).toEqual([{ tabooCount: 2, at: expect.any(Number) }]);
        expect(facts.actions).toEqual(NO_ACTIONS);

        /* 역린을 찾은 뒤에 이긴 판인지 견주므로 두 시각의 앞뒤가 맞아야 한다. */
        const firstAt = facts.taboos[0]!.firstAt;
        const wonAt = facts.wins[0]!.at;

        expect(wonAt).toBeGreaterThanOrEqual(firstAt);

        for (const at of [firstAt, wonAt]) {
          expect(Math.abs(at - before)).toBeLessThan(60_000);
        }
      });

      it("조건이 되는 행동을 사용자마다 따로 센다", async () => {
        const { userId } = await seed();
        const { userId: other } = await seed();

        await repo.countAction(userId, "catView");
        await Promise.all([
          repo.countAction(userId, "catView"),
          repo.countAction(userId, "catView"),
          repo.countAction(userId, "stadiumClick"),
        ]);
        await repo.countAction(other, "stadiumClick");

        /* 어느 스테이지의 판을 판정하든 같은 횟수다. */
        for (const stageId of [5, 7] as const) {
          expect((await repo.getEndingFacts(userId, stageId)).actions).toEqual({
            catView: 3,
            stadiumClick: 1,
          });
        }

        expect((await repo.getEndingFacts(other, 7)).actions).toEqual({
          catView: 0,
          stadiumClick: 1,
        });
      });

      it("등록되지 않은 사용자의 행동은 세지 않는다", async () => {
        await expect(
          repo.countAction(randomUUID(), "catView")
        ).rejects.toThrow();
      });

      it("성공 엔딩과 함께 열린 숨은 엔딩을 도감에 한 번만 남긴다", async () => {
        const userId = randomUUID();
        const session = await seed(2, userId);

        const outcome = makeOutcome({
          endingId: "S02_E01",
          turnsUsed: 3,
          secretEndings: [
            { id: "stage02_hidden", type: "hidden" },
            { id: "player_normal", type: "player" },
          ],
        });

        await repo.saveSession(session, { outcome });

        /* 같은 판의 결과가 다시 들어와도 무시한다. */
        await repo.saveSession({ ...session, version: 1 }, { outcome });

        const second = await finish(userId, 2, {
          endingId: "S02_E01",
          secretEndings: [{ id: "stage02_hidden", type: "hidden" }],
        });

        expect(second.id).not.toBe(session.id);

        const { endings, stages } = await repo.getProgress(userId);

        expect(endings).toHaveLength(3);
        expect(endings).toEqual(
          expect.arrayContaining(
            [
              { id: "S02_E01", count: 2 },
              { id: "stage02_hidden", count: 2 },
              { id: "player_normal", count: 1 },
            ].map((ending) =>
              expect.objectContaining({
                ...ending,
                stageId: 2,
                firstSessionId: session.id,
              })
            )
          )
        );

        /* 이긴 판의 수에는 들어가지 않는다. */
        expect(stages).toEqual([
          { stageId: 2, plays: 2, successes: 2, bestTurns: 3 },
        ]);
      });
    });

    describe("랭킹과 통계", () => {
      /* 다른 테스트가 쓰지 않는 스테이지로 확인한다. */
      const STAGE: StageId = 6;

      const alice = randomUUID();
      const bob = randomUUID();
      const carol = randomUUID();
      const dave = randomUUID();

      beforeAll(async () => {
        await finish(alice, STAGE, { turnsUsed: 4, durationMs: 90_000 });
        await finish(alice, STAGE, { turnsUsed: 3, durationMs: 120_000 });
        await finish(alice, STAGE, { turnsUsed: 3, durationMs: 150_000 });

        await finish(bob, STAGE, { turnsUsed: 3, durationMs: 60_000 });
        await finish(bob, STAGE, {
          outcome: "failure",
          endingId: "S06_E02",
          turnsUsed: 5,
          finalPersuasion: 20,
        });

        await finish(carol, STAGE, { turnsUsed: 2, durationMs: 300_000 });

        /* 성공한 적이 없는 사용자와 다른 스테이지의 기록은 빠진다. */
        await finish(dave, STAGE, {
          outcome: "special",
          endingId: "S06_E03",
          turnsUsed: 1,
          finalPersuasion: 0,
        });
        await finish(dave, 4, { turnsUsed: 1, durationMs: 1_000 });
      });

      const rank = (options: Partial<RankingQuery> = {}) =>
        repo.getRanking({
          basePoints: BASE_POINTS,
          stageId: STAGE,
          limit: 10,
          userId: null,
          ...options,
        });

      it("스테이지 랭킹은 사용자마다 가장 좋은 성공 기록 하나로 매긴다", async () => {
        const { entries, me, totalPlayers } = await rank();

        expect(entries).toEqual([
          {
            rank: 1,
            userId: carol,
            /* 난이도 5 × 1000 + 7턴 가운데 5턴을 남긴 보너스 714 */
            score: 5714,
            clearedCount: 1,
            turnsUsed: 2,
            durationMs: 300_000,
            achievedAt: expect.any(Number),
            topStageId: STAGE,
          },
          expect.objectContaining({
            rank: 2,
            userId: bob,
            score: 5571,
            turnsUsed: 3,
            durationMs: 60_000,
          }),
          expect.objectContaining({
            rank: 3,
            userId: alice,
            score: 5571,
            turnsUsed: 3,
            durationMs: 120_000,
          }),
        ]);

        expect(me).toBeNull();
        expect(totalPlayers).toBe(3);
        expect(Math.abs(entries[0]!.achievedAt - Date.now())).toBeLessThan(
          60_000
        );
      });

      it("요청한 수만큼만 주되 전체 인원과 내 순위는 그대로 알려 준다", async () => {
        const { entries, me, totalPlayers } = await rank({
          limit: 2,
          userId: alice,
        });

        expect(entries.map((row) => row.userId)).toEqual([carol, bob]);
        expect(me).toMatchObject({ rank: 3, userId: alice, score: 5571 });
        expect(totalPlayers).toBe(3);
      });

      it("성공한 기록이 없는 사용자는 순위가 없다", async () => {
        expect((await rank({ userId: dave })).me).toBeNull();
        expect((await rank({ userId: "not-a-uuid" })).me).toBeNull();
      });

      it("기록이 없는 스테이지는 빈 목록이다", async () => {
        expect(await rank({ stageId: 7, userId: alice })).toEqual({
          entries: [],
          me: null,
          totalPlayers: 0,
        });
      });

      it("전체 랭킹은 스테이지별 최고 점수를 더한다", async () => {
        const erin = randomUUID();
        const frank = randomUUID();

        /* 스테이지 3 에서는 점수가 낮은 기록과 실패한 기록을 쓰지 않는다. */
        await finish(erin, 3, { turnsUsed: 6, maxTurns: 12, durationMs: 9_000 });
        await finish(erin, 3, { turnsUsed: 3, maxTurns: 12, durationMs: 50_000 });
        await finish(erin, 3, {
          outcome: "failure",
          endingId: "S03_E02",
          turnsUsed: 1,
          maxTurns: 12,
        });
        await finish(erin, 5, { turnsUsed: 7, maxTurns: 7, durationMs: 80_000 });
        await finish(erin, 4, { turnsUsed: 4, maxTurns: 10, durationMs: 20_000 });

        await finish(frank, 1, {
          turnsUsed: 18,
          maxTurns: 18,
          durationMs: 70_000,
        });

        const { entries, me, totalPlayers } = await rank({
          stageId: null,
          limit: 100,
          userId: erin,
        });

        expect(me).toEqual({
          rank: expect.any(Number),
          userId: erin,
          /* (3000 + 750) + (4000 + 0) + (4000 + 600) */
          score: 12_350,
          clearedCount: 3,
          turnsUsed: 3 + 7 + 4,
          durationMs: 50_000 + 80_000 + 20_000,
          achievedAt: expect.any(Number),

          /* 4 와 5 는 난이도가 같으므로 번호가 큰 쪽 */
          topStageId: 5,
        });

        expect(entries.find((row) => row.userId === frank)).toMatchObject({
          score: 2000,
          clearedCount: 1,
          topStageId: 1,
        });

        /* 목록은 순위대로이고 점수가 내려가기만 한다. */
        expect(entries.map((row) => row.rank)).toEqual(
          entries.map((_, index) => index + 1)
        );
        expect(entries.map((row) => row.score)).toEqual(
          entries.map((row) => row.score).sort((a, b) => b - a)
        );
        expect(totalPlayers).toBe(entries.length);
      });

      it("남긴 대화 보너스가 score.ts 의 규칙과 같다", async () => {
        /* 반올림이 생기는 비율을 모두 확인한다. */
        for (const maxTurns of [3, 5, 7, 10, 12, 15, 16, 18]) {
          for (let turnsUsed = 1; turnsUsed <= maxTurns; turnsUsed += 1) {
            const userId = randomUUID();

            await finish(userId, 2, { turnsUsed, maxTurns });

            const { me } = await rank({ stageId: 2, userId, limit: 1 });

            expect(me?.score).toBe(
              clearScore({ difficulty: 3, turnsUsed, maxTurns })
            );
          }
        }

      }, 60_000);

      it("스테이지별로 끝난 판을 집계한다", async () => {
        const stats = await repo.getStats();
        const stage = stats.find((row) => row.stageId === STAGE);

        expect(stage).toEqual({
          stageId: STAGE,
          plays: 7,
          successes: 5,
          failures: 1,
          specials: 1,
          /* (4 + 3 + 3 + 3 + 2) / 5 */
          averageSuccessTurns: 3,
        });

        expect(stats.map((row) => row.stageId)).toEqual(
          [...stats.map((row) => row.stageId)].sort((a, b) => a - b)
        );
        expect(stats.find((row) => row.stageId === 7)).toBeUndefined();
      });
    });

    describe("사용량 한도", () => {
      it("한도까지만 허용한다", async () => {
        const bucket = `test:${randomUUID()}`;

        expect(await repo.takeQuota(bucket, 3, HOUR)).toBe(true);
        expect(await repo.takeQuota(bucket, 3, HOUR)).toBe(true);
        expect(await repo.takeQuota(bucket, 3, HOUR)).toBe(true);
        expect(await repo.takeQuota(bucket, 3, HOUR)).toBe(false);
        expect(await repo.takeQuota(bucket, 3, HOUR)).toBe(false);

        /* 다른 bucket 은 따로 센다. */
        expect(await repo.takeQuota(`test:${randomUUID()}`, 3, HOUR)).toBe(true);
      });

      it("한 번에 여러 개를 쓸 수 있고, 넘치면 하나도 쓰지 않는다", async () => {
        const bucket = `test:${randomUUID()}`;

        expect(await repo.takeQuota(bucket, 5, HOUR, 6)).toBe(false);
        expect(await repo.takeQuota(bucket, 5, HOUR, 3)).toBe(true);
        expect(await repo.takeQuota(bucket, 5, HOUR, 3)).toBe(false);
        expect(await repo.takeQuota(bucket, 5, HOUR, 2)).toBe(true);
        expect(await repo.takeQuota(bucket, 5, HOUR, 1)).toBe(false);
      });

      it("동시에 요청해도 한도를 넘지 않는다", async () => {
        const bucket = `test:${randomUUID()}`;

        const results = await Promise.all(
          Array.from({ length: 12 }, () => repo.takeQuota(bucket, 5, HOUR))
        );

        expect(results.filter(Boolean)).toHaveLength(5);
      });

      it("기간이 지나면 다시 0 부터 센다", async () => {
        const bucket = `test:${randomUUID()}`;

        expect(await repo.takeQuota(bucket, 1, 1_000)).toBe(true);
        expect(await repo.takeQuota(bucket, 1, 1_000)).toBe(false);

        await new Promise((resolve) => setTimeout(resolve, 1_200));

        expect(await repo.takeQuota(bucket, 1, 1_000)).toBe(true);
        expect(await repo.takeQuota(bucket, 1, 1_000)).toBe(false);
      });
    });

    describe("GenRank 데이터", () => {
      it("받아 둔 스냅샷이 없으면 빈 목록이다", async () => {
        expect(await repo.listGenRankSnapshots()).toEqual([]);
      });

      it("저장한 스냅샷을 그대로 읽는다", async () => {
        const snapshot = stage5Snapshot();

        await repo.saveGenRankSnapshot(snapshot);

        expect(await repo.listGenRankSnapshots()).toEqual([snapshot]);
      });

      it("스테이지마다 가장 최근 주간 하나씩을 스테이지 순서로 준다", async () => {
        await repo.saveGenRankSnapshot(stage5Snapshot({ weekStart: PREVIOUS_WEEK }));
        await repo.saveGenRankSnapshot(stage5Snapshot({ weekStart: NEXT_WEEK }));
        await repo.saveGenRankSnapshot(
          stage5Snapshot({ stageId: 2, weekStart: PREVIOUS_WEEK })
        );

        expect(
          (await repo.listGenRankSnapshots()).map((item) => [
            item.stageId,
            item.weekStart,
          ])
        ).toEqual([
          [2, PREVIOUS_WEEK],
          [5, NEXT_WEEK],
        ]);
      });

      it("같은 스테이지의 같은 주간을 다시 저장하면 바꿔 넣는다", async () => {
        const updated = stage5Snapshot({
          weekStart: NEXT_WEEK,
          fetchedAt: "2026-12-27T18:00:00.000Z",
          question: null,
        });

        updated.target = { ...updated.target, rank: null, score: null, answers: [] };

        await repo.saveGenRankSnapshot(updated);

        const stored = (await repo.listGenRankSnapshots()).find(
          (item) => item.stageId === 5
        );

        expect(stored).toEqual(updated);
      });

      it("읽어 온 스냅샷을 고쳐도 저장된 값은 바뀌지 않는다", async () => {
        const [first] = await repo.listGenRankSnapshots();

        first!.current.rank = 999;

        expect((await repo.listGenRankSnapshots())[0]?.current.rank).not.toBe(999);
      });

      it("판에 고정한 데이터는 세션과 함께 보관하고, 판을 저장해도 바뀌지 않는다", async () => {
        const userId = randomUUID();

        await repo.beginPlayer(userId, 5);

        const session = makeSession(userId, 5, { genRank: stage5Snapshot() });

        await repo.createSession(session);

        expect((await repo.getSession(session.id))?.genRank).toEqual(
          stage5Snapshot()
        );

        /* 그사이에 새 주간이 저장되어도 이 판의 데이터는 그대로다. */
        await repo.saveGenRankSnapshot(stage5Snapshot({ weekStart: "2027-01-03" }));

        session.state.currentTurn = 1;

        expect(await repo.saveSession(session, { turn: makeTurn(1) })).toBe(true);

        const stored = await repo.getSession(session.id);

        expect(stored?.genRank).toEqual(stage5Snapshot());
        expect(stored?.genRank?.weekStart).toBe(WEEK);
      });
    });

    describe("보관 기간 정리", () => {
      it("오래된 세션만 지우고 결과와 도감은 남긴다", async () => {
        const userId = randomUUID();
        const now = Date.now();

        await repo.beginPlayer(userId, 1);

        const old = makeSession(userId, 1, {
          createdAt: now - 40 * 24 * HOUR,
          lastActivityAt: now - 40 * 24 * HOUR,
          expiresAt: now - 40 * 24 * HOUR + HOUR,
        });

        const recent = makeSession(userId, 1);

        await repo.createSession(old);
        await repo.createSession(recent);

        await repo.saveSession(old, {
          turn: makeTurn(1),
          tabooId: "S01_T01",
          outcome: makeOutcome({ endingId: "S01_E01", turnsUsed: 9, maxTurns: 18 }),
        });

        /* saveSession 이 old 의 활동 시각을 그대로 저장했으므로 정리 대상이다. */
        const removed = await repo.purge(now - 30 * 24 * HOUR);

        expect(removed).toBeGreaterThanOrEqual(1);
        expect(await repo.getSession(old.id)).toBeNull();
        expect(await repo.getSession(recent.id)).toEqual(recent);

        const progress = await repo.getProgress(userId);

        expect(progress.stages).toEqual([
          { stageId: 1, plays: 1, successes: 1, bestTurns: 9 },
        ]);

        /* 지워진 판을 가리키던 참조는 비운다. */
        expect(progress.taboos).toEqual([
          expect.objectContaining({ id: "S01_T01", count: 1, firstSessionId: null }),
        ]);
        expect(progress.endings).toEqual([
          expect.objectContaining({ id: "S01_E01", count: 1, firstSessionId: null }),
        ]);

        const ranking = await repo.getRanking({
          basePoints: BASE_POINTS,
          stageId: 1,
          limit: 10,
          userId,
        });

        expect(ranking.me?.userId).toBe(userId);

        /* 한 번 더 실행해도 지울 것이 없다. */
        expect(await repo.purge(now - 30 * 24 * HOUR)).toBe(0);
      });
    });
  });
});

/* ========================================
   DB 접근 권한

   브라우저에 공개되는 키(anon, authenticated 역할)로는
   어떤 테이블도 읽거나 쓸 수 없어야 한다.
======================================== */

describe.skipIf(!dbReady)("Supabase 접근 권한", () => {
  /* Postgres 오류 코드: insufficient_privilege */
  const PERMISSION_DENIED = "42501";

  const TABLES = [
    "users",
    "game_sessions",
    "dialogue_logs",
    "game_results",
    "user_taboos",
    "user_endings",
    "user_actions",
    "usage_counters",
    "genrank_snapshots",
  ];

  const FUNCTIONS: Array<[string, Record<string, unknown>]> = [
    ["ntr_begin_player", { p_user_id: randomUUID(), p_stage_id: 5 }],
    ["ntr_take_quota", { p_bucket: "x", p_limit: 1, p_ttl_seconds: 60 }],
    ["ntr_save_session", { p_session: { id: randomUUID() }, p_expected_version: 0 }],
    ["ntr_player_progress", { p_user_id: randomUUID() }],
    ["ntr_ending_facts", { p_user_id: randomUUID(), p_stage_id: 5 }],
    ["ntr_count_action", { p_user_id: randomUUID(), p_action: "catView" }],
    ["ntr_score_ranking", { p_base_points: [1, 1, 1, 1, 1, 1, 1], p_stage_id: 5 }],
    ["ntr_stage_stats", {}],
    ["ntr_purge", { p_cutoff: new Date(0).toISOString() }],
    ["ntr_genrank_latest", {}],
  ];

  it.each(["anon", "authenticated"] as const)(
    "%s 역할은 테이블을 읽거나 쓸 수 없다",
    async (role) => {
      const client = createLocalSupabase(role);

      for (const table of TABLES) {
        const read = await client.from(table).select("*").limit(1);

        expect(read.error?.code, `${table} select`).toBe(PERMISSION_DENIED);
        expect(read.data).toBeNull();
      }

      const write = await client.from("users").insert({ id: randomUUID() });

      expect(write.error?.code).toBe(PERMISSION_DENIED);

      const remove = await client
        .from("game_sessions")
        .delete()
        .not("id", "is", null);

      expect(remove.error?.code).toBe(PERMISSION_DENIED);
    }
  );

  it.each(["anon", "authenticated"] as const)(
    "%s 역할은 함수를 실행할 수 없다",
    async (role) => {
      const client = createLocalSupabase(role);

      for (const [name, args] of FUNCTIONS) {
        const { data, error } = await client.rpc(name, args);

        expect(error?.code, name).toBe(PERMISSION_DENIED);
        expect(data).toBeNull();
      }
    }
  );

  it("service_role 은 모두 쓸 수 있다", async () => {
    const client = createLocalSupabase("service_role");

    for (const table of TABLES) {
      const { error } = await client.from(table).select("*").limit(1);

      expect(error, table).toBeNull();
    }

    const { error } = await client.rpc("ntr_stage_stats");

    expect(error).toBeNull();
  });
});

/* ========================================
   DB 에만 있는 기록
======================================== */

describe.skipIf(!dbReady)("Supabase 대화 기록", () => {
  it("턴 기록을 한 번씩 저장하고, 세션을 지우면 함께 지운다", async () => {
    const client = createLocalSupabase();
    const repo = new SupabaseGameRepository(client);
    const userId = randomUUID();
    const now = Date.now();

    await repo.beginPlayer(userId, 5);

    const session = makeSession(userId, 5, {
      lastActivityAt: now - 100 * 24 * HOUR,
    });

    await repo.createSession(session);

    await repo.saveSession(session, {
      turn: makeTurn(1, { playerMessage: "첫 발언", persuasionAfter: 18 }),
    });
    await repo.saveSession(
      { ...session, version: 1 },
      { turn: makeTurn(1, { playerMessage: "같은 턴을 다시 저장" }) }
    );
    await repo.saveSession(
      { ...session, version: 2 },
      {
        turn: makeTurn(2, {
          decisionType: "taboo",
          persuasionGrade: null,
          tabooId: "S05_T03",
          persuasionBefore: 18,
          persuasionAfter: 0,
        }),
        tabooId: "S05_T03",
      }
    );

    const logs = () =>
      client
        .from("dialogue_logs")
        .select(
          "turn, player_message, decision_type, persuasion_grade, taboo_id, persuasion_before, persuasion_after"
        )
        .eq("session_id", session.id)
        .order("turn");

    expect((await logs()).data).toEqual([
      {
        turn: 1,
        player_message: "첫 발언",
        decision_type: "normal",
        persuasion_grade: "neutral",
        taboo_id: null,
        persuasion_before: 0,
        persuasion_after: 18,
      },
      {
        turn: 2,
        player_message: "2번째 발언",
        decision_type: "taboo",
        persuasion_grade: null,
        taboo_id: "S05_T03",
        persuasion_before: 18,
        persuasion_after: 0,
      },
    ]);

    expect(await repo.purge(now - 90 * 24 * HOUR)).toBeGreaterThanOrEqual(1);
    expect((await logs()).data).toEqual([]);

    /* 도감 기록은 남는다. */
    expect((await repo.getProgress(userId)).taboos).toEqual([
      expect.objectContaining({ id: "S05_T03", firstSessionId: null }),
    ]);
  });

  it("저장된 세션의 상태 값을 DB 열에도 반영한다", async () => {
    const client = createLocalSupabase();
    const repo = new SupabaseGameRepository(client);
    const userId = randomUUID();

    await repo.beginPlayer(userId, 5);

    const session = makeSession(userId, 5);

    await repo.createSession(session);

    const status = async () =>
      (
        await client
          .from("game_sessions")
          .select("status, version, finished_at")
          .eq("id", session.id)
          .single()
      ).data;

    expect(await status()).toEqual({
      status: "playing",
      version: 0,
      finished_at: null,
    });

    await repo.saveSession({
      ...session,
      state: { ...session.state, gameStatus: "specialEnding" },
      finishedAt: session.createdAt + 1_000,
    });

    expect(await status()).toMatchObject({ status: "specialEnding", version: 1 });

    await repo.saveSession({ ...session, version: 1, abandoned: true });

    expect(await status()).toMatchObject({ status: "abandoned", version: 2 });
  });
});
