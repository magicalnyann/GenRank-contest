import { describe, expect, it } from "vitest";

import { PLAYER_ENDINGS } from "@/data/taboos/player";
import { MAX_ALLIES } from "@/lib/game/allies";
import { ALL_ENDINGS, ALL_STAGE_IDS, ALL_TABOOS } from "@/lib/server/characters";
import {
  newPlayerEndings,
  opensHiddenEnding,
  type FinishedGame,
} from "@/lib/server/secretEndings";

import { bundleOf } from "../helpers/stage";

import type { EndingFacts } from "@/lib/server/repository";
import type { EndingType } from "@/types/taboo";

/* ========================================
   숨은 엔딩의 조건
======================================== */

function factsOf(overrides: Partial<EndingFacts> = {}): EndingFacts {
  return {
    taboos: [],
    endingIds: [],
    wins: [],
    actions: { catView: 0, stadiumClick: 0 },
    ...overrides,
  };
}

function gameOf(overrides: Partial<FinishedGame> = {}): FinishedGame {
  return {
    turnsUsed: 6,
    remainingTurns: 2,
    tabooCount: 0,
    allyCount: 1,
    ...overrides,
  };
}

/* 밟은 횟수를 적은 역린. 처음 밟은 시각은 모두 1000 이다. */
const stepped = (counts: Record<string, number>, firstAt = 1000) =>
  Object.entries(counts).map(([id, count]) => ({ id, count, firstAt }));

/* 역린을 밟은 뒤에 이긴 판들 */
const winsAfter = (count: number, tabooCount = 0) =>
  Array.from({ length: count }, (_, index) => ({
    tabooCount,
    at: 2000 + index,
  }));

describe("캐릭터의 히든 엔딩", () => {
  it("STAGE 1: 두 역린을 모두 밟아 본 사람이 이기면 열린다", () => {
    const open = (counts: Record<string, number>) =>
      opensHiddenEnding(1, gameOf(), factsOf({ taboos: stepped(counts) }));

    expect(open({ S01_T04: 1, S01_T05: 1 })).toBe(true);
    expect(open({ S01_T04: 3 })).toBe(false);
    expect(open({})).toBe(false);
  });

  it("STAGE 2: 지원군을 한 곳까지만 부르고 이기면 열린다", () => {
    const open = (allyCount: number, counts = { S02_T01: 1 } as object) =>
      opensHiddenEnding(
        2,
        gameOf({ allyCount }),
        factsOf({ taboos: stepped(counts as Record<string, number>) })
      );

    expect(open(0)).toBe(true);

    /* 지원군이 있는 주에는 한 곳은 불러야 이길 수 있다. */
    expect(open(1)).toBe(true);
    expect(open(MAX_ALLIES)).toBe(false);
    expect(open(1, {})).toBe(false);
  });

  it("STAGE 3: 두 역린을 열 번씩 밟아야 한다", () => {
    const open = (critical: number, instant: number) =>
      opensHiddenEnding(
        3,
        gameOf(),
        factsOf({ taboos: stepped({ S03_T04: critical, S03_T05: instant }) })
      );

    expect(open(10, 10)).toBe(true);
    expect(open(9, 10)).toBe(false);
    expect(open(10, 9)).toBe(false);
  });

  it("STAGE 4: 두 역린을 밟아 본 뒤로 역린 없이 다섯 번 이겨야 한다", () => {
    const taboos = stepped({ S04_T04: 1, S04_T05: 1 });

    const open = (wins: EndingFacts["wins"], tabooCount = 0) =>
      opensHiddenEnding(4, gameOf({ tabooCount }), factsOf({ taboos, wins }));

    /* 지금 이긴 판까지 다섯 번이다. */
    expect(open(winsAfter(4))).toBe(true);
    expect(open(winsAfter(3))).toBe(false);

    /* 역린을 밟고 이긴 판과, 두 역린을 찾기 전에 이긴 판은 세지 않는다. */
    expect(open([...winsAfter(3), ...winsAfter(2, 1)])).toBe(false);
    expect(open([...winsAfter(3), { tabooCount: 0, at: 500 }])).toBe(false);

    /* 이번 판에서 역린을 밟았으면 열리지 않는다. */
    expect(open(winsAfter(10), 1)).toBe(false);

    expect(
      opensHiddenEnding(
        4,
        gameOf(),
        factsOf({ taboos: stepped({ S04_T04: 1 }), wins: winsAfter(10) })
      )
    ).toBe(false);
  });

  it("STAGE 5: 고양이 카드를 444번 보고 마지막 턴에 이겨야 한다", () => {
    const open = (catView: number, remainingTurns: number, found = true) =>
      opensHiddenEnding(
        5,
        gameOf({ remainingTurns }),
        factsOf({
          taboos: found ? stepped({ S05_T07: 1 }) : [],
          actions: { catView, stadiumClick: 0 },
        })
      );

    expect(open(444, 0)).toBe(true);
    expect(open(443, 0)).toBe(false);
    expect(open(444, 1)).toBe(false);
    expect(open(444, 0, false)).toBe(false);
  });

  it("STAGE 6: 세 번 안에 이겨야 한다", () => {
    const open = (turnsUsed: number) =>
      opensHiddenEnding(6, gameOf({ turnsUsed }), factsOf());

    expect(open(3)).toBe(true);
    expect(open(4)).toBe(false);
  });

  it("STAGE 7: 역린을 밟아 본 뒤로 스무 번 이기고 사직구장을 100번 눌러야 한다", () => {
    const open = (wins: number, stadiumClick: number) =>
      opensHiddenEnding(
        7,
        gameOf(),
        factsOf({
          taboos: stepped({ S07_T05: 1 }),
          wins: winsAfter(wins),
          actions: { catView: 0, stadiumClick },
        })
      );

    expect(open(19, 100)).toBe(true);
    expect(open(18, 100)).toBe(false);
    expect(open(19, 99)).toBe(false);
  });

  it("조건에 적힌 역린은 실제로 있는 역린이다", () => {
    const ids = new Set(ALL_TABOOS.map((taboo) => taboo.id));

    for (const id of [
      "S01_T04",
      "S01_T05",
      "S02_T01",
      "S03_T04",
      "S03_T05",
      "S04_T04",
      "S04_T05",
      "S05_T07",
      "S07_T05",
    ]) {
      expect(ids, id).toContain(id);
    }
  });
});

describe("주인공 엔딩", () => {
  const idsOf = (type: EndingType) =>
    ALL_STAGE_IDS.map(
      (stageId) => bundleOf(stageId).character.strategy.endings[type].id
    );

  const opened = (
    facts: Partial<EndingFacts>,
    game: Partial<Parameters<typeof newPlayerEndings>[1]> = {}
  ) =>
    newPlayerEndings(factsOf(facts), { endingIds: [], tabooId: null, ...game });

  const everyTaboo = stepped(
    Object.fromEntries(ALL_TABOOS.map((taboo) => [taboo.id, 1]))
  );

  it("처음 온 사람에게는 열리지 않는다", () => {
    expect(opened({})).toEqual([]);
  });

  it("마지막 상대까지 모두 이긴 판에서 노멀 엔딩이 열린다", () => {
    const [last, ...others] = idsOf("success");

    expect(opened({ endingIds: others })).toEqual([]);
    expect(opened({ endingIds: others }, { endingIds: [last!] })).toEqual([
      "player_normal",
    ]);
  });

  it("역린까지 모두 밟아 봤으면 진 엔딩도 함께 열린다", () => {
    const [last, ...others] = idsOf("success");

    expect(
      opened({ endingIds: others, taboos: everyTaboo }, { endingIds: [last!] })
    ).toEqual(["player_normal", "player_true"]);

    /* 마지막 역린을 이번 판에서 밟았을 때 */
    expect(
      opened(
        { endingIds: idsOf("success"), taboos: everyTaboo.slice(1) },
        { tabooId: everyTaboo[0]!.id }
      )
    ).toEqual(["player_normal", "player_true"]);
  });

  it("특수 엔딩과 히든 엔딩을 일곱 개씩 모으면 열린다", () => {
    expect(opened({ endingIds: idsOf("special") })).toEqual(["player_bad"]);
    expect(opened({ endingIds: idsOf("special").slice(1) })).toEqual([]);

    expect(opened({ endingIds: idsOf("hidden") })).toEqual(["player_hidden"]);
    expect(opened({ endingIds: idsOf("hidden").slice(1) })).toEqual([]);
  });

  it("캐릭터 엔딩을 모두 모으면 스페셜 엔딩이 열린다", () => {
    const [last, ...others] = ALL_ENDINGS.map((ending) => ending.id);

    expect(opened({ endingIds: others })).not.toContain("player_special");
    expect(opened({ endingIds: others }, { endingIds: [last!] })).toContain(
      "player_special"
    );
  });

  it("역린을 모두 합쳐 100번 밟으면 업적 엔딩이 열린다", () => {
    const taboos = stepped({ S01_T01: 60, S02_T02: 39 });

    expect(opened({ taboos })).toEqual([]);

    /* 이번 판을 끝낸 역린이 100번째다. */
    expect(opened({ taboos }, { tabooId: "S01_T05" })).toEqual([
      "player_beastED",
    ]);
  });

  it("이미 본 엔딩은 다시 열리지 않는다", () => {
    expect(
      opened({
        endingIds: [...idsOf("success"), "player_normal"],
        taboos: everyTaboo,
      })
    ).toEqual(["player_true"]);
  });

  it("엔딩은 캐릭터 엔딩에 이어 번호를 매긴다", () => {
    expect(
      [...ALL_ENDINGS, ...PLAYER_ENDINGS].map((ending) => ending.collectionNumber)
    ).toEqual(Array.from({ length: 34 }, (_, index) => index + 1));
  });
});
