"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import { Lock, UserRound } from "lucide-react";

import { assetUrl } from "@/lib/assetUrl";
import { CHARACTER_NAMES, stageLabel } from "@/lib/game/labels";

import type { StageProgressItem } from "@/lib/server/contracts";
import type { Stage } from "@/types/game";

/* ========================================
   최애뺏기! - 상대 카드

   스테이지 번호는 카드 위에, 제목은 카드 아래에 두어 상대를 가리지 않는다.
======================================== */

export default function StageCard({
  stage,
  isLocked,
  progress,
  onSelect,
}: {
  stage: Stage;
  isLocked: boolean;
  progress?: StageProgressItem;
  onSelect: () => void;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);

  const name = CHARACTER_NAMES[stage.id];
  const isCleared = !isLocked && progress?.cleared;

  return (
    <div className="flex flex-col items-center gap-2 short:gap-1.5">
      <span
        className="w-full select-none whitespace-nowrap text-center font-arcade text-[18px] leading-[1.4] lg:text-[20px] lg:tracking-[-0.5px]"
        style={{
          color: stage.isHidden ? "#FF304F" : "#FFFFFF",
          WebkitTextStroke: "1.5px #100B19",
          textShadow: stage.isHidden
            ? "2px 3px 0 #100B19"
            : "2px 3px 0 #FF005D",
        }}
      >
        {stage.isHidden ? "HIDDEN" : stageLabel(stage.id)}
      </span>

      <button
        type="button"
        disabled={isLocked}
        onClick={onSelect}
        aria-label={
          isLocked
            ? "잠긴 히든 스테이지"
            : `${name}에게 말 걸기, ${stage.title}`
        }
        className={`
          game-button stage-character-card
          relative block aspect-[3/4] w-full overflow-hidden
          text-game-black disabled:!filter-none
          ${stage.isHidden ? "is-gold" : ""}
        `}
        style={
          {
            "--stage-frame": stage.isHidden ? "#FFD700" : stage.themeColor,
            backgroundColor: isLocked ? "#45434F" : stage.themeColor,
          } as CSSProperties
        }
      >
        {/* 상대 뒤에서 아주 천천히 도는 방사선 */}
        <span
          aria-hidden="true"
          className="absolute -left-1/2 -top-1/2 h-[200%] w-[200%] animate-[spin_70s_linear_infinite] motion-reduce:animate-none"
          style={{
            background:
              "repeating-conic-gradient(rgb(255 255 255 / 0.28) 0deg 7deg, transparent 7deg 14deg)",
          }}
        />

        <span aria-hidden="true" className="comic-dots absolute inset-0" />

        {isLocked ? (
          <span className="absolute inset-0 flex items-center justify-center">
            {/* 작은 휴대폰에서 카드가 줄면 자물쇠도 함께 줄어든다. */}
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

        <span
          aria-hidden="true"
          className="stage-card-shine pointer-events-none absolute inset-0 z-[2]"
        />

        {!isLocked && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[3]"
          >
            <span className="stage-sparkle sparkle-1" />
            <span className="stage-sparkle sparkle-2" />
            <span className="stage-sparkle sparkle-3" />
            <span className="stage-sparkle sparkle-4" />
          </span>
        )}

        {isCleared && (
          <span className="absolute bottom-3 right-3 z-10 -rotate-12 rounded-lg border-[3px] border-[#0B7A3E] bg-white px-2 py-1 text-center font-black leading-none text-[#0B7A3E]">
            <span className="block text-lg">설득 성공!</span>

            {progress.bestTurns !== null && (
              <span className="mt-1 block text-xs">
                최단 {progress.bestTurns}턴
              </span>
            )}
          </span>
        )}
      </button>

      {/* 세로가 짧은 휴대폰에서는 시작 버튼이 먼저 보이도록 뺀다. */}
      <span
        className="block w-full text-center font-pixel text-[16px] font-bold leading-tight text-game-black short:hidden lg:text-[18px]"
        style={{ textShadow: "1px 1px 0 #FFFFFF" }}
      >
        {isLocked ? "히든 스테이지" : stage.title}
      </span>
    </div>
  );
}
