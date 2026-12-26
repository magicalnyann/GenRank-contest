import type { StageId } from "@/types/game";
import type { QuizCategory } from "@/types/quiz";
import type { EndingType, TabooLevel } from "@/types/taboo";

/* ========================================
   최애뺏기! - 화면에 쓰는 이름과 숫자 표기
======================================== */

/* 캐릭터 이름표. 캐릭터 데이터의 characterName 과 같다. */
export const CHARACTER_NAMES: Record<StageId, string> = {
  1: "이 과장",
  2: "정 사원",
  3: "최 대리",
  4: "명품 애호가",
  5: "콘솔 게이머",
  6: "박 차장",
  7: "김 부장",
};

export const TABOO_LEVEL_LABELS: Record<TabooLevel, string> = {
  normal: "주의",
  danger: "위험",
  critical: "치명",
  instant: "즉사",
  special: "특수",
};

export const TABOO_LEVEL_COLORS: Record<TabooLevel, string> = {
  normal: "#FFDF00",
  danger: "#FF9A1F",
  critical: "#FF4060",
  instant: "#E879F9",
  special: "#00E5FF",
};

export const ENDING_TYPE_LABELS: Record<EndingType, string> = {
  success: "성공 엔딩",
  failure: "실패 엔딩",
  special: "특수 엔딩",
};

export const QUIZ_CATEGORY_LABELS: Record<QuizCategory, string> = {
  worldHistory: "세계사",
  americanHistory: "미국 근현대사",
  driving: "운전면허",
  economics: "경제학",
  romance: "연애 및 일상 상식",
  mathematics: "건축 및 수학",
  psychology: "심리학 및 철학",
  politics: "국제정치",
  commonSense: "일반 상식",
};

/* STAGE 05 */
export function stageLabel(stageId: number): string {
  return `STAGE ${String(stageId).padStart(2, "0")}`;
}

/* No.007 */
export function cardNumber(collectionNumber: number): string {
  return `No.${String(collectionNumber).padStart(3, "0")}`;
}

/* 3분 12초 */
export function formatDuration(durationMs: number): string {
  const seconds = Math.max(0, Math.round(durationMs / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) return `${hours}시간 ${minutes}분`;
  if (minutes > 0) return `${minutes}분 ${seconds % 60}초`;

  return `${seconds}초`;
}

/* 성공률. 1% 가 안 되는 값은 0 으로 보이지 않게 소수 한 자리까지 적는다. */
export function formatRate(rate: number): string {
  const percent = rate * 100;

  return `${percent > 0 && percent < 10 ? percent.toFixed(1).replace(/\.0$/, "") : Math.round(percent)}%`;
}
