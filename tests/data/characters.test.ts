import { describe, expect, it } from "vitest";

import { PLAYER_ENDINGS } from "@/data/taboos/player";
import { createGame } from "@/lib/game/gameEngine";
import { ALL_STAGE_IDS, getStageBundle } from "@/lib/server/characters";

import { pointsOf } from "../helpers/stage";

/* ========================================
   캐릭터 데이터 정합성

   게임 엔진은 ID 가 어긋나면 플레이 도중에 오류를 던진다.
   데이터를 고쳤을 때 그 전에 여기서 걸러낸다.
======================================== */

const bundles = ALL_STAGE_IDS.map((stageId) => {
  const bundle = getStageBundle(stageId);

  if (!bundle) throw new Error(`스테이지 ${stageId} 데이터가 없습니다.`);

  return bundle;
});

describe.each(bundles)("STAGE $stageId 캐릭터 데이터", (bundle) => {
  const { stageId, stage, character, quizTriggers } = bundle;
  const { strategy, taboos, rebuttals } = character;

  it("스테이지 정보와 캐릭터 설정이 일치한다", () => {
    expect(strategy.stageId).toBe(stageId);
    expect(strategy.maxTurns).toBe(stage.maxTurns);
    expect(strategy.currentBrand).toBe(stage.currentBrand);
    expect(strategy.targetBrand).toBe(stage.targetBrand);
    expect(stage.tabooCount).toBe(taboos.length);
    expect(stage.endingCount).toBe(Object.keys(strategy.endings).length);
  });

  it("통하는 말과 통하지 않는 말이 섞이지 않았다", () => {
    const { effectiveArguments, ineffectiveArguments } = strategy;

    /* 통하는 말은 "…한다.", 통하지 않는 말은 이름꼴로 적는다.
       말투가 다르면 반대쪽 목록에 잘못 붙여 넣은 것이다. */
    expect(effectiveArguments.filter((text) => !text.endsWith("다."))).toEqual(
      []
    );
    expect(ineffectiveArguments.filter((text) => text.endsWith("다."))).toEqual(
      []
    );

    const all = [...effectiveArguments, ...ineffectiveArguments];

    expect(new Set(all).size).toBe(all.length);
  });

  it("게임을 시작할 수 있다", () => {
    const state = createGame(character);

    expect(state.gameStatus).toBe("playing");
    expect(state.remainingTurns).toBe(strategy.maxTurns);
  });

  it("역린과 반박의 ID 가 겹치지 않고 스테이지가 맞다", () => {
    const tabooIds = taboos.map((taboo) => taboo.id);
    const rebuttalIds = rebuttals.map((rebuttal) => rebuttal.id);

    expect(new Set(tabooIds).size).toBe(tabooIds.length);
    expect(new Set(rebuttalIds).size).toBe(rebuttalIds.length);

    for (const taboo of taboos) {
      expect(taboo.stageId, taboo.id).toBe(stageId);
    }
  });

  it("엔딩 4종의 종류와 스테이지가 맞다", () => {
    for (const type of ["success", "failure", "special", "hidden"] as const) {
      const ending = strategy.endings[type];

      expect(ending.type, ending.id).toBe(type);
      expect(ending.stageId, ending.id).toBe(stageId);
    }
  });

  it("특수 엔딩과 그 역린이 서로를 가리킨다", () => {
    const { special } = strategy.endings;
    const trigger = taboos.find((taboo) => taboo.id === special.triggerTabooId);

    expect(trigger?.eventType).toBe("specialEnding");

    for (const taboo of taboos) {
      if (taboo.eventType !== "specialEnding") continue;

      expect(taboo.id).toBe(special.triggerTabooId);

      if (taboo.penalty.endingId) {
        expect(taboo.penalty.endingId).toBe(special.id);
      }
    }
  });

  it("그 자리에서 지는 역린은 실패 엔딩을 가리킨다", () => {
    for (const taboo of taboos) {
      const { instantGameOver, endingId } = taboo.penalty;

      expect(instantGameOver, taboo.id).toBe(
        taboo.eventType === "gameOver" || taboo.eventType === "specialEnding"
      );

      if (taboo.eventType === "gameOver") {
        expect(endingId, taboo.id).toBe(strategy.endings.failure.id);
      }
    }
  });

  it("퀴즈 역린과 퀴즈 트리거가 서로를 가리킨다", () => {
    const quizTaboos = taboos.filter((taboo) => taboo.eventType === "quiz");

    for (const taboo of quizTaboos) {
      expect(taboo.quizTriggerIds?.length, taboo.id).toBeGreaterThan(0);

      for (const triggerId of taboo.quizTriggerIds ?? []) {
        const trigger = quizTriggers.find((item) => item.id === triggerId);

        expect(trigger?.tabooId, triggerId).toBe(taboo.id);
      }
    }

    for (const trigger of quizTriggers) {
      const taboo = quizTaboos.find((item) => item.id === trigger.tabooId);

      expect(taboo?.quizTriggerIds, trigger.id).toContain(trigger.id);
    }
  });
});

describe("점수표", () => {
  it.each(bundles)(
    "STAGE $stageId 는 대화 횟수 안에 깰 수 있다",
    ({ stageId, character }) => {
      const { veryEffective, effective, neutral } = pointsOf(stageId);
      const { maxTurns } = character.strategy;

      expect(veryEffective).toBeGreaterThan(effective);
      expect(effective).toBeGreaterThan(neutral);

      expect(maxTurns * veryEffective).toBeGreaterThanOrEqual(100);

      /* 가장 높은 등급 없이도 깰 수 있는 것은 STAGE 04 까지다. */
      expect(maxTurns * effective >= 100).toBe(stageId <= 4);

      /* 무난한 말만 이어서는 어디서도 깰 수 없다. */
      expect(maxTurns * neutral).toBeLessThan(100);
    }
  );
});

describe("전체 스테이지", () => {
  it("역린, 반박, 엔딩 ID 가 스테이지 사이에서도 겹치지 않는다", () => {
    const ids = [
      ...bundles.flatMap(({ character }) => [
        ...character.taboos.map((taboo) => taboo.id),
        ...character.rebuttals.map((rebuttal) => rebuttal.id),
        ...Object.values(character.strategy.endings).map((ending) => ending.id),
      ]),
      ...PLAYER_ENDINGS.map((ending) => ending.id),
    ];

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("없는 스테이지는 null 이다", () => {
    expect(getStageBundle(0)).toBeNull();
    expect(getStageBundle(8)).toBeNull();
    expect(getStageBundle(1.5)).toBeNull();
  });
});
