"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  Clapperboard,
  Trophy,
  Play,
  Lock,
  UserRound,
} from "lucide-react";

interface StageFooterProps {
  isLocked: boolean;
  onSelect: () => void;
}

export default function StageFooter({
  isLocked,
  onSelect,
}: StageFooterProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <footer className="relative z-20 flex w-full flex-col gap-3 px-3 pb-4">

      {/* SD 남주 및 스테이지 선택 버튼 */}
      <div className="flex w-full items-center justify-between gap-3">

        {/* 응원하는 SD 남주 */}
        <div className="animate-game-float relative aspect-square w-[28%]">

          {!imageError ? (
            <Image
              src="/images/ui/stage_sd_char.png"
              alt="응원하는 주인공"
              fill
              sizes="130px"
              className="game-image object-contain"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <UserRound
                size={64}
                color="#FFFFFF"
                strokeWidth={2.5}
              />
            </div>
          )}

        </div>

        {/* 스테이지 선택 버튼 */}
        <button
          type="button"
          onClick={onSelect}
          disabled={isLocked}
          className={`
            game-button flex flex-1
            items-center justify-center gap-2
            rounded-2xl border-4 border-white
            px-2 py-4
            text-xl font-black text-white
            shadow-[0_6px_0_#100b19]
            outline-4 outline-game-black
            ${
              isLocked
                ? "bg-gray-600"
                : "bg-game-pink"
            }
          `}
          style={{
            textShadow: "2px 3px 0px #100b19",
          }}
        >
          {isLocked ? (
            <>
              <Lock size={24} strokeWidth={3} />
              잠금 상태
            </>
          ) : (
            <>
              <Play
                size={28}
                fill="#FFFFFF"
                stroke="#100b19"
                strokeWidth={2.5}
              />
              스테이지 선택
            </>
          )}
        </button>

      </div>

      {/* 하단 메뉴 */}
      <nav
        aria-label="게임 메뉴"
        className="grid w-full grid-cols-3 gap-2"
      >

        {/* 역린 도감 */}
        <Link
          href="/collection?tab=taboos"
          className="
            game-button flex items-center
            justify-center gap-1
            rounded-xl border-[3px] border-game-black
            bg-game-mint py-3
            text-sm font-black text-game-black
            shadow-[0_4px_0_#100b19]
          "
        >
          <BookOpen
            size={22}
            strokeWidth={2.5}
          />
          역린 도감
        </Link>

        {/* 엔딩 도감 */}
        <Link
          href="/collection?tab=endings"
          className="
            game-button flex items-center
            justify-center gap-1
            rounded-xl border-[3px] border-game-black
            bg-[#9747FF] py-3
            text-sm font-black text-white
            shadow-[0_4px_0_#100b19]
          "
        >
          <Clapperboard
            size={22}
            strokeWidth={2.5}
          />
          엔딩 도감
        </Link>

        {/* 랭킹 */}
        <Link
          href="/ranking"
          className="
            game-button flex items-center
            justify-center gap-1
            rounded-xl border-[3px] border-game-black
            bg-game-yellow py-3
            text-sm font-black text-game-black
            shadow-[0_4px_0_#100b19]
          "
        >
          <Trophy
            size={22}
            strokeWidth={2.5}
          />
          랭킹
        </Link>

      </nav>
    </footer>
  );
}