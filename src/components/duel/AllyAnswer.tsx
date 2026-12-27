import SpeechBubble from "./SpeechBubble";

import { answerSummary, missingQuoteText } from "@/lib/game/testimony";

import type { ReactNode } from "react";
import type { Ally } from "@/lib/game/allies";

/* ========================================
   최애뺏기! - AI 서비스가 실제로 한 답변

   따온 글과 횟수, 순서는 GenRank.com 이 측정한 그대로다.
======================================== */

export default function AllyAnswer({
  ally,
  aside,
  className,
  children,
}: {
  ally: Pick<
    Ally,
    | "label"
    | "name"
    | "trials"
    | "mentions"
    | "meanRank"
    | "inLatest"
    | "quote"
  >;

  /* 이름표 오른쪽에 둘 것 */
  aside?: ReactNode;

  className?: string;

  /* 말풍선 아래쪽에 덧붙일 것 */
  children?: ReactNode;
}) {
  return (
    <SpeechBubble
      speaker="ally"
      name={ally.label}
      aside={aside}
      className={className}
    >
      <p className="break-words text-[15px] font-bold leading-relaxed">
        {ally.quote ? `“${ally.quote}”` : missingQuoteText(ally.inLatest)}
      </p>

      <p className="mt-2 border-t-2 border-game-black/15 pt-2 text-xs font-bold text-game-black/75">
        {ally.name} · {answerSummary(ally)}
      </p>

      {children}
    </SpeechBubble>
  );
}
