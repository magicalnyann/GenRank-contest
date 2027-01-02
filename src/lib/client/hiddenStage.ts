/* ========================================
   최애뺏기! - 히든 스테이지를 열었는지 이 브라우저에 적어 두기

   여섯 명을 모두 이기면 서버 기록으로 열리고, 숨은 길로 열면 여기에만 남는다.
   저장소를 쓸 수 없는 브라우저에서는 열지 않은 것으로 본다.
======================================== */

const UNLOCK_KEY = "ntr_hidden_stage_07";

export function isUnlockedHere(): boolean {
  try {
    return localStorage.getItem(UNLOCK_KEY) === "true";
  } catch {
    return false;
  }
}

export function rememberUnlock(): void {
  try {
    localStorage.setItem(UNLOCK_KEY, "true");
  } catch {
    /* 적지 못해도 서버 기록으로 열린 것은 그대로다. */
  }
}
