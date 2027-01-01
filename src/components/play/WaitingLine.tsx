"use client";

import { useEffect, useState } from "react";

import { withJosa } from "@/lib/korean";
import { SLOW_AFTER_MS, SLOW_NOTICE } from "@/lib/notices";

/* ========================================
   최애뺏기! - 상대의 대답을 기다리는 동안

   방금 한 말과 지금 무엇을 기다리는지 보여 주고,
   오래 걸리면 그것도 알린다.
======================================== */

export default function WaitingLine({
  npcName,
  message,
  allyLabel,
}: {
  npcName: string;

  /* 방금 한 말. 지난 대화를 불러오는 중이면 null */
  message: string | null;

  allyLabel: string | null;
}) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="min-h-[72px]">
      {message && (
        <p className="line-clamp-2 break-words text-sm font-bold leading-snug text-game-black/70">
          나: {message}
          {allyLabel && ` (${allyLabel}의 답변을 함께 내밀었습니다)`}
        </p>
      )}

      <p role="status" className="mt-1.5 text-base font-black">
        {message
          ? `${withJosa(npcName, "이/가")} 생각하고 있습니다`
          : "지난 대화를 불러오고 있습니다"}
        <span aria-hidden="true">
          {[0, 200, 400].map((delay) => (
            <span
              key={delay}
              className="animate-game-blink"
              style={{ animationDelay: `${delay}ms` }}
            >
              .
            </span>
          ))}
        </span>
      </p>

      {isSlow && (
        <p className="mt-1 text-[13px] font-bold text-game-black/70">
          {SLOW_NOTICE}
        </p>
      )}
    </div>
  );
}
