import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isOldWeek } from "@/lib/genrank/format";

import { NEXT_WEEK, snapshotOf, WEEK } from "../helpers/genrank";

import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { StageId } from "@/types/game";

/* ========================================
   미리 만드는 화면의 데이터 읽기

   DB 를 쓰는 서버가 잠깐 읽지 못했을 때 순위 없는 화면을 새로 만들면,
   멀쩡하던 화면이 10분 동안 빈 화면으로 바뀐다. 그러지 않는지 본다.
======================================== */

const listStoredSnapshots =
  vi.fn<() => Promise<Map<StageId, GenRankStageSnapshot>>>();

vi.mock("@/lib/genrank/service", () => ({
  getGenRankService: () => ({ listStoredSnapshots }),
}));

const DOWN = new Error("DB 에 닿지 못함");

/* 기억해 둔 값이 없는 상태로 새로 불러온다. */
function freshWeekly() {
  vi.resetModules();

  return import("@/lib/genrank/weekly");
}

const freshLoadDuel = async () => (await freshWeekly()).loadDuel;

beforeEach(() => {
  listStoredSnapshots.mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function useDatabase(nodeEnv: "production" | "development") {
  vi.stubEnv("NODE_ENV", nodeEnv);
  vi.stubEnv("SUPABASE_URL", "http://127.0.0.1:1");
  vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_test");
}

function useNoDatabase(nodeEnv: "production" | "development") {
  vi.stubEnv("NODE_ENV", nodeEnv);
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_SECRET_KEY", "");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  vi.stubEnv("SUPABASE_API_KEY", "");
}

describe("DB 를 쓰는 공개 서버", () => {
  it("읽지 못하면 빈 화면을 만들지 않고 오류를 낸다", async () => {
    useDatabase("production");
    listStoredSnapshots.mockRejectedValue(DOWN);

    const loadDuel = await freshLoadDuel();

    await expect(loadDuel(1)).rejects.toBe(DOWN);
  });

  it("받아 둔 데이터가 정말 없으면 순위 없이 화면을 연다", async () => {
    useDatabase("production");
    listStoredSnapshots.mockResolvedValue(new Map());

    const loadDuel = await freshLoadDuel();

    expect((await loadDuel(1)).matchup).toBeNull();
  });
});

describe("DB 설정이 없거나 개발할 때", () => {
  it.each([
    ["설정 없이 빌드", () => useNoDatabase("production")],
    ["개발 서버", () => useDatabase("development")],
  ])("%s: 순위 없이 화면을 연다", async (_name, prepare) => {
    prepare();
    listStoredSnapshots.mockRejectedValue(DOWN);

    const loadDuel = await freshLoadDuel();
    const duel = await loadDuel(1);

    expect(duel.matchup).toBeNull();
    expect(duel.isOld).toBe(false);
    expect(duel.opening.message).not.toBe("");
  });
});

describe("대결마다 받은 주가 다를 때", () => {
  it("화면에 크게 적을 주간은 가장 새로운 것으로 삼는다", async () => {
    useDatabase("production");
    listStoredSnapshots.mockResolvedValue(
      new Map([
        [1, { ...snapshotOf(1), weekStart: WEEK }],
        [3, { ...snapshotOf(3), weekStart: NEXT_WEEK }],
        [5, { ...snapshotOf(5), weekStart: WEEK }],
      ])
    );

    const { loadFindings, loadWeek, newestDuel } = await freshWeekly();
    const duels = await loadWeek();

    expect(newestDuel(duels)?.stage.id).toBe(3);
    expect(newestDuel(duels)?.matchup.weekStart).toBe(NEXT_WEEK);
    expect((await loadFindings())?.weekStart).toBe(NEXT_WEEK);
  });

  it("받아 둔 대결이 없으면 null 이다", async () => {
    useDatabase("production");
    listStoredSnapshots.mockResolvedValue(new Map());

    const { loadWeek, newestDuel } = await freshWeekly();

    expect(newestDuel(await loadWeek())).toBeNull();
  });
});

describe("지난 주의 순위인지", () => {
  const at = (time: string) => Date.parse(`${time}+09:00`);

  it("새 주간이 나온 일요일 낮까지는 이번 주로 본다", () => {
    expect(isOldWeek("2026-12-27", at("2027-01-02T23:59:00"))).toBe(false);
    expect(isOldWeek("2026-12-27", at("2027-01-03T11:59:00"))).toBe(false);
  });

  it("그 뒤로도 받지 못했으면 지난 주로 본다", () => {
    expect(isOldWeek("2026-12-27", at("2027-01-03T12:00:00"))).toBe(true);
  });
});
