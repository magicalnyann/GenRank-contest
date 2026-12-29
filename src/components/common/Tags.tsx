import type { ReactNode } from "react";

import { ENDING_TYPE_LABELS, TABOO_LEVEL_LABELS } from "@/lib/game/labels";

import type { EndingType, TabooLevel } from "@/types/taboo";

/* ========================================
   최애뺏기! - 작은 꼬리표
======================================== */

function Tag({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-md border-2 border-game-black px-1.5 text-[13px] font-black leading-[1.45] ${className}`}
    >
      {children}
    </span>
  );
}

/* 처음 얻은 것 */
export function NewTag({ children = "NEW" }: { children?: ReactNode }) {
  return <Tag className="bg-game-mint text-game-black">{children}</Tag>;
}

const LEVEL_COLORS: Record<TabooLevel, string> = {
  normal: "bg-game-yellow text-game-black",
  danger: "bg-[#FF9A1F] text-game-black",
  critical: "bg-game-rose text-white",
  instant: "bg-game-black text-white",
  special: "bg-game-mint text-game-black",
};

export function TabooLevelTag({ level }: { level: TabooLevel }) {
  return <Tag className={LEVEL_COLORS[level]}>{TABOO_LEVEL_LABELS[level]}</Tag>;
}

const ENDING_COLORS: Record<EndingType, string> = {
  success: "bg-game-yellow text-game-black",
  failure: "bg-white text-game-black",
  special: "bg-game-rose text-white",
  hidden: "bg-[#6422B8] text-white",
};

export function EndingTypeTag({ type }: { type: EndingType }) {
  return <Tag className={ENDING_COLORS[type]}>{ENDING_TYPE_LABELS[type]}</Tag>;
}

/* 주인공 엔딩의 종류. 예: "노멀 엔딩" */
export function PlayerEndingTag({ children }: { children: ReactNode }) {
  return <Tag className="bg-game-black text-game-yellow">{children}</Tag>;
}
