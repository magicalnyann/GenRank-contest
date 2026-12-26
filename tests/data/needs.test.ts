import { describe, expect, it } from "vitest";

import { STAGE_NEEDS } from "@/data/needs";
import {
  ALL_STAGE_IDS,
  NEEDS_PER_GAME,
  pickNeedIds,
} from "@/lib/server/characters";

import { bundleOf } from "../helpers/stage";

/* ========================================
   속사정 데이터와 뽑기
======================================== */

describe.each(ALL_STAGE_IDS)("STAGE %s 속사정", (stageId) => {
  const needs = STAGE_NEEDS[stageId];

  it("네 개가 준비되어 있고 ID 와 스테이지가 맞다", () => {
    expect(needs.map((need) => need.id)).toEqual(
      [1, 2, 3, 4].map((number) => `S0${stageId}_N0${number}`)
    );
    expect(needs.every((need) => need.stageId === stageId)).toBe(true);
    expect(bundleOf(stageId).needs).toBe(needs);
  });

  it("모든 문구가 채워져 있고 화면에 쓰는 문구는 짧다", () => {
    for (const need of needs) {
      for (const text of [need.situation, need.revealWhen, need.solvedBy]) {
        expect(text.trim().length, need.id).toBeGreaterThan(10);
      }

      expect(need.title.trim(), need.id).toBe(need.title);
      expect(need.title.length, need.id).toBeLessThanOrEqual(16);
      expect(need.clue.length, need.id).toBeLessThanOrEqual(70);
    }
  });

  it("해결 방법은 목표 브랜드로 이어진다", () => {
    const { targetBrand } = bundleOf(stageId).stage;
    const [brand = targetBrand] = targetBrand.split(" ");

    for (const need of needs) {
      /* 이름을 그대로 쓰거나(롱샴, Xbox) 앞부분으로 부른다(삼성). */
      expect(
        need.solvedBy.includes(brand),
        `${need.id} 의 solvedBy 에 ${brand} 가 없습니다.`
      ).toBe(true);
    }
  });
});

describe("pickNeedIds", () => {
  const needs = STAGE_NEEDS[5];

  it("서로 다른 두 개를 고른다", () => {
    for (let count = 0; count < 200; count += 1) {
      const picked = pickNeedIds(needs, Math.random);

      expect(picked).toHaveLength(NEEDS_PER_GAME);
      expect(new Set(picked).size).toBe(NEEDS_PER_GAME);
      expect(needs.map((need) => need.id)).toEqual(
        expect.arrayContaining(picked)
      );
    }
  });

  it("난수에 따라 모든 속사정이 뽑힐 수 있다", () => {
    const seen = new Set<string>();

    for (const first of [0, 0.25, 0.5, 0.75, 0.999]) {
      for (const second of [0, 0.4, 0.999]) {
        const values = [first, second];

        for (const id of pickNeedIds(needs, () => values.shift() ?? 0)) {
          seen.add(id);
        }
      }
    }

    expect(seen.size).toBe(needs.length);
  });

  it("준비된 것이 모자라면 있는 만큼만 고른다", () => {
    expect(pickNeedIds(needs.slice(0, 1), () => 0.9)).toEqual(["S05_N01"]);
    expect(pickNeedIds([], () => 0)).toEqual([]);
  });
});
