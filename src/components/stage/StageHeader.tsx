"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Heart,
  RefreshCw,
} from "lucide-react";

interface StageHeaderProps {
  clearedCount: number;
  totalCount: number;
  isMuted: boolean;
  onToggleSound: () => void;
}

export default function StageHeader({
  clearedCount,
  totalCount,
  isMuted,
  onToggleSound,
}: StageHeaderProps) {
  return (
    <header className="relative z-20 flex w-full flex-col items-center gap-2 px-3 pt-3">

      {/* 상단 메뉴 */}
      <div className="flex w-full items-center justify-between">

        {/* 뒤로가기 */}
        <Link
          href="/"
          aria-label="메인 화면으로 돌아가기"
          className="
            game-button flex h-11 w-11
            shrink-0 items-center justify-center
            rounded-xl border-4 border-game-black
            bg-game-mint
            shadow-[0_4px_0_#100b19]
          "
        >
          <ArrowLeft
            size={28}
            strokeWidth={3.5}
            color="#100b19"
          />
        </Link>

        {/* 스테이지 선택 타이틀 */}
        <h1
          className="
            text-center text-[clamp(20px,6vw,30px)]
            font-black italic tracking-tight
            text-white
          "
          style={{
            WebkitTextStroke: "1.5px #100b19",
            textShadow: "3px 4px 0px #100b19",
          }}
        >
          STAGE SELECT
        </h1>

        {/* 사운드 버튼 */}
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={isMuted ? "소리 켜기" : "소리 끄기"}
          aria-pressed={isMuted}
          className="
            game-button flex h-11 w-11
            shrink-0 items-center justify-center
            rounded-xl border-4 border-game-black
            bg-game-mint
            shadow-[0_4px_0_#100b19]
          "
        >
          {isMuted ? (
            <VolumeX
              size={26}
              strokeWidth={3}
              color="#100b19"
            />
          ) : (
            <Volume2
              size={26}
              strokeWidth={3}
              color="#100b19"
            />
          )}
        </button>

      </div>

      {/* 전체 스테이지 클리어 현황 */}
      <div
        className="
          mt-1 flex items-center justify-center
          gap-3 rounded-xl
          border-[3px] border-white
          bg-[#101337] px-5 py-1
          shadow-[0_3px_0_#100b19]
          outline-3 outline-game-black
        "
      >
        {/* 교환 화살표 */}
        <RefreshCw
          size={24}
          strokeWidth={3.5}
          color="#FFDF00"
        />

        {/* 하트 */}
        <Heart
          size={25}
          fill="#FF174D"
          stroke="#100b19"
          strokeWidth={2}
        />

        {/* 클리어 카운트 */}
        <span
          className="
            text-xl font-black
            tracking-widest text-white
          "
          aria-label={`전체 ${totalCount}개 중 ${clearedCount}개 클리어`}
        >
          {clearedCount}/{totalCount}
        </span>
      </div>

    </header>
  );
}