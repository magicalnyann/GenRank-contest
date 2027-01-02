"use client";

import { ArrowLeft, Lock, MessageCircle } from "lucide-react";

import RankPlates from "@/components/duel/RankPlates";
import { dayLabel } from "@/lib/genrank/format";
import { withJosa } from "@/lib/korean";

import type { Matchup } from "@/lib/genrank/matchup";
import type { Stage } from "@/types/game";

/* ========================================
   최애뺏기! - 게임 화면 위쪽

   무엇을 권하는지, 이번 주 순위, 설득력, 남은 대화 횟수를 보여 준다.
======================================== */

/* 게이지 색이 바뀌어도 읽히게 글자를 여덟 방향에서 두른다. */
const OUTLINE = [
  "2px 0",
  "-2px 0",
  "0 2px",
  "0 -2px",
  "1.4px 1.4px",
  "-1.4px 1.4px",
  "1.4px -1.4px",
  "-1.4px -1.4px",
]
  .map((offset) => `${offset} 0 var(--game-black)`)
  .join(",");

export default function DuelHud({
  stage,
  matchup,
  persuasion,
  proofLimit,
  turnsLeft,
  totalTurns,
  onBack,
  backDisabled,
}: {
  stage: Stage;
  matchup: Matchup | null;
  persuasion: number;

  /* 지원군을 부르기 전까지 넘을 수 없는 선 */
  proofLimit: number | null;

  turnsLeft: number;
  totalTurns: number;
  onBack: () => void;
  backDisabled: boolean;
}) {
  const filled = Math.max(0, Math.min(100, persuasion));

  return (
    <header
      className="relative z-20 shrink-0 border-b-4 border-game-black bg-game-navy px-3 pb-2"
      style={{ paddingTop: "max(10px, env(safe-area-inset-top))" }}
    >
      {/* 넓은 화면에서는 아래 대화창과 같은 폭으로 가운데에 모은다. */}
      <div className="min-[1024px]:mx-auto min-[1024px]:max-w-[936px]">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="스테이지 선택으로 가기"
            onClick={onBack}
            disabled={backDisabled}
            className="
              game-button flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl border-[3px] border-game-black
              bg-game-mint text-game-black
            "
          >
            <ArrowLeft size={25} strokeWidth={4} />
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-black text-game-yellow">
              {stage.isHidden
                ? "HIDDEN STAGE"
                : `STAGE ${String(stage.id).padStart(2, "0")}`}{" "}
              {stage.title}
            </p>

            <h1 className="truncate text-lg font-black leading-tight text-white max-[340px]:text-[15px]">
              {withJosa(stage.targetBrand, "으로/로")} 바꾸기
            </h1>
          </div>

          <p className="flex shrink-0 items-center gap-1.5 rounded-lg bg-game-black px-2.5 py-2 font-black tabular-nums text-white">
            <span className="sr-only">
              남은 대화 {turnsLeft}번, 전체 {totalTurns}번
            </span>

            <MessageCircle
              aria-hidden="true"
              size={17}
              strokeWidth={3.5}
              className="text-game-mint"
            />

            <span aria-hidden="true" className="text-lg leading-none">
              <span className={turnsLeft <= 1 ? "text-[#FF6B8E]" : ""}>
                {turnsLeft}
              </span>
              <span className="text-sm text-white/70">/{totalTurns}</span>
            </span>
          </p>
        </div>

        <div className="mt-2 short:hidden">
          <RankPlates stage={stage} matchup={matchup} compact />
        </div>

        {/* 내 편 색이 상대 편 색을 밀어낸다. */}

        <div
          role="progressbar"
          aria-label="설득력"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={filled}
          className="relative mt-1.5 h-7 overflow-hidden rounded-lg border-[3px] border-game-black bg-game-rose"
        >
          <div
            className="h-full origin-left bg-game-mint transition-transform duration-500 ease-out"
            style={{ transform: `scaleX(${filled / 100})` }}
          />

          {proofLimit !== null && (
            <span
              className="absolute inset-y-0 flex items-center border-l-[3px] border-game-black bg-game-black/45 pl-1 text-white"
              style={{ left: `${proofLimit}%`, right: 0 }}
            >
              <Lock aria-hidden="true" size={14} strokeWidth={3.5} />
            </span>
          )}

          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center text-[15px] font-black tabular-nums text-white"
            style={{ textShadow: OUTLINE }}
          >
            설득력 {filled}%
          </span>
        </div>

        {matchup && (
          <p className="mt-1 text-center text-xs font-bold leading-tight text-white/85 short:hidden">
            AI 추천 순위 · {matchup.category.name}{" "}
            {matchup.category.total.toLocaleString("ko-KR")}개 중 ·{" "}
            {dayLabel(matchup.weekStart)} 주 ·{" "}
            <a
              href={matchup.category.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              GenRank.com
            </a>
          </p>
        )}
      </div>
    </header>
  );
}
