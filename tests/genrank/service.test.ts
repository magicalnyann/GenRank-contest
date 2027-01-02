import { beforeEach, describe, expect, it, vi } from "vitest";

import { GenRankError } from "@/lib/genrank/client";
import { createGenRankService } from "@/lib/genrank/service";
import { GENRANK_STAGE_SOURCES } from "@/lib/genrank/stages";
import { MemoryGameRepository } from "@/lib/server/repository/memory";

import {
  FakeGenRank,
  NEXT_WEEK,
  PREVIOUS_WEEK,
  quotaOf,
  rateLimited,
  stage5Snapshot,
  WEEK,
  weekStartMs,
} from "../helpers/genrank";

import type { GenRankService } from "@/lib/genrank/service";
import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { StageId } from "@/types/game";

/* ========================================
   GenRank 데이터 서비스

   언제 GenRank 를 부르고 언제 보관한 값을 쓰는지 확인한다.
   GenRank 는 가짜 클라이언트, 저장소는 메모리다.
======================================== */

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/* 2026-12-23 수요일 12:00 (한국 시간). WEEK(12-20 일요일) 주간의 한가운데다. */
const WEDNESDAY = weekStartMs(WEEK) + 3 * DAY + 12 * HOUR;

/* 다음 주간(12-27)의 측정이 끝났을 무렵: 일요일 03:00 */
const NEXT_SUNDAY = weekStartMs(NEXT_WEEK) + 3 * HOUR;

interface Harness {
  service: GenRankService;
  repo: MemoryGameRepository;
  genrank: FakeGenRank;
  setTime(ms: number): void;
  advance(ms: number): void;
  now(): number;

  /* 같은 저장소를 쓰는 다른 서버 인스턴스 */
  otherServer(): GenRankService;

  setConfigured(value: boolean): void;
}

function createHarness(at = WEDNESDAY): Harness {
  let time = at;
  let configured = true;

  const now = () => time;
  const repo = new MemoryGameRepository(now);
  const genrank = new FakeGenRank();

  const create = () =>
    createGenRankService({
      repo,
      getClient: () => (configured ? genrank : null),
      now,
    });

  return {
    service: create(),
    repo,
    genrank,
    now,
    setTime(ms) {
      time = ms;
    },
    advance(ms) {
      time += ms;
    },
    otherServer: create,
    setConfigured(value) {
      configured = value;
    },
  };
}

async function weekOf(
  repo: MemoryGameRepository,
  stageId: StageId
): Promise<string | null> {
  const snapshots = await repo.listGenRankSnapshots();

  return snapshots.find((item) => item.stageId === stageId)?.weekStart ?? null;
}

const statusesOf = (report: Awaited<ReturnType<GenRankService["sync"]>>) =>
  report.stages.map((stage) => stage.status);

let h: Harness;

beforeEach(() => {
  h = createHarness();

  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
});

describe("처음 받아 오기", () => {
  it("보관한 데이터가 없으면 그 스테이지만 받아 와 보관한다", async () => {
    const snapshot = await h.service.getStageSnapshot(5);

    expect(snapshot).toEqual({
      ...stage5Snapshot(),
      fetchedAt: new Date(WEDNESDAY).toISOString(),
    });

    expect(h.genrank.calls).toEqual([
      "runs",
      "questions:electronics-gaming-best-general-2",
      `rankings:products-electronics-gaming:${WEEK}`,
    ]);

    expect(await h.repo.listGenRankSnapshots()).toEqual([snapshot]);
  });

  it("보관한 것만 읽을 때는 GenRank 를 부르지 않는다", async () => {
    expect((await h.service.listStoredSnapshots()).size).toBe(0);

    const snapshot = await h.service.getStageSnapshot(5);

    h.genrank.calls.length = 0;

    /* 새 주간이 나올 때가 지났어도 마찬가지다. */
    h.setTime(NEXT_SUNDAY);

    expect([...(await h.service.listStoredSnapshots())]).toEqual([[5, snapshot]]);
    expect(h.genrank.calls).toEqual([]);
  });

  it("한 번 받은 주간은 다시 받지 않는다", async () => {
    await h.service.getStageSnapshot(5);

    h.genrank.calls.length = 0;

    for (let hour = 0; hour < 48; hour += 1) {
      h.advance(HOUR);

      expect((await h.service.getStageSnapshot(5))?.weekStart).toBe(WEEK);
    }

    expect(h.genrank.calls).toEqual([]);
  });

  it("다른 스테이지를 열면 이미 아는 주간으로 바로 받아 온다", async () => {
    await h.service.getStageSnapshot(5);

    h.genrank.calls.length = 0;

    const snapshot = await h.service.getStageSnapshot(2);

    expect(snapshot?.current).toMatchObject({ name: "BBQ", rank: 5 });
    expect(snapshot?.target).toMatchObject({ name: "페리카나", rank: 39 });

    /* 새 주간이 나왔는지는 다시 묻지 않는다. */
    expect(h.genrank.calls).toEqual([
      "questions:restaurant-brands-best-general",
      `rankings:services-restaurant-brands:${WEEK}`,
    ]);
  });

  it("같은 스테이지 요청이 동시에 와도 한 번만 받아 온다", async () => {
    const results = await Promise.all([
      h.service.getStageSnapshot(5),
      h.service.getStageSnapshot(5),
      h.service.getStageSnapshot(5),
    ]);

    expect(results.map((item) => item?.weekStart)).toEqual([WEEK, WEEK, WEEK]);
    expect(h.genrank.calls).toHaveLength(3);
  });

  it("순위표 첫 장에 없는 항목은 기록에서 순위를 읽는다", async () => {
    const { target } = GENRANK_STAGE_SOURCES[5];

    h.genrank.hidden.add(target.id);

    const snapshot = await h.service.getStageSnapshot(5);

    expect(snapshot?.target).toMatchObject({ rank: 50, score: 9.0206 });
    expect(h.genrank.calls.at(-1)).toBe(
      `history:products-electronics-gaming:${target.id}`
    );
  });

  it("GenRank 에서 사라진 항목은 순위 없음으로 둔다", async () => {
    const { target } = GENRANK_STAGE_SOURCES[5];

    h.genrank.hidden.add(target.id);
    h.genrank.gone.add(target.id);

    const snapshot = await h.service.getStageSnapshot(5);

    expect(snapshot?.current.rank).toBe(8);
    expect(snapshot?.target).toMatchObject({ rank: null, score: null });
  });

  it("측정이 끝난 주간이 아직 없으면 받아 오지 않는다", async () => {
    h.genrank.latestWeek = null;

    expect(await h.service.getStageSnapshot(5)).toBeNull();
    expect(h.genrank.calls).toEqual(["runs"]);
  });
});

describe("키가 없을 때", () => {
  it("GenRank 를 부르지 않고 null 을 돌려준다", async () => {
    h.setConfigured(false);

    expect(await h.service.getStageSnapshot(5)).toBeNull();
    expect(h.genrank.calls).toEqual([]);
  });

  it("보관한 데이터가 있으면 그것을 쓴다", async () => {
    await h.repo.saveGenRankSnapshot(stage5Snapshot());

    h.setConfigured(false);
    h.setTime(NEXT_SUNDAY + 30 * DAY);

    expect((await h.service.getStageSnapshot(5))?.weekStart).toBe(WEEK);
    expect(h.genrank.calls).toEqual([]);
  });
});

describe("새 주간", () => {
  beforeEach(async () => {
    await h.service.getStageSnapshot(5);

    h.genrank.calls.length = 0;
  });

  it("다음 일요일 01:30 전에는 새 주간을 찾지 않는다", async () => {
    h.setTime(weekStartMs(NEXT_WEEK) + 89 * MINUTE);
    h.genrank.latestWeek = NEXT_WEEK;

    expect((await h.service.getStageSnapshot(5))?.weekStart).toBe(WEEK);
    expect(h.genrank.calls).toEqual([]);
  });

  it("새 주간이 나왔으면 받아 온다", async () => {
    h.setTime(NEXT_SUNDAY);
    h.genrank.latestWeek = NEXT_WEEK;

    const snapshot = await h.service.getStageSnapshot(5);

    expect(snapshot).toMatchObject({
      weekStart: NEXT_WEEK,
      current: { rank: 9, previousRank: 8 },
    });

    expect(h.genrank.calls).toEqual([
      "runs",
      "questions:electronics-gaming-best-general-2",
      `rankings:products-electronics-gaming:${NEXT_WEEK}`,
    ]);

    expect(await weekOf(h.repo, 5)).toBe(NEXT_WEEK);
  });

  it("측정이 늦어지면 10분에 한 번만 다시 묻는다", async () => {
    h.setTime(NEXT_SUNDAY);

    /* 아직 지난 주간이 가장 최근이다. */
    for (let minute = 0; minute < 30; minute += 1) {
      expect((await h.service.getStageSnapshot(5))?.weekStart).toBe(WEEK);

      h.advance(MINUTE);
    }

    expect(h.genrank.calls).toEqual(["runs", "runs", "runs"]);

    h.genrank.latestWeek = NEXT_WEEK;
    h.advance(10 * MINUTE);

    expect((await h.service.getStageSnapshot(5))?.weekStart).toBe(NEXT_WEEK);
  });

  it("서버가 여러 대여도 새 주간 확인은 10분에 한 번이다", async () => {
    h.setTime(NEXT_SUNDAY);

    const servers = [h.service, h.otherServer(), h.otherServer()];

    for (let minute = 0; minute < 10; minute += 1) {
      for (const server of servers) {
        expect((await server.getStageSnapshot(5))?.weekStart).toBe(WEEK);
      }

      h.advance(MINUTE);
    }

    expect(h.genrank.calls).toEqual(["runs"]);
  });

  it("새 주간이 오래 늦어질수록 드물게 묻는다", async () => {
    /* 새 주간이 나올 때(일요일 01:30)부터 이틀 동안 1분마다 화면 요청이 온다. */
    const due = weekStartMs(NEXT_WEEK) + 90 * MINUTE;
    const askedAt: number[] = [];

    h.genrank.before = (call) => {
      if (call === "runs") askedAt.push((h.now() - due) / MINUTE);
    };

    for (let minute = 0; minute < 2 * 24 * 60; minute += 1) {
      h.setTime(due + minute * MINUTE);

      expect((await h.service.getStageSnapshot(5))?.weekStart).toBe(WEEK);
    }

    const between = (from: number, to: number) =>
      askedAt.filter((at) => at >= from * 60 && at < to * 60).length;

    /* 처음 3시간은 10분마다, 하루가 지나기 전에는 1시간마다, 그 뒤로는 6시간마다 */
    expect(between(0, 3)).toBe(18);
    expect(between(3, 24)).toBe(21);
    expect(between(24, 48)).toBe(4);
    expect(h.genrank.calls.every((call) => call === "runs")).toBe(true);
    /* 화면 요청 2,880번을 흉내 내느라 컴퓨터가 바쁘면 기본 제한 5초를 넘긴다. */
  }, 20_000);

  it("다른 서버가 받아 온 새 주간을 1분 안에 따라간다", async () => {
    h.setTime(NEXT_SUNDAY);

    /* 이 서버는 방금 확인했고 아직 지난 주간이었다. */
    await h.service.getStageSnapshot(5);

    const other = h.otherServer();

    h.genrank.latestWeek = NEXT_WEEK;
    h.advance(10 * MINUTE);

    expect((await other.getStageSnapshot(5))?.weekStart).toBe(NEXT_WEEK);

    h.genrank.calls.length = 0;
    h.advance(MINUTE);

    expect((await h.service.getStageSnapshot(5))?.weekStart).toBe(NEXT_WEEK);
    expect(h.genrank.calls).toEqual([]);
  });

  it("다른 스테이지가 먼저 받은 새 주간으로 맞춘다", async () => {
    await h.service.getStageSnapshot(2);

    h.setTime(NEXT_SUNDAY);
    h.genrank.latestWeek = NEXT_WEEK;

    await h.service.getStageSnapshot(5);

    h.genrank.calls.length = 0;
    h.advance(MINUTE);

    expect((await h.service.getStageSnapshot(2))?.weekStart).toBe(NEXT_WEEK);
    expect(h.genrank.calls).toEqual([
      "questions:restaurant-brands-best-general",
      `rankings:services-restaurant-brands:${NEXT_WEEK}`,
    ]);
  });
});

describe("실패했을 때", () => {
  function failOn(prefix: string, error: Error) {
    h.genrank.before = (call) => {
      if (call.startsWith(prefix)) throw error;
    };
  }

  const serverError = new GenRankError({
    kind: "http",
    status: 503,
    code: "UNAVAILABLE",
    message: "GenRank: 503 UNAVAILABLE",
  });

  it("받아 오지 못하면 null 을 돌려주고 오류를 던지지 않는다", async () => {
    failOn("rankings", serverError);

    expect(await h.service.getStageSnapshot(5)).toBeNull();
    expect(await h.repo.listGenRankSnapshots()).toEqual([]);
  });

  it("측정 질문을 읽지 못하면 반쪽짜리를 보관하지 않는다", async () => {
    failOn("questions", serverError);

    expect(await h.service.getStageSnapshot(5)).toBeNull();
    expect(await h.repo.listGenRankSnapshots()).toEqual([]);
  });

  it("질문 결과와 순위표는 함께 요청한다", async () => {
    const started: string[] = [];
    let release = () => {};

    h.genrank.before = (call) => {
      started.push(call);

      /* 질문 결과가 늦게 오는 동안 순위표 요청이 이미 나가 있어야 한다. */
      return call.startsWith("questions")
        ? new Promise<void>((resolve) => {
            release = resolve;
          })
        : undefined;
    };

    const pending = h.service.getStageSnapshot(5);

    /* 컴퓨터가 바쁘면 기본 제한 1초를 넘길 수 있다. */
    await vi.waitFor(
      () =>
        expect(started).toEqual([
          "runs",
          "questions:electronics-gaming-best-general-2",
          `rankings:products-electronics-gaming:${WEEK}`,
        ]),
      { timeout: 4_000 }
    );

    release();

    expect((await pending)?.question?.text).toBe(
      "가족이 같이 하기 좋은 게임기 추천해 줘"
    );
  });

  it("실패한 스테이지는 5분 뒤에 다시 시도한다", async () => {
    failOn("rankings", serverError);

    await h.service.getStageSnapshot(5);

    h.genrank.before = () => {};
    h.genrank.calls.length = 0;

    for (let minute = 1; minute < 5; minute += 1) {
      h.advance(MINUTE);

      expect(await h.service.getStageSnapshot(5)).toBeNull();
    }

    expect(h.genrank.calls).toEqual([]);

    h.advance(MINUTE);

    expect((await h.service.getStageSnapshot(5))?.weekStart).toBe(WEEK);
  });

  it("새 주간을 받지 못하면 가지고 있던 주간을 계속 쓴다", async () => {
    await h.service.getStageSnapshot(5);

    h.setTime(NEXT_SUNDAY);
    h.genrank.latestWeek = NEXT_WEEK;

    failOn("rankings", serverError);

    expect((await h.service.getStageSnapshot(5))?.weekStart).toBe(WEEK);
    expect(await weekOf(h.repo, 5)).toBe(WEEK);
  });

  it("같은 주간은 하루에 세 번까지만 다시 시도한다", async () => {
    failOn("rankings", serverError);

    const start = h.now();

    for (let minute = 0; minute < 24 * 60; minute += 1) {
      h.setTime(start + minute * MINUTE);

      expect(await h.service.getStageSnapshot(5)).toBeNull();
    }

    expect(h.genrank.countOf("questions")).toBe(3);
    expect(h.genrank.countOf("rankings")).toBe(3);

    /* 다음 날에는 다시 시도한다. */
    h.setTime(start + 24 * HOUR);

    expect(await h.service.getStageSnapshot(5)).toBeNull();
    expect(h.genrank.countOf("rankings")).toBe(4);

    /* 정기 갱신은 이 상한과 상관없이 받아 온다. */
    h.genrank.before = () => {};

    const report = await h.service.sync();

    expect(report.stages[4]).toMatchObject({ stageId: 5, status: "updated" });
    expect((await h.service.getStageSnapshot(5))?.weekStart).toBe(WEEK);
  });

  it("GenRank 가 계속 응답하지 않아도 새 주간 확인은 하루 48번을 넘지 않는다", async () => {
    failOn("runs", serverError);

    const start = h.now();

    for (let minute = 0; minute < 24 * 60; minute += 1) {
      h.setTime(start + minute * MINUTE);

      expect(await h.service.getStageSnapshot(5)).toBeNull();
    }

    expect(h.genrank.calls).toHaveLength(48);
  });

  it("키가 거부되면 한 시간 동안 부르지 않는다", async () => {
    failOn(
      "runs",
      new GenRankError({
        kind: "http",
        status: 401,
        code: "UNAUTHORIZED",
        message: "GenRank: 401 UNAUTHORIZED",
      })
    );

    for (let minute = 0; minute < 60; minute += 1) {
      expect(await h.service.getStageSnapshot(5)).toBeNull();
      expect(await h.service.getStageSnapshot(2)).toBeNull();

      h.advance(MINUTE);
    }

    expect(h.genrank.calls).toEqual(["runs"]);

    expect(await h.service.getStageSnapshot(5)).toBeNull();
    expect(h.genrank.calls).toEqual(["runs", "runs"]);
  });

  it("한도를 넘으면 GenRank 가 말한 시간만큼 부르지 않는다", async () => {
    failOn("runs", rateLimited(30 * MINUTE));

    expect(await h.service.getStageSnapshot(5)).toBeNull();

    h.genrank.before = () => {};
    h.genrank.calls.length = 0;

    h.advance(29 * MINUTE);

    expect(await h.service.getStageSnapshot(5)).toBeNull();
    expect(await h.service.getStageSnapshot(2)).toBeNull();
    expect(h.genrank.calls).toEqual([]);

    h.advance(MINUTE);

    expect((await h.service.getStageSnapshot(5))?.weekStart).toBe(WEEK);
  });

  it("저장소를 읽지 못하면 null 을 돌려준다", async () => {
    vi.spyOn(h.repo, "listGenRankSnapshots").mockRejectedValue(
      new Error("DB 연결 실패")
    );

    expect(await h.service.getStageSnapshot(5)).toBeNull();
    expect(h.genrank.calls).toEqual([]);
  });

  it("응답이 너무 늦으면 기다리지 않고 가진 것을 돌려준다", async () => {
    vi.useFakeTimers();

    try {
      let release = () => {};

      h.genrank.before = (call) =>
        call.startsWith("rankings")
          ? new Promise<void>((resolve) => {
              release = resolve;
            })
          : undefined;

      const pending = h.service.getStageSnapshot(5);

      await vi.advanceTimersByTimeAsync(8_000);

      expect(await pending).toBeNull();

      /* 늦게 도착한 응답은 보관해 두고 다음 요청부터 쓴다. */
      release();
      await vi.advanceTimersByTimeAsync(0);

      expect(await weekOf(h.repo, 5)).toBe(WEEK);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("정기 갱신", () => {
  it("요청 8번으로 전 스테이지를 받아 온다", async () => {
    const report = await h.service.sync();

    expect(report.configured).toBe(true);
    expect(report.latestWeek).toBe(WEEK);
    expect(report.error).toBeUndefined();
    expect(report.stages).toEqual(
      [1, 2, 3, 4, 5, 6, 7].map((stageId) => ({
        stageId,
        status: "updated",
        weekStart: WEEK,
      }))
    );

    /* 새 주간 확인 1 + 측정 질문 묶음 1 + 카테고리 순위표 6 (2·3 스테이지는 같은 카테고리) */
    expect(h.genrank.calls).toEqual([
      "runs",
      "questions:instant-noodles-ready-meals-ko,restaurant-brands-best-general," +
        "restaurant-brands-best-general-4,fashion-bags-best-general," +
        "electronics-gaming-best-general-2,smartphones-available-today-ko," +
        "orgs-sports-best-general",
      `rankings:products-food-instant:${WEEK}`,
      `rankings:services-restaurant-brands:${WEEK}`,
      `rankings:products-fashion-bags:${WEEK}`,
      `rankings:products-electronics-gaming:${WEEK}`,
      `rankings:products-electronics-phones:${WEEK}`,
      `rankings:orgs-sports:${WEEK}`,
    ]);

    expect(await h.repo.listGenRankSnapshots()).toHaveLength(7);

    /* 받아 온 뒤에는 화면 요청이 GenRank 를 부르지 않는다. */
    h.genrank.calls.length = 0;

    expect((await h.service.getStageSnapshot(6))?.target).toMatchObject({
      name: "삼성 갤럭시 S26 울트라",
      rank: 1,
    });
    expect(h.genrank.calls).toEqual([]);
  });

  it("이미 최신이면 새 주간 확인만 한다", async () => {
    await h.service.sync();

    h.genrank.calls.length = 0;
    h.advance(DAY);

    const report = await h.service.sync();

    expect(statusesOf(report)).toEqual(Array(7).fill("current"));
    expect(h.genrank.calls).toEqual(["runs"]);
  });

  it("새 주간이 나오면 전부 다시 받고 이전 주간도 남겨 둔다", async () => {
    await h.service.sync();

    h.setTime(NEXT_SUNDAY);
    h.genrank.latestWeek = NEXT_WEEK;
    h.genrank.calls.length = 0;

    const report = await h.service.sync();

    expect(report.latestWeek).toBe(NEXT_WEEK);
    expect(statusesOf(report)).toEqual(Array(7).fill("updated"));
    expect(report.stages.every((stage) => stage.weekStart === NEXT_WEEK)).toBe(true);
    expect(h.genrank.calls).toHaveLength(8);
  });

  it("뒤처진 스테이지만 받아 온다", async () => {
    await h.repo.saveGenRankSnapshot(stage5Snapshot());
    await h.repo.saveGenRankSnapshot({
      ...stage5Snapshot(),
      stageId: 7,
      weekStart: PREVIOUS_WEEK,
    });

    const report = await h.service.sync();

    expect(statusesOf(report)).toEqual([
      "updated",
      "updated",
      "updated",
      "updated",
      "current",
      "updated",
      "updated",
    ]);
    expect(h.genrank.countOf("rankings:products-electronics-gaming")).toBe(0);
    expect(h.genrank.calls[1]).not.toContain("electronics-gaming-best-general-2");
    expect(await weekOf(h.repo, 7)).toBe(WEEK);
  });

  it("force 이면 최신이어도 다시 받는다", async () => {
    await h.service.sync();

    h.genrank.calls.length = 0;

    const report = await h.service.sync({ force: true });

    expect(statusesOf(report)).toEqual(Array(7).fill("updated"));
    expect(h.genrank.calls).toHaveLength(8);
  });

  it("분당 한도가 얼마 남지 않으면 나머지는 다음으로 미룬다", async () => {
    let remaining = 6;

    h.genrank.before = () => {
      remaining -= 1;
      h.genrank.quotaValue = quotaOf({ minuteLimit: 10, minuteRemaining: remaining });
    };

    const report = await h.service.sync();

    /* 확인 1, 질문 1, 순위표 3 을 쓰고 1 이 남는다. 마지막 하나는 화면 요청 몫으로 남긴다.
       3 스테이지는 2 스테이지가 읽은 순위표를 함께 쓰므로 요청이 더 들지 않는다. */
    expect(statusesOf(report)).toEqual([
      "updated",
      "updated",
      "updated",
      "updated",
      "pending",
      "pending",
      "pending",
    ]);
    expect(report.quota?.minuteRemaining).toBe(1);
    expect(h.genrank.calls).toHaveLength(5);

    /* 미룬 스테이지는 화면 요청이 왔을 때 따로 받아 온다. */
    h.genrank.before = () => {};
    h.genrank.quotaValue = null;

    expect((await h.service.getStageSnapshot(5))?.weekStart).toBe(WEEK);
  });

  it("일요일의 분당 10회 한도 안에서 전 스테이지를 받는다", async () => {
    let remaining = 10;

    h.genrank.before = () => {
      remaining -= 1;
      h.genrank.quotaValue = quotaOf({
        minuteLimit: 10,
        minuteRemaining: remaining,
        dayLimit: 100,
        dayRemaining: 100,
      });
    };

    const report = await h.service.sync();

    expect(statusesOf(report)).toEqual(Array(7).fill("updated"));
    expect(report.quota?.minuteRemaining).toBe(2);
  });

  it("순위표를 이미 읽은 스테이지는 한도가 없어도 마저 만든다", async () => {
    h.genrank.before = (call) => {
      if (call.startsWith("rankings:services-restaurant-brands")) {
        h.genrank.quotaValue = quotaOf({ minuteLimit: 10, minuteRemaining: 0 });
      }
    };

    const report = await h.service.sync();

    /* 2 스테이지가 읽은 순위표로 3 스테이지까지 만들고 멈춘다. */
    expect(statusesOf(report).slice(0, 4)).toEqual([
      "updated",
      "updated",
      "updated",
      "pending",
    ]);
  });

  it("하루 한도가 모자라면 받을 수 있는 만큼만 받는다", async () => {
    h.genrank.before = (call) => {
      if (call === "runs") h.genrank.quotaValue = quotaOf({ dayRemaining: 7 });
    };

    const report = await h.service.sync();

    /* 스테이지 하나에 질문 1 + 순위표 1 로 잡아 3개까지 */
    expect(statusesOf(report)).toEqual([
      "updated",
      "updated",
      "updated",
      "pending",
      "pending",
      "pending",
      "pending",
    ]);
    expect(h.genrank.calls[1]).toBe(
      "questions:instant-noodles-ready-meals-ko,restaurant-brands-best-general," +
        "restaurant-brands-best-general-4"
    );
  });

  it("측정 질문을 읽지 못하면 아무것도 보관하지 않는다", async () => {
    h.genrank.before = (call) => {
      if (call.startsWith("questions")) throw rateLimited();
    };

    const report = await h.service.sync();

    expect(statusesOf(report)).toEqual(Array(7).fill("failed"));
    expect(report.stages[0]?.error).toContain("429");
    expect(h.genrank.countOf("rankings")).toBe(0);
    expect(await h.repo.listGenRankSnapshots()).toEqual([]);
  });

  it("도중에 한도를 넘으면 거기서 멈춘다", async () => {
    h.genrank.before = (call) => {
      if (call.startsWith("rankings:products-fashion-bags")) throw rateLimited();
    };

    const report = await h.service.sync();

    expect(statusesOf(report)).toEqual([
      "updated",
      "updated",
      "updated",
      "failed",
      "pending",
      "pending",
      "pending",
    ]);
    expect(h.genrank.countOf("rankings")).toBe(3);
  });

  it("한 스테이지의 실패가 다른 스테이지를 막지 않는다", async () => {
    h.genrank.before = (call) => {
      if (call.startsWith("rankings:products-fashion-bags")) {
        throw new GenRankError({
          kind: "http",
          status: 404,
          code: "NOT_FOUND",
          message: "GenRank: 404 NOT_FOUND",
        });
      }
    };

    const report = await h.service.sync();

    expect(statusesOf(report)).toEqual([
      "updated",
      "updated",
      "updated",
      "failed",
      "updated",
      "updated",
      "updated",
    ]);
    expect(report.stages[3]).toMatchObject({ weekStart: null, error: expect.stringContaining("404") });
  });

  it("새 주간 확인에 실패하면 오류를 보고한다", async () => {
    h.genrank.before = () => {
      throw rateLimited();
    };

    const report = await h.service.sync();

    expect(report).toMatchObject({
      configured: true,
      latestWeek: null,
      stages: [],
      error: expect.stringContaining("429"),
    });
  });

  it("한도를 넘은 뒤에는 GenRank 가 말한 시간만큼 정기 갱신도 부르지 않는다", async () => {
    h.genrank.before = () => {
      throw rateLimited(30 * MINUTE);
    };

    expect((await h.service.sync()).error).toContain("429");

    h.genrank.before = () => {};
    h.genrank.calls.length = 0;

    h.advance(29 * MINUTE);

    const blocked = await h.service.sync({ force: true });

    expect(blocked).toMatchObject({
      configured: true,
      latestWeek: null,
      stages: [],
      error: expect.stringContaining("60초 뒤"),
    });
    expect(h.genrank.calls).toEqual([]);

    h.advance(MINUTE);

    expect(statusesOf(await h.service.sync())).toEqual(Array(7).fill("updated"));
  });

  it("키가 거부된 뒤 한 시간 동안은 정기 갱신도 부르지 않는다", async () => {
    h.genrank.before = () => {
      throw new GenRankError({
        kind: "http",
        status: 403,
        code: "FORBIDDEN",
        message: "GenRank: 403 FORBIDDEN",
      });
    };

    expect((await h.service.sync()).error).toContain("403");

    h.genrank.before = () => {};
    h.genrank.calls.length = 0;

    h.advance(59 * MINUTE);

    expect((await h.service.sync()).error).toContain("멈춘 상태");
    expect(h.genrank.calls).toEqual([]);

    h.advance(MINUTE);

    expect((await h.service.sync()).latestWeek).toBe(WEEK);
  });

  it("측정이 끝난 주간이 없으면 받아 오지 않는다", async () => {
    h.genrank.latestWeek = null;

    const report = await h.service.sync();

    expect(report.latestWeek).toBeNull();
    expect(report.error).toBeDefined();
    expect(h.genrank.calls).toEqual(["runs"]);
  });

  it("키가 없으면 아무것도 하지 않는다", async () => {
    h.setConfigured(false);

    expect(await h.service.sync()).toEqual({
      configured: false,
      latestWeek: null,
      stages: [],
      quota: null,
    });
    expect(h.genrank.calls).toEqual([]);
  });
});

describe("보관한 값", () => {
  it("형식이 같은 스냅샷을 그대로 돌려준다", async () => {
    const stored: GenRankStageSnapshot = stage5Snapshot();

    await h.repo.saveGenRankSnapshot(stored);

    expect(await h.service.getStageSnapshot(5)).toEqual(stored);
    expect(h.genrank.calls).toEqual([]);
  });

  it("스테이지 매핑이 바뀌면 예전 브랜드의 데이터를 쓰지 않고 다시 받는다", async () => {
    const outdated = stage5Snapshot();

    outdated.target = {
      ...outdated.target,
      entityId: "00000000-0000-4000-8000-000000000005",
      slug: "xbox-series-s",
      name: "Xbox Series S",
      rank: 61,
    };

    await h.repo.saveGenRankSnapshot(outdated);

    const snapshot = await h.service.getStageSnapshot(5);

    expect(snapshot?.target).toMatchObject({ name: "Xbox Series X", rank: 50 });
    expect(h.genrank.calls).toEqual([
      "runs",
      "questions:electronics-gaming-best-general-2",
      `rankings:products-electronics-gaming:${WEEK}`,
    ]);

    /* 같은 주간의 자리에 새 매핑의 데이터가 들어간다. */
    expect(await h.repo.listGenRankSnapshots()).toEqual([snapshot]);
  });

  it("매핑이 바뀐 데이터는 다시 받을 수 없어도 쓰지 않는다", async () => {
    await h.repo.saveGenRankSnapshot({
      ...stage5Snapshot(),
      category: { key: "products-electronics-audio", name: "오디오", total: 120 },
    });

    h.setConfigured(false);

    expect(await h.service.getStageSnapshot(5)).toBeNull();
  });

  it("정기 갱신도 매핑이 바뀐 스테이지를 다시 받는다", async () => {
    await h.service.sync();

    const question = { ...stage5Snapshot().question!, slug: "electronics-gaming-old" };

    await h.repo.saveGenRankSnapshot(stage5Snapshot({ question }));

    h.genrank.calls.length = 0;

    const report = await h.service.sync();

    expect(statusesOf(report)).toEqual([
      "current",
      "current",
      "current",
      "current",
      "updated",
      "current",
      "current",
    ]);
    expect(h.genrank.calls).toEqual([
      "runs",
      "questions:electronics-gaming-best-general-2",
      `rankings:products-electronics-gaming:${WEEK}`,
    ]);
  });

  it("스테이지마다 가장 최근 주간을 돌려준다", async () => {
    await h.repo.saveGenRankSnapshot(stage5Snapshot({ weekStart: PREVIOUS_WEEK }));
    await h.repo.saveGenRankSnapshot(stage5Snapshot());

    expect((await h.service.getStageSnapshot(5))?.weekStart).toBe(WEEK);
  });
});
