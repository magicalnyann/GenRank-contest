import { describe, expect, it } from "vitest";

import { MAX_ALLIES, PROOF_LIMIT } from "@/lib/game/allies";
import { applyTurn, createGame, finishQuiz } from "@/lib/game/gameEngine";

import { bundleOf, pointsOf } from "../helpers/stage";

import type { AllySupport, GameState } from "@/lib/game/gameEngine";
import type { AIAnalysisResult, AIDecision, PersuasionGrade } from "@/types/ai";

/* ========================================
   GenRank 데이터로 정하는 조건이 점수에 반영되는 방식
======================================== */

const { character } = bundleOf(1);
const P1 = pointsOf(1);

const setup = { startBonus: 0, proofRequired: true };

const ally = (modelId: string, points = 8): AllySupport => ({ modelId, points });

function analysis(decision: AIDecision): AIAnalysisResult {
  return {
    npcMessage: "그래?",
    emotion: "normal",
    decision,
    argumentSummary: "",
    discoveredClue: null,
  };
}

const grade = (persuasionGrade: PersuasionGrade, isRepeatedArgument = false) =>
  analysis({
    type: "normal",
    persuasionGrade,
    isRepeatedArgument,
    matchedHiddenWeakness: false,
  });

let count = 0;

const turn = (
  state: GameState,
  result: AIAnalysisResult,
  support: AllySupport | null = null
) =>
  applyTurn(state, character, `request-${(count += 1)}`, "말", result, support);

const at = (persuasion: number, extra: Partial<GameState> = {}): GameState => ({
  ...createGame(character, [], [], setup),
  persuasion,
  ...extra,
});

describe("시작 점수", () => {
  it("유리한 주에는 그만큼 앞에서 시작한다", () => {
    const state = createGame(character, [], [], { ...setup, startBonus: 11 });

    expect(state).toMatchObject({ persuasion: 11, startBonus: 11 });
  });

  it("데이터가 없으면 조건 없이 시작한다", () => {
    expect(createGame(character)).toMatchObject({
      persuasion: 0,
      startBonus: 0,
      proofRequired: false,
    });
  });
});

describe("지원군", () => {
  it("말의 점수와 따로 더하고, 어느 턴에 불렀는지 남긴다", () => {
    const next = turn(at(20), grade("effective"), ally("gpt"));

    expect(next.persuasion).toBe(20 + P1.effective + 8);
    expect(next.turnGain).toEqual({ words: P1.effective, ally: 8, held: 0 });
    expect(next.allies).toEqual([{ modelId: "gpt", points: 8, turn: 1 }]);
    expect(next.turns.at(-1)?.gain).toEqual(next.turnGain);
  });

  it("되풀이한 말이나 통하지 않은 말에 붙여도 답변의 점수는 오른다", () => {
    expect(turn(at(20), grade("effective", true), ally("gpt")).persuasion).toBe(28);
    expect(turn(at(20), grade("ineffective"), ally("gpt")).persuasion).toBe(28);
  });

  it("반박당한 말에 붙여도 답변의 점수는 오른다", () => {
    const next = turn(
      at(20),
      analysis({ type: "rebuttal", rebuttalId: null }),
      ally("gpt")
    );

    expect(next.turnGain).toEqual({ words: 0, ally: 8, held: 0 });
  });

  it.each<[string, AIAnalysisResult]>([
    ["무례한 말", grade("negative")],
    ["조작 시도", analysis({ type: "invalid", reason: "forcedVictory" })],
    ["역린", analysis({ type: "taboo", tabooId: character.taboos[0]!.id })],
  ])("%s에 붙인 지원군은 쓰지 않고 남긴다", (_, result) => {
    const next = turn(at(50), result, ally("gpt"));

    expect(next.allies).toEqual([]);
    expect(next.turnGain?.ally).toBe(0);
  });

  it("같은 지원군을 두 번 부르거나 정해진 수를 넘길 수 없다", () => {
    let state = at(0);

    for (let index = 0; index < MAX_ALLIES; index += 1) {
      state = turn(state, grade("neutral"), ally(`service-${index}`));
    }

    expect(() => turn(at(0, { allies: state.allies!.slice(0, 1) }), grade("neutral"), ally("service-0"))).toThrow("INVALID_ALLY");
    expect(() => turn(state, grade("neutral"), ally("service-9"))).toThrow("INVALID_ALLY");
  });
});

describe("마지막 10점", () => {
  it("지원군 없이는 90 에서 멈추고 게임이 이어진다", () => {
    const next = turn(at(85), grade("veryEffective"));

    expect(next.persuasion).toBe(PROOF_LIMIT);
    expect(next.gameStatus).toBe("playing");
    expect(next.persuasionChange).toBe(5);
    expect(next.turnGain).toEqual({ words: 15, ally: 0, held: 10 });
  });

  it("지원군을 부르면 끝낼 수 있고, 그 뒤로는 상한이 없다", () => {
    expect(turn(at(85), grade("effective"), ally("gpt", 4)).gameStatus).toBe("success");

    const later = turn(
      at(89, { allies: [{ modelId: "gpt", points: 4, turn: 1 }] }),
      grade("effective")
    );

    expect(later.gameStatus).toBe("success");
  });

  it("이번 주에 지원군이 없으면 상한도 없다", () => {
    expect(turn(at(90, { proofRequired: false }), grade("effective")).gameStatus).toBe("success");
  });

  it("이 규칙 전에 시작한 판에는 상한이 없다", () => {
    const old = at(90);

    delete old.proofRequired;
    delete old.allies;

    expect(turn(old, grade("effective")).gameStatus).toBe("success");
  });

  it("퀴즈 보상도 상한을 넘지 못한다", () => {
    const next = finishQuiz(
      at(85, { gameStatus: "quiz", quizTriggerId: "Q01", quizUsed: true }),
      character,
      "Q01",
      20
    );

    expect(next.persuasion).toBe(PROOF_LIMIT);
    expect(next.gameStatus).toBe("playing");
    expect(next.turnGain?.held).toBe(10);
  });
});
