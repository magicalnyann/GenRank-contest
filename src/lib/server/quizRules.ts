import { finishQuiz } from "@/lib/game/gameEngine";

import type { GameState as EngineState } from "@/lib/game/gameEngine";
import type { QuizReward } from "@/types/quiz";
import type { StageCharacterData } from "@/types/taboo";

/* ========================================
   최애뺏기! - 퀴즈 보상을 게임에 반영하기

   퀴즈 엔진(src/lib/game/quizEngine.ts)의 보상은
     - 대화 횟수 증감 (1개 -2, 2개 -1, 3개 0, 4개 +1, 5개 +2)
     - 설득도 증감 (5개 모두 맞히면 +10)
     - 하나도 못 맞히면 특수 엔딩 "quiz_zero"
   인데, 게임 엔진의 finishQuiz 는 설득도 증감만 받는다.
   두 엔진을 고치지 않고 잇기 위해 여기서 다음과 같이 맞춘다.

   1. 대화 횟수 증감은 finishQuiz 에 넘기는 상태에 미리 더한다.
      남은 횟수가 0 이 되면 엔진이 그 자리에서 실패 엔딩으로 끝낸다.
   2. 하나도 못 맞힌 경우 남은 횟수를 0 으로 만들어 실패 엔딩으로 끝낸다.
      "quiz_zero" 엔딩은 캐릭터 데이터에 없어서 쓸 수 없다.
      전용 엔딩이 데이터에 추가되면 이 규칙을 바꾼다.
======================================== */

export function applyQuizReward(
  state: EngineState,
  character: StageCharacterData,
  triggerId: string,
  reward: QuizReward
): EngineState {
  const remainingTurns = reward.specialEnding
    ? 0
    : Math.max(0, state.remainingTurns + reward.turnChange);

  return finishQuiz(
    { ...state, remainingTurns },
    character,
    triggerId,
    reward.persuasionChange
  );
}
