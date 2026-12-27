/* ========================================
   최애뺏기! - 만화 버튼

   굵은 검은 테두리와 아래쪽 검은 두께. 링크와 버튼이 함께 쓴다.
======================================== */

const COLORS = {
  /* 앞으로 나아가는 버튼. 한 화면에 하나만 둔다. */
  yellow: "bg-game-yellow text-game-black",

  /* 내 편 */
  mint: "bg-game-mint text-game-black",

  /* 상대 편 */
  pink: "bg-game-rose text-white",

  white: "bg-white text-game-black",
  ink: "bg-game-navy text-white",
} as const;

const SIZES = {
  small: "min-h-10 gap-1.5 rounded-lg border-[3px] px-3 text-sm shadow-[0_3px_0_#100b19]",
  medium: "min-h-12 gap-2 rounded-xl border-[3px] px-4 text-base shadow-[0_4px_0_#100b19]",
  large: "min-h-14 gap-2 rounded-xl border-4 px-5 text-xl shadow-[0_5px_0_#100b19]",
} as const;

export type ButtonColor = keyof typeof COLORS;

export function buttonStyle(
  color: ButtonColor,
  size: keyof typeof SIZES = "medium"
): string {
  return `game-button inline-flex items-center justify-center border-game-black py-1.5 text-center font-black leading-tight ${COLORS[color]} ${SIZES[size]}`;
}
