import type { ReactNode } from "react";

/* ========================================
   최애뺏기! - 만화의 해설 상자

   등장인물의 말이 아닌 설명은 이 모양으로 적는다.
======================================== */

export default function Caption({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`border-[3px] border-game-black bg-game-yellow px-3 py-2 text-[15px] font-black leading-snug text-game-black ${className}`}
    >
      {children}
    </div>
  );
}
