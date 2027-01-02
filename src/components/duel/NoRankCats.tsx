import Image from "next/image";

import { assetUrl } from "@/lib/assetUrl";
import { NO_RANK_CATS, NO_RANK_CATS_PLAY } from "@/lib/notices";

import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 순위를 받지 못했다고 알리는 픽셀 고양이

   순위판은 "?위"로 그대로 두고, 그 아래에서 까닭과 할 수 있는 일을 말한다.
======================================== */

/* 대결마다 다른 고양이 한 마리 */
export function RankCat({
  stageId,
  children,
}: {
  stageId: StageId;
  children: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <Image
        src={assetUrl(`/images/ui/genrank-cat-${stageId}.webp`)}
        alt=""
        width={360}
        height={180}
        loading="lazy"
        className="h-auto w-[112px] shrink-0 lg:w-[136px]"
      />

      <p className="font-pixel text-[15px] font-bold leading-snug lg:text-base">
        {children}
      </p>
    </div>
  );
}

/* 고양이 떼. 스테이지 선택의 순위판 아래에 놓는다. */
export function NoRankBanner({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex items-center gap-3 overflow-hidden rounded-xl bg-game-navy pr-3 text-white ${className}`}
    >
      <Image
        src={assetUrl("/images/ui/genrank-error.webp")}
        alt=""
        width={360}
        height={203}
        loading="lazy"
        className="h-auto w-[132px] shrink-0 lg:w-[160px]"
      />

      <p className="py-3 text-[15px] font-bold leading-snug">
        <span className="block font-pixel">{NO_RANK_CATS}</span>
        <span className="mt-1 block text-sm">{NO_RANK_CATS_PLAY}</span>
      </p>
    </div>
  );
}
