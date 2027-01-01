/* ========================================
   최애뺏기! - 화면의 바탕 규칙 (색, 글꼴, 휴대폰에서 누르고 쓰는 것)

   모든 화면의 <head> 에 그대로 들어간다. (DesignTokens.tsx)
   스타일시트를 받지 못해도 바탕색과 글자색, 입력창 글자 크기는 이대로 보인다.
   색은 여기 한 곳에서만 정하고, globals.css 와 Tailwind 는 이름으로만 쓴다.
======================================== */

export const COLORS = {
  /* 누르면 앞으로 나아가는 단추와 해설 상자 */
  "game-yellow": "#ffdf00",

  /* 내 편: 내가 권할 브랜드, AI 지원군 */
  "game-mint": "#00e5e5",

  /* 상대 편: 상대의 최애. rose 는 흰 글자를 얹을 때 쓰는 짙은 분홍 */
  "game-pink": "#ff005d",
  "game-rose": "#dc004c",

  /* 글자, 3~4px 테두리, 번지지 않는 그림자(0 4px 0) */
  "game-black": "#100b19",
  "game-white": "#ffffff",

  /* 어두운 바탕 */
  "game-navy": "#17132e",
  "game-background": "#100d1a",

  /* 상태 */
  "game-success": "#36e589",
  "game-danger": "#ff304f",
  "game-warning": "#ffad00",
} as const;

const variables = Object.entries(COLORS)
  .map(([name, value]) => `--${name}:${value}`)
  .join(";");

export const BASE_CSS = [
  "/* 최애뺏기! 바탕 규칙: 색, 글꼴, 휴대폰 입력 (src/app/designTokens.ts) */",

  `:root{${variables}}`,

  "html{min-height:100%;-webkit-text-size-adjust:100%}",

  /* 굵기는 700 과 900 두 가지만 쓴다. 한글은 낱말 가운데에서 줄을 바꾸지 않는다. */
  'body{min-height:100vh;min-height:100dvh;margin:0;background:var(--game-background);color:var(--game-white);font-family:var(--font-pretendard),"Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all;paint-order:stroke fill;-webkit-font-smoothing:antialiased}',

  /* 입력창 글자가 16px 보다 작으면 아이폰이 화면을 확대한다. */
  "input,textarea{font:inherit;font-size:16px}",

  /* 노치와 홈 바만큼 안쪽으로 들인다. */
  ".game-safe-area{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}",

  /* 두 번 눌러 확대되는 것과 누를 때의 회색 번쩍임을 없앤다. */
  "button{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}",

  /* 밝은 바탕에서는 --focus 를 검은색으로 바꿔 쓴다. */
  ":is(a,button,summary):focus-visible{outline:3px solid var(--focus,var(--game-mint));outline-offset:3px}",
].join("\n");
