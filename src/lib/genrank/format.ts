/* ========================================
   최애뺏기! - GenRank 데이터를 화면에 적는 방법

   순위 옆에는 항상 언제 측정한 값인지 함께 적는다.
======================================== */

const DAY_MS = 24 * 60 * 60 * 1000;

function parts(day: string): { year: number; month: number; date: number } {
  const [year = 0, month = 0, date = 0] = day.split("-").map(Number);

  return { year, month, date };
}

/* "2026-12-27" → "12월 27일" */
export function dayLabel(day: string): string {
  const { month, date } = parts(day);

  return `${month}월 ${date}일`;
}

/* "2026-12-27" → "2026년 12월 27일 주" */
export function weekLabel(weekStart: string): string {
  return `${parts(weekStart).year}년 ${dayLabel(weekStart)} 주`;
}

/* 다음 순위가 나오는 일요일. "2026-12-27" → "1월 3일" */
export function nextWeekDay(weekStart: string): string {
  const next = new Date(Date.parse(`${weekStart}T00:00:00Z`) + 7 * DAY_MS);

  return `${next.getUTCMonth() + 1}월 ${next.getUTCDate()}일`;
}

export function rankLabel(rank: number | null): string {
  return rank === null ? "순위 밖" : `${rank}위`;
}

export type RankMove = "up" | "down" | "same";

/* 지난주와 비교해 순위가 어디로 움직였는지. 비교할 수 없으면 null */
export function rankMove(item: {
  rank: number | null;
  previousRank: number | null;
}): RankMove | null {
  if (item.rank === null || item.previousRank === null) return null;
  if (item.rank === item.previousRank) return "same";

  return item.rank < item.previousRank ? "up" : "down";
}

/* 답변에서 꺼낸 순서의 평균. 소수 첫째 자리까지만 보여 준다. */
export function orderText(meanRank: number): string {
  return `${Math.round(meanRank * 10) / 10}번째`;
}
