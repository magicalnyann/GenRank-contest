import { buildGameContext, toAICharacterData } from "@/lib/ai/context";
import { createGame, PERSUASION_POINTS } from "@/lib/game/gameEngine";
import { getStageBundle, NEEDS_PER_GAME } from "@/lib/server/characters";

import type { QuizOutcome, TurnInput } from "@/lib/ai/types";
import type { GameState as EngineState } from "@/lib/game/gameEngine";
import type { StageBundle } from "@/lib/server/characters";
import type { AIChatMessage, AIGenRankData, AITestimony } from "@/types/ai";

/* 테스트 공용: 스테이지 데이터와 턴 분석 요청 만들기 */

export function bundleOf(stageId: number): StageBundle {
  const bundle = getStageBundle(stageId);

  if (!bundle) throw new Error(`스테이지 ${stageId} 데이터가 없습니다.`);

  return bundle;
}

/* 스테이지의 등급별 점수. 난이도를 다시 맞춰 점수표가 바뀌어도
   테스트를 고치지 않도록 숫자를 적지 않고 여기서 읽는다. */
export function pointsOf(stageId: number) {
  const [veryEffective, effective, neutral] = PERSUASION_POINTS[stageId]!;

  return { veryEffective, effective, neutral };
}

/* 게임이 어느 정도 진행된 상황의 엔진 상태.
   속사정은 따로 정하지 않으면 스테이지의 앞 두 개를 쓴다. */
export function gameStateOf(options: {
  stageId?: number;
  quizUsed?: boolean;
  needIds?: string[];
  foundNeedIds?: string[];
  progress?: { persuasion: number; turnsUsed: number };
}): EngineState {
  const { character, needs } = bundleOf(options.stageId ?? 5);

  const state = createGame(
    character,
    [],
    options.needIds ?? needs.slice(0, NEEDS_PER_GAME).map((need) => need.id)
  );

  state.foundNeedIds = options.foundNeedIds ?? [];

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

  /* 이번 판의 속사정과 이미 알아낸 것 */
  needIds?: string[];
  foundNeedIds?: string[];

  /* NPC 에게 전달할 GenRank 데이터. 주지 않으면 데이터가 없는 판이다. */
  genRankData?: AIGenRankData | null;

  /* 발언에 붙인 AI 지원군의 증언 */
  testimony?: AITestimony | null;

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

  const gameContext = buildGameContext(
    state,
    bundle.character,
    bundle.needs,
    "normal",
    {
      turnInProgress: true,
      conversation: (progress?.conversation ?? []).map((message) => ({
        role: message.role === "user" ? "player" : "npc",
        content: message.content,
      })),
    }
  );

  return {
    playerMessage: options.playerMessage ?? "안녕하세요.",
    character: toAICharacterData(
      bundle.character,
      bundle.quizTriggers,
      bundle.needs,
      { quizEnabled: options.quizEnabled ?? false }
    ),
    gameContext: progress
      ? { ...gameContext, previousArguments: progress.previousArguments }
      : gameContext,
    conversationHistory: progress?.conversation ?? [],
    genRankData: options.genRankData ?? null,
    testimony: options.testimony ?? null,
    quizOutcome: options.quizOutcome ?? null,
  };
}
