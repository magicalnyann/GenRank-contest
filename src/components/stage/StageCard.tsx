"use client";

import { useState } from "react";
import Image from "next/image";
import { Star, Lock, UserRound } from "lucide-react";
import type { Stage } from "@/types/game";

interface StageCardProps {
  stage: Stage;
  isLocked?: boolean;
  onSelect: () => void;
}

export default function StageCard({
  stage,
  isLocked = false,
  onSelect,
}: StageCardProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null);

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={isLocked}
      className="
        game-button relative flex w-full flex-col
        overflow-hidden rounded-3xl
        border-[5px] border-game-black
        bg-white p-1
        shadow-[0_9px_0_#100b19]
      "
    >
      {/* 캐릭터 일러스트 영역 */}
      <span
        className="relative block aspect-[3/4] w-full overflow-hidden rounded-t-2xl"
        style={{
          background: `radial-gradient(
            circle,
            #ffffff80 0%,
            ${stage.themeColor} 80%
          )`,
        }}
      >
        {/* 스테이지 번호 */}
        <span
          className="
            absolute top-3 left-3 z-10
            flex flex-col items-center
            rounded-xl border-[3px] border-yellow-300
            bg-game-black px-3 py-1
            font-black italic
          "
        >
          <span className="text-xs text-white">
            STAGE
          </span>

          <span className="text-3xl leading-none text-game-yellow">
            {isLocked
              ? "??"
              : String(stage.id).padStart(2, "0")}
          </span>
        </span>

        {/* 캐릭터 이미지 */}
        {isLocked ? (
          <span className="flex h-full items-center justify-center bg-black/70">
            <Lock size={80} className="text-white" />
          </span>
        ) : failedImage !== stage.characterImage ? (
          <Image
            src={stage.characterImage}
            unoptimized
            alt={stage.title}
            fill
            sizes="(max-width: 480px) 70vw, 320px"
            className="game-image object-contain object-bottom"
            onError={() => setFailedImage(stage.characterImage)}
          />
        ) : (
          <span className="flex h-full items-center justify-center">
            <UserRound
              size={130}
              className="text-white/70"
            />
          </span>
        )}
      </span>

      {/* 미션 이름 및 난이도 */}
      <span
        className="
          flex w-full flex-col items-center
          justify-center gap-2
          rounded-b-2xl border-t-4 border-white
          bg-[#101337] px-2 py-3
        "
      >
        <span className="text-xl font-black text-white">
          {isLocked ? "히든 스테이지" : stage.title}
        </span>

        {/* 난이도 */}
        <span className="flex justify-center gap-1">
          {Array.from({ length: 5 }, (_, index) => (
            <Star
              key={index}
              size={26}
              strokeWidth={2.5}
              stroke="#100b19"
              fill={
                !isLocked && index < stage.difficulty
                  ? "#FFDF00"
                  : "#A1A1AA"
              }
            />
          ))}
        </span>
      </span>
    </button>
  );
}