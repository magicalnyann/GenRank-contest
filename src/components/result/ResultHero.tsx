"use client";

import { motion } from "motion/react";
import { Award } from "lucide-react";

import { EndingTypeTag, NewTag } from "@/components/common/Tags";
import RankPlates from "@/components/duel/RankPlates";
import { RankSource } from "@/components/duel/SourceLine";
import { assetUrl } from "@/lib/assetUrl";
import {
  cardNumber,
  CHARACTER_NAMES,
  ENDING_TYPE_LABELS,
  stageLabel,
} from "@/lib/game/labels";
import { isWin, outcomeText, upsetText } from "@/lib/game/resultStory";
import { NO_RANK_GAME_NOTICE } from "@/lib/notices";

import type { GameResultResponse } from "@/lib/server/contracts";
import type { Stage } from "@/types/game";
import type { EndingType } from "@/types/taboo";

/* ========================================
   최애뺏기! - 승패와 엔딩 그림

   이긴 판의 바탕은 상대의 색이다. 히든 엔딩은 따로 색을 둔다.
======================================== */

const HEADLINES: Record<EndingType, string> = {
  success: "설득 성공",
  failure: "설득 실패",
  special: "특수 엔딩",
  hidden: "히든 엔딩",
};

const DARK_BACKGROUNDS: Record<Exclude<EndingType, "success">, string> = {
  failure: "#232A47",
  special: "#D6115F",
  hidden: "#6422B8",
};

export default function ResultHero({
  result,
  stage,
}: {
  result: GameResultResponse;
  stage: Stage;
}) {
  const { ending, endingType, matchup } = result;
  const isSuccess = endingType === "success";

  return (
    <header
      className={`
        comic-rays overflow-x-clip border-b-4 border-game-black
        ${
          isSuccess
            ? "text-game-black"
            : "text-white [--focus:var(--game-mint)] [--rays:rgb(255_255_255/0.09)]"
        }
      `}
      style={{
        backgroundColor: isSuccess
          ? stage.themeColor
          : DARK_BACKGROUNDS[endingType],
      }}
    >
      <div className="mx-auto max-w-5xl lg:grid lg:grid-cols-[400px_minmax(0,1fr)] lg:items-center lg:gap-10 lg:px-6 lg:py-10">
        <div className="relative mx-auto max-w-[520px] lg:max-w-none">
          {/* 휴대폰에서는 얼굴과 손에 든 것이 보이는 위쪽 넷 중 셋만 보여 준다. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={assetUrl(ending.imagePath)}
            alt={`${CHARACTER_NAMES[stage.id]}의 ${ENDING_TYPE_LABELS[endingType]} 그림`}
            width={1024}
            height={1536}
            className="aspect-[9/10] w-full border-b-4 border-game-black object-cover object-[50%_15%] min-[520px]:border-x-4 lg:aspect-[2/3] lg:rounded-2xl lg:border-4"
          />

          <motion.h1
            initial={{ scale: 1.5, opacity: 0, rotate: -6 }}
            animate={{ scale: 1, opacity: 1, rotate: -3 }}
            transition={{ type: "spring", stiffness: 340, damping: 22 }}
            className="absolute inset-x-0 -bottom-7 text-center text-[60px] font-black leading-none text-white lg:-bottom-9 lg:text-[80px]"
            style={{ WebkitTextStroke: "14px #100B19" }}
          >
            {HEADLINES[endingType]}
          </motion.h1>
        </div>

        <div className="px-4 pb-7 pt-12 lg:p-0">
          <p className="text-[15px] font-black">
            {stage.isHidden ? "HIDDEN STAGE" : stageLabel(stage.id)} ·{" "}
            {stage.title}
          </p>

          <p className="mt-1 text-[26px] font-black leading-[1.25] lg:text-[36px]">
            {outcomeText(result, stage)}
          </p>

          {matchup ? (
            <>
              <p className="mt-2 text-base font-bold leading-relaxed">
                {upsetText(isWin(endingType), matchup)}
              </p>

              <div className="mt-3">
                <RankPlates stage={stage} matchup={matchup} />
              </div>

              <RankSource matchup={matchup} className="mt-2.5" />
            </>
          ) : (
            <p className="mt-2 text-base font-bold leading-relaxed">
              {NO_RANK_GAME_NOTICE}
            </p>
          )}

          {/* 엔딩 카드 */}

          <section className="mt-5 rounded-2xl border-4 border-game-black bg-white p-4 text-game-black">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-black">
              <EndingTypeTag type={endingType} />
              도감 {cardNumber(ending.collectionNumber)}
              {ending.isNew && <NewTag>처음 봄</NewTag>}
            </p>

            <h2 className="mt-1.5 text-[22px] font-black leading-tight">
              {ending.title}
            </h2>

            <p className="mt-1 whitespace-pre-line text-[15px] font-bold leading-relaxed">
              {ending.description}
            </p>

            {ending.achievementTitle && (
              <p className="mt-2 flex items-center gap-1.5 text-[15px] font-black">
                <Award
                  aria-hidden="true"
                  size={19}
                  strokeWidth={3}
                  className="shrink-0"
                />
                칭호 「{ending.achievementTitle}」
              </p>
            )}
          </section>
        </div>
      </div>
    </header>
  );
}
