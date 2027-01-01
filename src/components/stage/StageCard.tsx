"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import { Press_Start_2P } from "next/font/google";
import { Lock, UserRound } from "lucide-react";

import { assetUrl } from "@/lib/assetUrl";
import { CHARACTER_NAMES } from "@/lib/game/labels";

import type { StageProgressItem } from "@/lib/server/contracts";
import type { Stage } from "@/types/game";

/* ========================================
   최애뺏기! - 상대 카드
======================================== */

const pixelFont = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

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
  const [failedImage, setFailedImage] =
    useState<string | null>(null);

  const name = CHARACTER_NAMES[stage.id];

  const isCleared = !isLocked && progress?.cleared;
  const isGoldCard = stage.id === 7;

  const frameColor = isGoldCard
    ? "#FFD700"
    : stage.themeColor;

  return (
    <div className="flex w-full flex-col items-center gap-3">

      {/* 01. STAGE 픽셀 타이틀 */}

      <span
        className={`
          ${pixelFont.className}
          relative z-10 w-full
          select-none whitespace-nowrap
          text-center text-[18px] leading-[1.4]
          lg:text-[20px] lg:tracking-[-0.5px]
        `}
        style={{
          color: stage.isHidden ? "#FF304F" : "#FFFFFF",
          WebkitTextStroke: "1.5px #100B19",
          paintOrder: "stroke fill",
          textShadow: stage.isHidden
            ? "2px 3px 0px #100B19"
            : "2px 3px 0px #FF005D",
        }}
      >
        {stage.isHidden
          ? "HIDDEN"
          : `STAGE ${String(stage.id).padStart(2, "0")}`}
      </span>

      {/* 02. 캐릭터 카드 */}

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
          relative block aspect-[3/4] w-full
          overflow-hidden
          disabled:!filter-none
          ${isGoldCard ? "is-gold" : ""}
        `}
        style={
          {
            "--stage-frame": frameColor,
            backgroundColor: isLocked
              ? "#45434F"
              : stage.themeColor,
          } as CSSProperties
        }
      >

        {/* 03. 회전하는 방사선 */}

        <span
          aria-hidden="true"
          className="
            absolute -left-1/2 -top-1/2
            h-[200%] w-[200%]
            animate-[spin_70s_linear_infinite]
            motion-reduce:animate-none
          "
          style={{
            background:
              "repeating-conic-gradient(rgb(255 255 255 / 0.28) 0deg 7deg, transparent 7deg 14deg)",
          }}
        />

        {/* 04. 만화 도트 패턴 */}

        <span
          aria-hidden="true"
          className="comic-dots absolute inset-0"
        />

        {/* 05. 캐릭터 이미지 */}

        {isLocked ? (
          <span className="absolute inset-0 flex items-center justify-center">
            <Lock
              size={92}
              strokeWidth={2.5}
              className="text-game-yellow"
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

        {/* 06. 카드 광택 */}

        <span
          aria-hidden="true"
          className="
            stage-card-shine
            pointer-events-none
            absolute inset-0 z-[2]
          "
        />

        {/* 07. 픽셀 키라키라 */}

        {!isLocked && (
          <span
            aria-hidden="true"
            className="
              pointer-events-none
              absolute inset-0 z-[3]
            "
          >
            <span className="stage-sparkle sparkle-1" />
            <span className="stage-sparkle sparkle-2" />
            <span className="stage-sparkle sparkle-3" />
            <span className="stage-sparkle sparkle-4" />
          </span>
        )}

        {/* 08. 설득 성공 도장 */}

        {isCleared && (
          <span
            className="
              absolute bottom-3 right-2 z-10
              -rotate-12 rounded-lg
              border-[3px] border-[#0B7A3E]
              bg-white px-2 py-1
              text-center font-black
              leading-none text-[#0B7A3E]
            "
          >
            <span className="block text-lg">
              설득 성공!
            </span>

            {progress.bestTurns !== null && (
              <span className="mt-1 block text-xs">
                최단 {progress.bestTurns}턴
              </span>
            )}
          </span>
        )}

      </button>

      {/* 09. 카드 바깥 스테이지 제목 */}

      <span
        className="
          block w-full
          text-center
          text-[16px] lg:text-[18px]
          font-bold leading-tight
          text-game-black
        "
        style={{
          fontFamily: "Galmuri11, sans-serif",
          textShadow: "1px 1px 0 #FFFFFF",
        }}
      >
        {isLocked ? "히든 스테이지" : stage.title}
      </span>

    </div>
  );
}