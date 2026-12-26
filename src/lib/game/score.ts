/* ========================================
   최애뺏기! - 랭킹 점수

   성공한 판의 점수 = 난이도 점수 + 남긴 대화 보너스

   - 난이도 점수    : 난이도(별) 하나에 1,000점
   - 남긴 대화 보너스: 대화를 하나도 쓰지 않았을 때를 1,000점으로 보고
                      남긴 비율만큼 준다.

   스테이지마다 가장 높은 점수 하나만 쓰고, 전체 랭킹은 그 합계다.
   보너스가 난이도 한 단계보다 커질 수 없으므로 더 어려운 스테이지를 깬 기록이 앞선다.

   같은 식이 DB 함수 ntr_score_ranking 에도 있다.
   바꿀 때는 새 마이그레이션으로 함께 고친다. (tests/server/repository.test.ts 가 비교한다)

   화면과 서버가 함께 쓴다.
======================================== */

export const POINTS_PER_DIFFICULTY = 1000;

export const MAX_TURN_BONUS = 1000;

/* 스테이지를 클리어하면 받는 기본 점수 */
export function clearBasePoints(difficulty: number): number {
  return difficulty * POINTS_PER_DIFFICULTY;
}

/* 대화를 남긴 만큼 더해지는 점수 */
export function turnBonus(turnsUsed: number, maxTurns: number): number {
  if (maxTurns <= 0) return 0;

  const left = Math.min(maxTurns, Math.max(0, maxTurns - turnsUsed));

  return Math.round((MAX_TURN_BONUS * left) / maxTurns);
}

export function clearScore(input: {
  difficulty: number;
  turnsUsed: number;
  maxTurns: number;
}): number {
  return (
    clearBasePoints(input.difficulty) +
    turnBonus(input.turnsUsed, input.maxTurns)
  );
}
