"use client";

import { useState } from "react";
import Image from "next/image";
import { Star, Lock, UserRound } from "lucide-react";
import type { StageProgressItem } from "@/lib/server/contracts";
import type { Stage } from "@/types/game";

/* ========================================
   최애뺏기! 스테이지 카드
   8BIT ARCADE CARD
======================================== */

interface StageCardProps {
  stage: Stage;
  isLocked?: boolean;
  onSelect: () => void;

  /* 내 진행 기록. 불러오기 전에는 없다. */
  progress?: StageProgressItem;
}

/* ========================================
   스테이지별 배경 디자인
======================================== */

interface CardTheme {
  background: string;
  glow: string;
  ray: string;
  pattern: string;
  patternSize: string;
  sparkle: string;
  rotation: number;
}

/* ========================================
   캐릭터별 테마
======================================== */

const CARD_THEMES: Record<number, CardTheme> = {
  /* STAGE 01 - 이 과장 */

  1: {
    background:
      "linear-gradient(145deg, #FFD600, #FF7200 55%, #DC2700)",

    glow: "#FFF19A",

    ray: "rgba(255,245,160,0.38)",

    pattern:
      "radial-gradient(circle, rgba(122,30,0,0.25) 1.5px, transparent 1.8px)",

    patternSize: "8px 8px",

    sparkle: "#FFF68A",

    rotation: 55,
  },

  /* STAGE 02 - 정 사원 */

  2: {
    background:
      "linear-gradient(145deg, #FFF200, #FFAD00 55%, #F25A00)",

    glow: "#FFFCDD",

    ray: "rgba(255,255,255,0.20)",

    pattern: `
      conic-gradient(
        rgba(255,255,255,0.20) 25%,
        transparent 0 50%,
        rgba(255,255,255,0.20) 0 75%,
        transparent 0
      ),
      radial-gradient(
        circle,
        rgba(119,55,0,0.22) 1px,
        transparent 1.5px
      )
    `,

    patternSize: "32px 32px, 8px 8px",

    sparkle: "#FFFFFF",

    rotation: 65,
  },

  /* STAGE 03 - 최 대리 */

  3: {
    background:
      "linear-gradient(145deg, #FF7676, #FF1744 55%, #9C003D)",

    glow: "#FFD3CE",

    ray: "rgba(255,220,220,0.22)",

    pattern: `
      repeating-linear-gradient(
        -45deg,
        rgba(255,255,255,0.12) 0px,
        rgba(255,255,255,0.12) 5px,
        transparent 5px,
        transparent 15px
      ),
      radial-gradient(
        circle,
        rgba(110,0,35,0.22) 1.5px,
        transparent 1.8px
      )
    `,

    patternSize: "auto, 9px 9px",

    sparkle: "#FFE4ED",

    rotation: 58,
  },

  /* STAGE 04 - 명품 애호가 */

  4: {
    background:
      "linear-gradient(145deg, #FF91D8, #FF288C 55%, #97005F)",

    glow: "#FFF0FA",

    ray: "rgba(255,240,250,0.17)",

    pattern: `
      repeating-linear-gradient(
        45deg,
        transparent 0px,
        transparent 21px,
        rgba(255,255,255,0.27) 21px,
        rgba(255,255,255,0.27) 23px
      ),
      repeating-linear-gradient(
        -45deg,
        transparent 0px,
        transparent 21px,
        rgba(255,255,255,0.27) 21px,
        rgba(255,255,255,0.27) 23px
      )
    `,

    patternSize: "auto",

    sparkle: "#FFF4A8",

    rotation: 80,
  },

  /* STAGE 05 - 콘솔 게이머 */

  5: {
    background:
      "linear-gradient(145deg, #D600FF, #8500E8 55%, #36008C)",

    glow: "#F1ABFF",

    ray: "rgba(255,180,255,0.31)",

    pattern: `
      linear-gradient(
        rgba(255,255,255,0.18) 2px,
        transparent 2px
      ),
      linear-gradient(
        90deg,
        rgba(255,255,255,0.18) 2px,
        transparent 2px
      ),
      radial-gradient(
        circle,
        rgba(255,255,255,0.35) 1px,
        transparent 1.5px
      )
    `,

    patternSize:
      "26px 26px, 26px 26px, 8px 8px",

    sparkle: "#6CFFFF",

    rotation: 42,
  },

  /* STAGE 06 - 박 차장 */

  6: {
    background:
      "linear-gradient(145deg, #00D9FF, #2364FF 55%, #14268A)",

    glow: "#B4F7FF",

    ray: "rgba(180,245,255,0.23)",

    pattern: `
      linear-gradient(
        rgba(255,255,255,0.15) 1px,
        transparent 1px
      ),
      linear-gradient(
        90deg,
        rgba(255,255,255,0.15) 1px,
        transparent 1px
      ),
      repeating-linear-gradient(
        0deg,
        rgba(0,0,60,0.13) 0px,
        rgba(0,0,60,0.13) 2px,
        transparent 2px,
        transparent 5px
      )
    `,

    patternSize:
      "20px 20px, 20px 20px, auto",

    sparkle: "#CAFFFF",

    rotation: 70,
  },

  /* HIDDEN STAGE 07 - 김 부장 */

  7: {
    background:
      "linear-gradient(145deg, #A66A00, #382000 45%, #110B17 85%)",

    glow: "#FFD500",

    ray: "rgba(255,210,0,0.38)",

    pattern: `
      repeating-linear-gradient(
        45deg,
        transparent 0px,
        transparent 20px,
        rgba(255,220,80,0.19) 20px,
        rgba(255,220,80,0.19) 22px
      ),
      repeating-linear-gradient(
        -45deg,
        transparent 0px,
        transparent 20px,
        rgba(255,220,80,0.19) 20px,
        rgba(255,220,80,0.19) 22px
      ),
      radial-gradient(
        circle,
        rgba(255,240,140,0.5) 1px,
        transparent 1.5px
      )
    `,

    patternSize: "auto, auto, 10px 10px",

    sparkle: "#FFE85C",

    rotation: 35,
  },
};

/* ========================================
   픽셀 반짝임 위치

   랜덤 렌더링 없이 고정 배치
======================================== */

const SPARKLES = [
  {
    top: "8%",
    left: "79%",
    size: 19,
    delay: "0s",
  },
  {
    top: "25%",
    left: "10%",
    size: 12,
    delay: "0.7s",
  },
  {
    top: "37%",
    left: "87%",
    size: 16,
    delay: "1.4s",
  },
  {
    top: "55%",
    left: "6%",
    size: 19,
    delay: "0.3s",
  },
  {
    top: "71%",
    left: "84%",
    size: 12,
    delay: "1.8s",
  },
  {
    top: "87%",
    left: "15%",
    size: 14,
    delay: "1.1s",
  },
];

/* ========================================
   스테이지 카드
======================================== */

export default function StageCard({
  stage,
  isLocked = false,
  onSelect,
  progress,
}: StageCardProps) {
  const [failedImage, setFailedImage] =
    useState<string | null>(null);

  const theme =
    CARD_THEMES[stage.id] ?? CARD_THEMES[1];

  const isHiddenStage = stage.id === 7;

  return (
    <>
      {/* ====================================
          카드 애니메이션
      ==================================== */}

      <style>{`
        @keyframes ntr-card-rays {
          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }
        }

        @keyframes ntr-card-sparkle {
          0%, 100% {
            opacity: 0.25;
            transform: scale(0.55);
          }

          50% {
            opacity: 1;
            transform: scale(1.1);
          }
        }

        @keyframes ntr-card-glow {
          0%, 100% {
            opacity: 0.5;
          }

          50% {
            opacity: 0.85;
          }
        }

        @keyframes ntr-card-shine {
          0%, 55% {
            transform: translateX(-170%) skewX(-22deg);
            opacity: 0;
          }

          62% {
            opacity: 0.7;
          }

          82% {
            transform: translateX(420%) skewX(-22deg);
            opacity: 0;
          }

          100% {
            transform: translateX(420%) skewX(-22deg);
            opacity: 0;
          }
        }

        @keyframes ntr-card-hologram {
          0%, 100% {
            background-position: 0% 50%;
          }

          50% {
            background-position: 100% 50%;
          }
        }

        @keyframes ntr-card-gold {
          0%, 100% {
            box-shadow:
              0 9px 0 #100b19,
              0 0 12px rgba(255,215,0,0.45);
          }

          50% {
            box-shadow:
              0 9px 0 #100b19,
              0 0 25px rgba(255,215,0,0.9);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ntr-card-animation {
            animation: none !important;
          }
        }
      `}</style>

      <button
        type="button"
        onClick={onSelect}
        disabled={isLocked}
        className="
          game-button relative flex w-full flex-col
          overflow-hidden rounded-3xl
          border-[5px] border-game-black
          p-1
          shadow-[0_9px_0_#100b19]
          ntr-card-animation
        "
        style={{
          background: isHiddenStage
            ? "linear-gradient(135deg, #FFF7A0, #FFC400, #FFF8CE, #FFAA00)"
            : "#FFFFFF",

          animation:
            isHiddenStage && !isLocked
              ? "ntr-card-gold 2.5s ease-in-out infinite"
              : undefined,
        }}
      >
        {/* ==================================
            캐릭터 일러스트 영역
        ================================== */}

        <span
          className="
            relative block aspect-[3/4]
            w-full overflow-hidden
            rounded-t-2xl
            isolate
          "
          style={{
            background: theme.background,
          }}
        >
          {/* ==================================
              01. 회전 방사선
          ================================== */}

          <span
            aria-hidden="true"
            className="
              ntr-card-animation
              pointer-events-none
              absolute
            "
            style={{
              width: "220%",
              height: "220%",
              left: "-60%",
              top: "-60%",

              background: `
                repeating-conic-gradient(
                  from 0deg,
                  ${theme.ray} 0deg 5deg,
                  transparent 5deg 14deg,
                  ${theme.ray} 14deg 16deg,
                  transparent 16deg 24deg
                )
              `,

              animation:
                `ntr-card-rays ${theme.rotation}s linear infinite`,
            }}
          />

          {/* ==================================
              02. 캐릭터별 배경 패턴
          ================================== */}

          <span
            aria-hidden="true"
            className="
              pointer-events-none
              absolute inset-0
            "
            style={{
              backgroundImage: theme.pattern,
              backgroundSize: theme.patternSize,
            }}
          />

          {/* ==================================
              03. 캐릭터 뒤쪽 중앙 발광
          ================================== */}

          <span
            aria-hidden="true"
            className="
              ntr-card-animation
              pointer-events-none
              absolute inset-0
            "
            style={{
              background: `
                radial-gradient(
                  ellipse at 50% 45%,
                  ${theme.glow} 0%,
                  transparent 68%
                )
              `,

              animation:
                "ntr-card-glow 4s ease-in-out infinite",
            }}
          />

          {/* ==================================
              04. 외곽 비네팅
          ================================== */}

          <span
            aria-hidden="true"
            className="
              pointer-events-none
              absolute inset-0
            "
            style={{
              background: `
                radial-gradient(
                  ellipse at center,
                  transparent 40%,
                  rgba(0,0,0,0.08) 72%,
                  rgba(0,0,0,0.32) 100%
                )
              `,
            }}
          />

          {/* ==================================
              05. 픽셀 십자 반짝임
          ================================== */}

          {SPARKLES.map((sparkle, index) => (
            <span
              key={index}
              aria-hidden="true"
              className="
                ntr-card-animation
                pointer-events-none
                absolute
              "
              style={{
                top: sparkle.top,
                left: sparkle.left,
                width: sparkle.size,
                height: sparkle.size,

                backgroundColor: theme.sparkle,

                clipPath: `
                  polygon(
                    40% 0%,
                    60% 0%,
                    60% 30%,
                    70% 30%,
                    70% 40%,
                    100% 40%,
                    100% 60%,
                    70% 60%,
                    70% 70%,
                    60% 70%,
                    60% 100%,
                    40% 100%,
                    40% 70%,
                    30% 70%,
                    30% 60%,
                    0% 60%,
                    0% 40%,
                    30% 40%,
                    30% 30%,
                    40% 30%
                  )
                `,

                animation:
                  "ntr-card-sparkle 2.4s ease-in-out infinite",

                animationDelay: sparkle.delay,
              }}
            />
          ))}

          {/* ==================================
              06. 캐릭터 이미지
          ================================== */}

          {isLocked ? (
            <span
              className="
                absolute inset-0 z-[5]
                flex flex-col
                items-center justify-center
                gap-4 bg-black/70
              "
            >
              <Lock
                size={80}
                strokeWidth={2.5}
                className="text-yellow-300"
              />

              <span
                className="
                  text-sm font-black italic
                  tracking-[0.2em]
                  text-yellow-300
                "
              >
                LOCKED
              </span>
            </span>
          ) : failedImage !== stage.characterImage ? (
            <Image
              src={stage.characterImage}
              unoptimized
              alt={stage.title}
              fill
              loading="eager"
              sizes="(max-width: 480px) 70vw, 320px"
              draggable={false}
              className="
                game-image
                pointer-events-none
                z-[4]
                object-contain object-bottom
              "
              style={{
                filter:
                  "drop-shadow(0px 5px 3px rgba(25,0,40,0.4))",
              }}
              onError={() =>
                setFailedImage(stage.characterImage)
              }
            />
          ) : (
            <span
              className="
                absolute inset-0 z-[4]
                flex items-center justify-center
              "
            >
              <UserRound
                size={130}
                className="text-white/70"
              />
            </span>
          )}

          {/* ==================================
              07. 히든 스테이지 홀로그램
          ================================== */}

          {isHiddenStage && !isLocked && (
            <span
              aria-hidden="true"
              className="
                ntr-card-animation
                pointer-events-none
                absolute inset-0 z-[6]
              "
              style={{
                background: `
                  linear-gradient(
                    120deg,
                    transparent 10%,
                    rgba(255,230,0,0.13) 25%,
                    rgba(0,255,255,0.12) 40%,
                    rgba(255,0,180,0.12) 55%,
                    rgba(255,235,100,0.18) 70%,
                    transparent 90%
                  )
                `,

                backgroundSize: "300% 300%",

                animation:
                  "ntr-card-hologram 5s ease-in-out infinite",

                mixBlendMode: "screen",
              }}
            />
          )}

          {/* ==================================
              08. 카드 광택
          ================================== */}

          {!isLocked && (
            <span
              aria-hidden="true"
              className="
                ntr-card-animation
                pointer-events-none
                absolute z-[7]
              "
              style={{
                top: "-30%",
                left: 0,
                height: "160%",
                width: "44%",

                background: `
                  linear-gradient(
                    90deg,
                    transparent,
                    rgba(255,255,255,0.08),
                    rgba(255,255,255,0.38),
                    rgba(255,255,255,0.08),
                    transparent
                  )
                `,

                opacity: 0,

                animation: isHiddenStage
                  ? "ntr-card-shine 3.5s ease-in-out infinite"
                  : "ntr-card-shine 6s ease-in-out infinite",
              }}
            />
          )}

          {/* ==================================
              09. 스테이지 번호
          ================================== */}

          <span
            className="
              absolute top-3 left-3 z-10
              flex flex-col items-center
              rounded-xl border-[3px]
              border-yellow-300
              bg-game-black px-3 py-1
              font-black italic
              shadow-[0_4px_0_#100b19]
            "
          >
            <span className="text-xs text-white">
              {isHiddenStage ? "HIDDEN" : "STAGE"}
            </span>

            <span
              className="
                text-3xl leading-none
                text-game-yellow
              "
            >
              {isLocked
                ? "??"
                : String(stage.id).padStart(2, "0")}
            </span>
          </span>

          {/* 클리어 표시 */}

          {progress?.cleared && !isLocked && (
            <span
              className="
                absolute bottom-3 right-2 z-10
                -rotate-12 rounded-lg
                border-4 border-[#0B7A3E]
                bg-white/95 px-2.5 py-1
                text-center font-black italic
                leading-none text-[#0B7A3E]
                shadow-[0_4px_0_#100b19]
              "
            >
              <span className="block text-2xl">CLEAR</span>

              {progress.bestTurns !== null && (
                <span className="mt-0.5 block text-xs not-italic">
                  대화 {progress.bestTurns}번
                </span>
              )}
            </span>
          )}

          {/* 히든 스테이지 SSR 등급 */}

          {isHiddenStage && !isLocked && (
            <span
              className="
                absolute top-3 right-3 z-10
                rounded-lg
                border-[3px] border-black
                bg-yellow-300
                px-2 py-1
                text-lg font-black italic
                text-black
                shadow-[0_3px_0_#100b19]
              "
            >
              SSR
            </span>
          )}
        </span>

        {/* ==================================
            미션 이름 및 난이도
        ================================== */}

        <span
          className="
            relative flex w-full
            flex-col items-center
            justify-center gap-2
            overflow-hidden rounded-b-2xl
            border-t-4
            px-2 py-3
          "
          style={{
            background: isHiddenStage
              ? "linear-gradient(180deg, #342300, #100B19)"
              : "linear-gradient(180deg, #1B2050, #101337)",

            borderColor: isHiddenStage
              ? "#FFDF00"
              : "#FFFFFF",
          }}
        >
          {/* 하단 미세 도트 무늬 */}

          <span
            aria-hidden="true"
            className="
              pointer-events-none
              absolute inset-0
              opacity-10
            "
            style={{
              backgroundImage:
                "radial-gradient(circle, #FFFFFF 1px, transparent 1px)",

              backgroundSize: "6px 6px",
            }}
          />

          {/* 미션 이름 */}

          <span
            className="
              relative z-10
              text-xl font-black
              drop-shadow-md
            "
            style={{
              color: isHiddenStage
                ? "#FFDF00"
                : "#FFFFFF",
            }}
          >
            {isLocked
              ? "히든 스테이지"
              : stage.title}
          </span>

          {/* 난이도 별점 */}

          <span
            className="
              relative z-10
              flex justify-center gap-1
            "
          >
            {Array.from(
              { length: 5 },
              (_, index) => (
                <Star
                  key={index}
                  size={26}
                  strokeWidth={2.5}
                  stroke="#100b19"
                  fill={
                    !isLocked &&
                    index < stage.difficulty
                      ? "#FFDF00"
                      : "#A1A1AA"
                  }
                  style={{
                    filter:
                      !isLocked &&
                      index < stage.difficulty
                        ? "drop-shadow(0 2px 0 #D97706)"
                        : undefined,
                  }}
                />
              )
            )}
          </span>
        </span>
      </button>
    </>
  );
}