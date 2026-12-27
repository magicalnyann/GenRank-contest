import { applyTurn } from "@/lib/game/gameEngine";

import type {
  AllySupport,
  GameState as EngineState,
} from "@/lib/game/gameEngine";
import type { AIAnalysisResult, PersuasionGrade } from "@/types/ai";
import type { StageCharacterData } from "@/types/taboo";

/* ========================================
   최애뺏기! - 설득 완성 규칙

   목표 브랜드를 권하지 않은 발언으로는 설득이 완성되지 않는다.

   캐릭터의 평가 기준에는 "게임 경험에 진지한 관심을 보인다" 처럼
   질문이나 공감만으로도 effective 를 받는 항목이 있다.
   점수만 보면 호감 질문만 이어 가도 100점이 되어
   (히든 스테이지는 effective 한 번과 veryEffective 두 번이면 105점)
   한 번도 권하지 않았는데 캐릭터가 갈아타는 엔딩이 나온다.

   그래서 AI 는 등급과 별개로 "이번 발언이 목표 브랜드를 권했는가"만 보고하고,
   권하지 않은 발언이 설득을 완성시키게 될 때만 서버가 등급을 낮춘다.
   그 밖의 턴에서는 AI 가 준 등급을 그대로 쓴다.

   AI 지원군을 붙인 발언은 목표 브랜드를 권한 것으로 본다.
   그 브랜드를 꺼낸 AI 의 답변을 함께 내밀었기 때문이다.
======================================== */

/* 높은 등급부터. ineffective 는 점수 변화가 없어 설득을 완성시키지 못한다. */
const LOWERING_ORDER: PersuasionGrade[] = [
  "veryEffective",
  "effective",
  "neutral",
  "ineffective",
];

/* 점수표는 게임 엔진 안에만 있으므로 판정을 실제로 넣어 보고 결과를 본다. */
function completesPersuasion(
  state: EngineState,
  character: StageCharacterData,
  analysis: AIAnalysisResult
): boolean {
  try {
    return (
      applyTurn(state, character, "probe", "probe", analysis).gameStatus ===
      "success"
    );
  } catch {
    return false;
  }
}

/* 권유 없는 발언이 설득을 완성시키게 된다면,
   완성시키지 않는 가장 높은 등급으로 낮춘 판정을 돌려준다.
   해당하지 않으면 받은 판정을 그대로 돌려준다. */
export function holdBackFinish(
  state: EngineState,
  character: StageCharacterData,
  analysis: AIAnalysisResult,
  recommendsTarget: boolean,
  support: AllySupport | null = null
): AIAnalysisResult {
  const { decision } = analysis;

  if (recommendsTarget || support || decision.type !== "normal") {
    return analysis;
  }

  if (!completesPersuasion(state, character, analysis)) return analysis;

  const from = LOWERING_ORDER.indexOf(decision.persuasionGrade);

  for (const persuasionGrade of LOWERING_ORDER.slice(from + 1)) {
    const candidate: AIAnalysisResult = {
      ...analysis,
      decision: { ...decision, persuasionGrade },
    };

    if (!completesPersuasion(state, character, candidate)) return candidate;
  }

  return analysis;
}
