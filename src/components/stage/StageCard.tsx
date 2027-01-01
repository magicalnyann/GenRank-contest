"use client";

import { useState } from "react";
import Image from "next/image";
import { Lock, UserRound } from "lucide-react";

import { assetUrl } from "@/lib/assetUrl";
import { CHARACTER_NAMES, stageLabel } from "@/lib/game/labels";

import type { StageProgressItem } from "@/lib/server/contracts";
import type { Stage } from "@/types/game";

/* ========================================
   최애뺏기! - 상대 카드

   스테이지의 색 한 가지에 방사선이 천천히 돈다.
======================================== */

export default function StageCard({
  stage,
  isLocked,
  progress,
  onSelect,
}: {
  stage: Stage;
  isLocked: boolean;

  /* 내 진행 기록. 불러오기 전에는 없다. */
  progress?: StageProgressItem;
  onSelect: () => void;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);

  const name = CHARACTER_NAMES[stage.id];
  const isCleared = !isLocked && progress?.cleared;

  return (
    <button
      type="button"
      disabled={isLocked}
      onClick={onSelect}
      aria-label={
        isLocked ? "잠긴 히든 스테이지" : `${name}에게 말 걸기, ${stage.title}`
      }
      className="
        game-button relative block aspect-[3/4] w-full
        overflow-hidden rounded-3xl
        border-[5px] border-game-black
        text-game-black shadow-[0_8px_0_#100b19]
        disabled:!filter-none
      "
      style={{ backgroundColor: isLocked ? "#45434F" : stage.themeColor }}
    >
      <span
        aria-hidden="true"
        className="
          absolute -left-1/2 -top-1/2 h-[200%] w-[200%]
          animate-[spin_70s_linear_infinite]
          motion-reduce:animate-none
        "
        style={{
          background:
            "repeating-conic-gradient(rgb(255 255 255 / 0.28) 0deg 7deg, transparent 7deg 14deg)",
        }}
      />

      <span aria-hidden="true" className="comic-dots absolute inset-0" />

      {isLocked ? (
        <span className="absolute inset-0 flex items-center justify-center pb-10">
          {/* 작은 휴대폰에서 카드가 줄면 자물쇠도 함께 줄어 위쪽 표와 겹치지 않는다. */}
          <Lock
            size={92}
            strokeWidth={2.5}
            className="h-auto w-[46%] max-w-[92px] text-game-yellow"
          />
        </span>
      ) : failedImage === stage.characterImage ? (
        <span className="absolute inset-0 flex items-center justify-center">
          <UserRound size={130} />
        </span>
      ) : (
        <Image
          key={stage.id}
          src={assetUrl(stage.characterImage)}
          alt=""
          fill
          loading="eager"
          sizes="300px"
          draggable={false}
          onError={() => setFailedImage(stage.characterImage)}
          className="game-image object-contain object-bottom"
        />
      )}

      <span className="absolute left-2.5 top-2.5 rounded-lg border-[3px] border-game-black bg-game-yellow px-2 py-0.5 text-sm font-black">
        {stage.isHidden ? "HIDDEN" : stageLabel(stage.id)}
      </span>

      {isCleared && (
        <span className="absolute bottom-14 right-2 -rotate-12 rounded-lg border-4 border-[#0B7A3E] bg-white px-2 py-1 text-center font-black leading-none text-[#0B7A3E]">
          <span className="block text-xl">이긴 상대</span>

          {progress.bestTurns !== null && (
            <span className="mt-1 block text-xs">
              대화 {progress.bestTurns}번
            </span>
          )}
        </span>
      )}

      <span className="absolute inset-x-0 bottom-0 border-t-4 border-game-black bg-white px-2 py-2 text-center text-lg font-black leading-tight">
        {isLocked ? "히든 스테이지" : stage.title}
      </span>
    </button>
  );
}
