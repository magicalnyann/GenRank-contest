"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import StageCard from "./StageCard";
import type { StageProgressItem } from "@/lib/server/contracts";
import type { Stage } from "@/types/game";

/* ========================================
   최애뺏기! - 스테이지 선택
   src/components/stage/StageCarousel.tsx
======================================== */

interface StageCarouselProps {
  stages: Stage[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onSelect: (stage: Stage) => void;
  hiddenUnlocked?: boolean;

  /* 내 진행 기록. 불러오기 전에는 없다. */
  progress?: StageProgressItem[];
}

export default function StageCarousel({
  stages,
  currentIndex,
  onIndexChange,
  onSelect,
  hiddenUnlocked = false,
  progress,
}: StageCarouselProps) {
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const swiped = useRef(false);

  const currentStage = stages[currentIndex];

  if (!currentStage) {
    return (
      <div className="p-4 text-center font-bold text-black">
        스테이지 데이터 오류
      </div>
    );
  }

  /* ========================================
     첫 번째 / 마지막 스테이지 확인
  ======================================== */

  const isFirstStage = currentIndex === 0;

  const isLastStage =
    currentIndex === stages.length - 1;

  /* ========================================
     이전 카드 이동
  ======================================== */

  const handlePrev = () => {
    if (isFirstStage) return;

    onIndexChange(currentIndex - 1);
  };

  /* ========================================
     다음 카드 이동
     마지막 카드에서도 클릭 이벤트 유지
     이스터에그 777회 연타 대응
  ======================================== */

  const handleNext = () => {
    if (isLastStage) return;

    onIndexChange(currentIndex + 1);
  };

  /* ========================================
     히든 스테이지 잠금
  ======================================== */

  const isLocked =
    currentStage.isHidden && !hiddenUnlocked;

  return (
    <section
      className="relative flex w-full flex-col items-center gap-5"
      style={{
        zIndex: 10,
        pointerEvents: "auto",
      }}
    >
      {/* 카드 및 좌우 버튼 */}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          padding: "0 8px",
          gap: "6px",
        }}
      >
        {/* 왼쪽 화살표 */}

        <button
          type="button"
          aria-label="이전 스테이지"
          data-sound="off"
          disabled={isFirstStage}
          onClick={handlePrev}
          className={`
            flex h-16 w-11 shrink-0
            items-center justify-center
            rounded-xl border-4 border-game-black
            transition-all duration-150
            ${
              isFirstStage
                ? "cursor-not-allowed bg-gray-400 opacity-45 shadow-[0_3px_0_#100b19]"
                : "game-button bg-game-mint shadow-[0_5px_0_#100b19]"
            }
          `}
        >
          <ChevronLeft
            size={36}
            strokeWidth={4}
            color={isFirstStage ? "#555555" : "#100b19"}
          />
        </button>

        {/* ====================================
            캐릭터 카드
        ==================================== */}

        <div
          style={{
            width: "68%",

            /* 메뉴와 카드 제목(약 515px)을 뺀 높이에 그림이 들어가게 한다. */
            maxWidth:
              "clamp(190px, calc((100dvh - 515px) * 0.75), 330px)",
            minWidth: 0,
            position: "relative",
            touchAction: "pan-y",
          }}
          onTouchStart={(event) => {
            touchStartX.current =
              event.touches[0].clientX;

            touchStartY.current =
              event.touches[0].clientY;

            swiped.current = false;
          }}
          onTouchEnd={(event) => {
            const deltaX =
              event.changedTouches[0].clientX -
              touchStartX.current;

            const deltaY =
              event.changedTouches[0].clientY -
              touchStartY.current;

            if (
              Math.abs(deltaX) > 50 &&
              Math.abs(deltaX) > Math.abs(deltaY)
            ) {
              swiped.current = true;

              /* 왼쪽으로 스와이프 */

              if (deltaX < 0) {
                handleNext();
              }

              /* 오른쪽으로 스와이프 */

              else {
                handlePrev();
              }
            }
          }}
          onTouchCancel={() => {
            swiped.current = false;
          }}
          onClickCapture={(event) => {
            if (swiped.current && event.detail > 0) {
              event.preventDefault();
              event.stopPropagation();

              swiped.current = false;
            }
          }}
          onMouseDown={() => {
            swiped.current = false;
          }}
        >
          <StageCard
            key={currentStage.id}
            stage={currentStage}
            isLocked={isLocked}
            progress={progress?.find(
              (item) => item.stageId === currentStage.id
            )}
            onSelect={() => {
              if (!isLocked) {
                onSelect(currentStage);
              }
            }}
          />
        </div>

        {/* ====================================
            오른쪽 화살표

            마지막 스테이지에서는 이동만 차단
            이스터에그 클릭 감지를 위해
            disabled 속성 사용하지 않음
        ==================================== */}

        <button
          type="button"
          aria-label="다음 스테이지"
          data-sound="off"
          aria-disabled={isLastStage}
          onClick={handleNext}
          style={{
            touchAction: "manipulation",
          }}
          className={`
            flex h-16 w-11 shrink-0
            items-center justify-center
            rounded-xl border-4 border-game-black
            select-none
            transition-all duration-150
            ${
              isLastStage
                ? "cursor-default bg-gray-400 opacity-45 shadow-[0_3px_0_#100b19]"
                : "game-button bg-game-mint shadow-[0_5px_0_#100b19]"
            }
          `}
        >
          <ChevronRight
            size={36}
            strokeWidth={4}
            color={isLastStage ? "#555555" : "#100b19"}
          />
        </button>
      </div>

      {/* ====================================
          하단 스테이지 선택 동그라미
      ==================================== */}

      <div className="flex items-center justify-center gap-1">
        {stages.map((stage, index) => (
          <button
            key={stage.id}
            type="button"
            aria-label={`${stage.id}번 스테이지`}
            aria-current={
              currentIndex === index
                ? "true"
                : undefined
            }
            onClick={() => onIndexChange(index)}
            className="flex h-8 w-7 items-center justify-center"
          >
            <span
              className={`
                block h-4 w-4 rounded-full
                border-[3px] border-game-black
                shadow-[0_2px_0_#100b19]
                transition-all duration-150
                ${
                  currentIndex === index
                    ? "scale-125 bg-game-yellow"
                    : progress?.some(
                          (item) =>
                            item.stageId === stage.id &&
                            item.cleared
                        )
                      ? "bg-[#36E589]"
                      : "bg-white"
                }
              `}
            />
          </button>
        ))}
      </div>
    </section>
  );
}