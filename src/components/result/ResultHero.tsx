"use client";

import { motion } from "motion/react";
import { Award } from "lucide-react";

import { EndingTypeTag, NewTag } from "@/components/common/Tags";
import RankPlates from "@/components/duel/RankPlates";
import { RankSource } from "@/components/duel/SourceLine";
import {
  cardNumber,
  CHARACTER_NAMES,
  ENDING_TYPE_LABELS,
  stageLabel,
} from "@/lib/game/labels";
import { outcomeText, upsetText } from "@/lib/game/resultStory";

import type { GameResultResponse } from "@/lib/server/contracts";
import type { Stage } from "@/types/game";
import type { EndingType } from "@/types/taboo";

/* ========================================
   최애뺏기! - 승패와 엔딩 그림

   바탕은 엔딩 그림의 색을 그대로 잇는다.
======================================== */

const HEADLINES: Record<EndingType, string> = {
  success: "설득 성공",
  failure: "설득 실패",
  special: "특수 엔딩",
};

const DARK_BACKGROUNDS: Record<Exclude<EndingType, "success">, string> = {
  failure: "#232A47",
  special: "#DC004C",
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
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ending.imagePath}
            alt={`${CHARACTER_NAMES[stage.id]}의 ${ENDING_TYPE_LABELS[endingType]} 그림`}
            width={800}
            height={1200}
            className="mx-auto aspect-square w-full max-w-[520px] object-cover object-[50%_46%] lg:aspect-[4/5] lg:rounded-2xl lg:border-4 lg:border-game-black"
          />

          <motion.h1
            initial={{ scale: 1.5, opacity: 0, rotate: -6 }}
            animate={{ scale: 1, opacity: 1, rotate: -3 }}
            transition={{ type: "spring", stiffness: 340, damping: 22 }}
            className="absolute inset-x-0 -bottom-12 text-center text-[60px] font-black leading-none text-white lg:-bottom-9 lg:text-[80px]"
            style={{ WebkitTextStroke: "14px #100B19" }}
          >
            {HEADLINES[endingType]}
          </motion.h1>
        </div>

        <div className="px-4 pb-7 pt-[68px] lg:p-0">
          <p className="text-[15px] font-black">
            {stage.isHidden ? "HIDDEN STAGE" : stageLabel(stage.id)} ·{" "}
            {stage.title}
          </p>

          <p className="mt-1 text-[26px] font-black leading-[1.25] lg:text-[36px]">
            {outcomeText(result, stage)}
          </p>

          {matchup && (
            <>
              <p className="mt-2 text-base font-bold leading-relaxed">
                {upsetText(isSuccess, matchup)}
              </p>

              <div className="mt-3">
                <RankPlates matchup={matchup} />
              </div>

              <RankSource matchup={matchup} className="mt-2.5" />
            </>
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

            <p className="mt-1 text-[15px] font-bold leading-relaxed">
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
