"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import StageCard from "./StageCard";
import type { Stage } from "@/types/game";

interface StageCarouselProps {
  stages: Stage[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onSelect: (stage: Stage) => void;
  hiddenUnlocked?: boolean;
}

export default function StageCarousel({
  stages,
  currentIndex,
  onIndexChange,
  onSelect,
  hiddenUnlocked = false,
}: StageCarouselProps) {
  const currentStage = stages[currentIndex];

  if (!currentStage) return null;

  /* 이전 스테이지 */
  const handlePrev = () => {
    const nextIndex =
      (currentIndex - 1 + stages.length) % stages.length;

    onIndexChange(nextIndex);
  };

  /* 다음 스테이지 */
  const handleNext = () => {
    const nextIndex = (currentIndex + 1) % stages.length;

    onIndexChange(nextIndex);
  };

  /* 히든 스테이지 잠금 여부 */
  const isLocked =
    currentStage.isHidden && !hiddenUnlocked;

  return (
    <section className="flex w-full flex-col items-center gap-5">

      {/* 카드 및 좌우 화살표 */}
      <div className="relative flex w-full items-center justify-center">

        {/* 왼쪽 화살표 */}
        <button
          type="button"
          aria-label="이전 스테이지"
          onClick={handlePrev}
          className="
            game-button absolute left-2 z-20
            flex h-16 w-11 items-center justify-center
            rounded-xl border-4 border-game-black
            bg-game-mint
            shadow-[0_5px_0_#100b19]
          "
        >
          <ChevronLeft
            size={36}
            strokeWidth={4}
            color="#100b19"
          />
        </button>

        {/* 캐릭터 카드 */}
        <div className="w-[68%]">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStage.id}
              initial={{
                opacity: 0,
                scale: 0.9,
              }}
              animate={{
                opacity: 1,
                scale: 1,
              }}
              exit={{
                opacity: 0,
                scale: 0.9,
              }}
              transition={{
                duration: 0.18,
              }}
              drag="x"
              dragConstraints={{
                left: 0,
                right: 0,
              }}
              dragElastic={0.25}
              style={{
                touchAction: "pan-y",
              }}
              onDragEnd={(_, info) => {
                if (info.offset.x < -50) {
                  handleNext();
                } else if (info.offset.x > 50) {
                  handlePrev();
                }
              }}
            >
              <StageCard
                stage={currentStage}
                isLocked={isLocked}
                onSelect={() => onSelect(currentStage)}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* 오른쪽 화살표 */}
        <button
          type="button"
          aria-label="다음 스테이지"
          onClick={handleNext}
          className="
            game-button absolute right-2 z-20
            flex h-16 w-11 items-center justify-center
            rounded-xl border-4 border-game-black
            bg-game-mint
            shadow-[0_5px_0_#100b19]
          "
        >
          <ChevronRight
            size={36}
            strokeWidth={4}
            color="#100b19"
          />
        </button>

      </div>

      {/* 하단 스테이지 위치 표시 */}
      <div className="flex items-center justify-center gap-2">

        {stages.map((stage, index) => (
          <button
            key={stage.id}
            type="button"
            aria-label={`${stage.id}번 스테이지`}
            aria-current={
              currentIndex === index ? "true" : undefined
            }
            onClick={() => onIndexChange(index)}
            className={`
              h-4 w-4 rounded-full
              border-[3px] border-game-black
              shadow-[0_2px_0_#100b19]
              transition-all duration-200
              ${
                currentIndex === index
                  ? "scale-125 bg-game-yellow"
                  : "bg-white"
              }
            `}
          />
        ))}

      </div>

    </section>
  );
}