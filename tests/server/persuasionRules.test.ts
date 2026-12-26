import { describe, expect, it } from "vitest";

import { holdBackFinish } from "@/lib/server/persuasionRules";

import { bundleOf, gameStateOf, pointsOf } from "../helpers/stage";

import type { AIAnalysisResult, AIDecision, PersuasionGrade } from "@/types/ai";

/* ========================================
   설득 완성 규칙 (STAGE 05)
======================================== */

const { character } = bundleOf(5);
const P5 = pointsOf(5);

/* 그 등급을 받아야 설득이 완성되는 설득도 */
const NEAR_VERY = 100 - P5.veryEffective;
const NEAR_EFFECTIVE = 100 - P5.effective;
const NEAR_NEUTRAL = 100 - P5.neutral;

function analysisOf(decision: AIDecision): AIAnalysisResult {
  return {
    npcMessage: "그래서요?",
    emotion: "normal",
    decision,
    argumentSummary: "요약",
    discoveredClue: null,
  };
}

function graded(
  persuasionGrade: PersuasionGrade,
  isRepeatedArgument = false
): AIAnalysisResult {
  return analysisOf({
    type: "normal",
    persuasionGrade,
    isRepeatedArgument,
    matchedHiddenWeakness: false,
  });
}

function stateAt(persuasion: number) {
  return gameStateOf({ progress: { persuasion, turnsUsed: 3 } });
}

function gradeOf(analysis: AIAnalysisResult) {
  return analysis.decision.type === "normal"
    ? analysis.decision.persuasionGrade
    : null;
}

describe("holdBackFinish", () => {
  it("권한 발언은 그대로 둔다", () => {
    const analysis = graded("veryEffective");

    expect(holdBackFinish(stateAt(NEAR_EFFECTIVE), character, analysis, true)).toBe(
      analysis
    );
  });

  it("설득이 완성되지 않는 턴이면 권하지 않은 발언도 그대로 둔다", () => {
    const analysis = graded("veryEffective");

    expect(holdBackFinish(stateAt(NEAR_VERY - 1), character, analysis, false)).toBe(
      analysis
    );
  });

  it.each([
    /* [현재 설득도, 받은 등급, 적용할 등급] */
    [NEAR_EFFECTIVE, "veryEffective", "neutral"],
    [NEAR_EFFECTIVE, "effective", "neutral"],
    [NEAR_EFFECTIVE, "neutral", "neutral"],
    [NEAR_VERY, "veryEffective", "effective"],
    [NEAR_VERY, "effective", "effective"],
    [NEAR_NEUTRAL, "veryEffective", "ineffective"],
    [NEAR_NEUTRAL, "neutral", "ineffective"],
    [NEAR_NEUTRAL, "ineffective", "ineffective"],
    [NEAR_NEUTRAL, "negative", "negative"],
  ] as const)(
    "설득도 %i 에서 권하지 않은 %s 는 %s 가 된다",
    (persuasion, given, applied) => {
      const result = holdBackFinish(
        stateAt(persuasion),
        character,
        graded(given),
        false
      );

      expect(gradeOf(result)).toBe(applied);
    }
  );

  it("등급만 바꾸고 나머지 판정과 대사는 그대로 둔다", () => {
    const analysis: AIAnalysisResult = {
      ...analysisOf({
        type: "normal",
        persuasionGrade: "effective",
        isRepeatedArgument: false,
        matchedHiddenWeakness: true,
      }),
      npcMessage: "알아봐 주시니 좋네요.",
      emotion: "smile",
      discoveredClue: "플래티넘 43개",
    };

    expect(holdBackFinish(stateAt(NEAR_EFFECTIVE), character, analysis, false)).toEqual({
      ...analysis,
      decision: { ...analysis.decision, persuasionGrade: "neutral" },
    });
  });

  it("반복한 주장은 점수가 오르지 않으므로 낮출 것이 없다", () => {
    const analysis = graded("veryEffective", true);

    expect(holdBackFinish(stateAt(NEAR_EFFECTIVE), character, analysis, false)).toBe(
      analysis
    );
  });

  it("일반 판정이 아니면 건드리지 않는다", () => {
    const rebuttal = analysisOf({ type: "rebuttal", rebuttalId: null });
    const taboo = analysisOf({ type: "taboo", tabooId: "S05_T03" });

    expect(holdBackFinish(stateAt(NEAR_EFFECTIVE), character, rebuttal, false)).toBe(
      rebuttal
    );
    expect(holdBackFinish(stateAt(NEAR_EFFECTIVE), character, taboo, false)).toBe(taboo);
  });

  it("게임 상태와 받은 판정을 바꾸지 않는다", () => {
    const state = stateAt(NEAR_EFFECTIVE);
    const before = structuredClone(state);
    const analysis = graded("veryEffective");
    const original = structuredClone(analysis);

    holdBackFinish(state, character, analysis, false);

    expect(state).toEqual(before);
    expect(analysis).toEqual(original);
  });
});
