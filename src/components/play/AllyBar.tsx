"use client";

import { Check, Megaphone } from "lucide-react";

import { withJosa } from "@/lib/korean";

import type { Matchup } from "@/lib/genrank/matchup";
import type { UsedAlly } from "@/store/gameStore";

/* ========================================
   최애뺏기! - AI 지원군 줄

   이번 주 GenRank 측정 질문에 답하면서 내가 권하는 브랜드를 꺼낸 AI 들이다.
   누르면 실제 답변이 열리고, 발언에 붙여 내밀 수 있다.
======================================== */

export default function AllyBar({
  matchup,
  used,
  attachedId,
  disabled,
  onOpen,
}: {
  matchup: Matchup;
  used: UsedAlly[];

  /* 지금 발언에 붙여 둔 지원군 */
  attachedId: string | null;

  disabled: boolean;
  onOpen: (modelId: string) => void;
}) {
  const { allies, maxCalls, target } = matchup;

  if (allies.length === 0) {
    return (
      <p className="rounded-lg bg-game-black/85 px-3 py-2 text-[13px] font-bold leading-snug text-white">
        이번 주에는 {withJosa(target.label, "을/를")} 꺼낸 AI가 한 곳도 없습니다.
        말로만 이겨야 합니다.
      </p>
    );
  }

  const calls = Math.min(maxCalls, allies.length);

  return (
    <div
      role="group"
      aria-label={`AI 지원군. ${calls}곳 가운데 ${used.length}곳을 불렀습니다.`}
      className="-mx-3 -mt-1 flex items-center gap-1.5 overflow-x-auto px-3 py-1 [scrollbar-width:none]"
    >
      <p
        aria-hidden="true"
        className="flex h-10 shrink-0 items-center gap-1 rounded-lg bg-game-black/85 px-2 text-[13px] font-black text-white"
      >
        <Megaphone size={15} strokeWidth={3} className="text-game-mint" />
        AI 지원군 {used.length}/{calls}
      </p>

      {allies.map((ally) => {
        const isUsed = used.some((item) => item.modelId === ally.modelId);
        const isAttached = attachedId === ally.modelId;

        return (
          <button
            key={ally.modelId}
            type="button"
            disabled={disabled}
            aria-pressed={isAttached}
            onClick={() => onOpen(ally.modelId)}
            className={`
              game-button flex h-10 shrink-0 items-center gap-1
              rounded-lg border-[3px] border-game-black
              px-2.5 text-[13px] font-black
              ${
                isUsed
                  ? "bg-[#B9B5C6] text-game-black"
                  : isAttached
                    ? "bg-game-yellow text-game-black"
                    : "bg-game-mint text-game-black"
              }
            `}
          >
            {(isUsed || isAttached) && (
              <Check aria-hidden="true" size={14} strokeWidth={4} />
            )}
            {ally.label}
            <span className="tabular-nums">
              {isUsed ? "부름" : `+${ally.points}`}
            </span>
          </button>
        );
      })}
    </div>
  );
}
