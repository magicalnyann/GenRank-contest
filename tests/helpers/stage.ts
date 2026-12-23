import { buildGameContext, toAICharacterData } from "@/lib/ai/context";
import { createGame } from "@/lib/game/gameEngine";
import { getStageBundle } from "@/lib/server/characters";

import type { StageBundle } from "@/lib/server/characters";
import type { AIAnalysisRequest } from "@/types/ai";

/* 테스트 공용: 스테이지 데이터와 턴 분석 요청 만들기 */

export function bundleOf(stageId: number): StageBundle {
  const bundle = getStageBundle(stageId);

  if (!bundle) throw new Error(`스테이지 ${stageId} 데이터가 없습니다.`);

  return bundle;
}

export function analysisRequest(options: {
  stageId?: number;
  playerMessage?: string;
  quizEnabled?: boolean;
  quizUsed?: boolean;
}): AIAnalysisRequest {
  const bundle = bundleOf(options.stageId ?? 5);
  const state = createGame(bundle.character);

  state.quizUsed = options.quizUsed ?? false;

  return {
    playerMessage: options.playerMessage ?? "안녕하세요.",
    character: toAICharacterData(bundle.character, bundle.quizTriggers, {
      quizEnabled: options.quizEnabled ?? false,
    }),
    gameContext: buildGameContext(state, bundle.character, "normal", {
      turnInProgress: true,
    }),
    conversationHistory: [],
    genRankData: null,
  };
}
