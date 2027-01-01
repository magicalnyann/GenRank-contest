/* ========================================
   최애뺏기! - 첫 화면에서 쓴 말을 게임 화면으로 넘기기

   쓴 말은 두 길로 간다. 화면 안에서 기억해 두고(queueFirstMessage),
   주소에도 싣는다(?say=). 화면을 통째로 다시 받으면 기억해 둔 말은
   사라지고 주소의 말만 남는다.
======================================== */

/* 입력창에 채워 넣는 말의 최대 길이. 입력창의 maxLength 와 같다. */
const MAX_LINE = 500;

/* 짝이 맞지 않는 대리 문자(반만 남은 이모지)는 주소에 실을 수 없다.
   (encodeURIComponent 가 오류를 낸다) 물음표 상자로 바꾼다. */
export function wellFormed(text: string): string {
  return Array.from(text, (letter) =>
    letter.length === 1 && letter >= "\uD800" && letter <= "\uDFFF"
      ? "\uFFFD"
      : letter
  ).join("");
}

/* 게임 화면이 열릴 때 그 말을 어떻게 할지 정한다.

   기억해 둔 말은 이번에 넘어온 주소에 같은 말이 실려 있을 때만 보낸다.
   예전에 쓴 말이 남아 있다가 다른 길로 게임 화면을 열었을 때 나가지 않게 하려는 것이다.
   주소의 말만 온 경우는 남이 만든 링크일 수도 있으므로 입력창에 채워 넣기만 한다. */
export function firstLinePlan(
  queued: string | null,
  said: string | undefined
): { send: string | null; fill: string | null } {
  if (queued !== null && queued === said) return { send: queued, fill: null };

  return { send: null, fill: said ? said.slice(0, MAX_LINE) : null };
}
