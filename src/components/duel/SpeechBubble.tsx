import type { ReactNode } from "react";

/* ========================================
   최애뺏기! - 이름표가 달린 말풍선

   상대, 나, AI 의 말은 어디서나 이 모양으로 보여 준다.
======================================== */

const SPEAKERS = {
  /* 이름표 색으로 누구의 말인지 구분한다. */
  opponent: "bg-game-yellow text-game-black",
  me: "bg-game-black text-white",
  ally: "bg-game-mint text-game-black",
  rival: "bg-game-rose text-white",
  silent: "bg-[#D5D0E0] text-game-black",
} as const;

const TAILS = {
  up: "-top-[11px] border-l-4 border-t-4",
  down: "-bottom-[11px] border-b-4 border-r-4",
} as const;

export default function SpeechBubble({
  speaker,
  name,
  tail,
  tailAt = "left-10",
  aside,
  className = "",
  children,
}: {
  speaker: keyof typeof SPEAKERS;
  name: ReactNode;

  /* 말한 사람이 있는 쪽 */
  tail?: keyof typeof TAILS;

  /* 꼬리의 가로 자리 (Tailwind 클래스) */
  tailAt?: string;

  /* 이름표와 같은 줄 오른쪽에 둘 것 */
  aside?: ReactNode;

  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`relative ${className}`}>
      <div className="relative z-10 -mb-3 flex items-center justify-between gap-2 px-3">
        <p
          className={`
            shrink-0 rounded-lg border-[3px] border-game-black
            px-3 py-0.5 text-sm font-black
            ${SPEAKERS[speaker]}
          `}
        >
          {name}
        </p>

        {aside}
      </div>

      <div
        className="
          relative rounded-2xl border-4 border-game-black
          bg-white px-4 pb-3.5 pt-5
          text-game-black shadow-[0_5px_0_#100b19]
        "
      >
        {tail && (
          <span
            aria-hidden="true"
            className={`
              absolute h-4 w-4 rotate-45
              border-game-black bg-white
              ${TAILS[tail]} ${tailAt}
            `}
          />
        )}

        {children}
      </div>
    </div>
  );
}
