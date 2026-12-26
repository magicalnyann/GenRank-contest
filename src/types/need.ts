import type { StageId } from "./game";

/* ========================================
   최애뺏기! - 속사정

   판을 시작할 때 스테이지마다 준비된 네 개 가운데 두 개를 무작위로 고른다.
   같은 캐릭터라도 판마다 통하는 이야기가 달라진다.

   situation, revealWhen, solvedBy 는 공략법이므로 서버와 AI 만 쓴다.
   화면에는 플레이어가 알아낸 것의 title 과 clue 만 나간다.
======================================== */

export interface StageNeed {
  /* 예시 S05_N01 */
  id: string;

  stageId: StageId;

  /* 알아냈을 때 보여 주는 제목 */
  title: string;

  /* 알아냈을 때 보여 주는 설명 */
  clue: string;

  /* AI 참고: 캐릭터가 품고 있는 사정 */
  situation: string;

  /* AI 참고: 어떤 말을 들으면 드러내는지 */
  revealWhen: string;

  /* AI 참고: 어떤 제안이 이 사정을 풀어 주는지 */
  solvedBy: string;
}
