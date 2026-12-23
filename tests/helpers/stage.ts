import { buildGameContext, toAICharacterData } from "@/lib/ai/context";
import { createGame } from "@/lib/game/gameEngine";
import { getStageBundle } from "@/lib/server/characters";

import type { QuizOutcome, TurnInput } from "@/lib/ai/types";
import type { GameState as EngineState } from "@/lib/game/gameEngine";
import type { StageBundle } from "@/lib/server/characters";
import type { AIChatMessage, AIGenRankData } from "@/types/ai";

/* 테스트 공용: 스테이지 데이터와 턴 분석 요청 만들기 */

export function bundleOf(stageId: number): StageBundle {
  const bundle = getStageBundle(stageId);

  if (!bundle) throw new Error(`스테이지 ${stageId} 데이터가 없습니다.`);

  return bundle;
}

/* 게임이 어느 정도 진행된 상황의 엔진 상태 */
export function gameStateOf(options: {
  stageId?: number;
  quizUsed?: boolean;
  progress?: { persuasion: number; turnsUsed: number };
}): EngineState {
  const state = createGame(bundleOf(options.stageId ?? 5).character);

  state.quizUsed = options.quizUsed ?? false;

  if (options.progress) {
    state.persuasion = options.progress.persuasion;
    state.currentTurn = options.progress.turnsUsed;
    state.remainingTurns -= options.progress.turnsUsed;
  }

  return state;
}

export function analysisRequest(options: {
  stageId?: number;
  playerMessage?: string;
  quizEnabled?: boolean;
  quizUsed?: boolean;
  quizOutcome?: QuizOutcome | null;

  /* NPC 에게 전달할 GenRank 데이터. 주지 않으면 데이터가 없는 판이다. */
  genRankData?: AIGenRankData | null;

  /* 게임이 어느 정도 진행된 상황을 만들 때 쓴다. */
  progress?: {
    persuasion: number;
    turnsUsed: number;
    previousArguments: string[];
    conversation: AIChatMessage[];
  };
}): TurnInput {
  const bundle = bundleOf(options.stageId ?? 5);
  const state = gameStateOf(options);
  const { progress } = options;

  const gameContext = buildGameContext(state, bundle.character, "normal", {
    turnInProgress: true,
  });

  return {
    playerMessage: options.playerMessage ?? "안녕하세요.",
    character: toAICharacterData(bundle.character, bundle.quizTriggers, {
      quizEnabled: options.quizEnabled ?? false,
    }),
    gameContext: progress
      ? { ...gameContext, previousArguments: progress.previousArguments }
      : gameContext,
    conversationHistory: progress?.conversation ?? [],
    genRankData: options.genRankData ?? null,
    quizOutcome: options.quizOutcome ?? null,
  };
}
