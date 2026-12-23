"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";

import {
  ArrowLeft,
  Volume2,
  VolumeX,
  LockKeyhole,
  Clapperboard,
} from "lucide-react";

/* ========================================
   최애뺏기! - 엔딩 도감
======================================== */

export default function EndingCollectionPage() {
  const totalEndings = 21;
  const discoveredCount = 0;

  const [isMuted, setIsMuted] = useState(false);

  /* ========================================
     공용 BGM 음소거 상태 동기화
  ======================================== */

  useEffect(() => {
    const audio = document.getElementById(
      "menu-bgm"
    ) as HTMLAudioElement | null;

    if (!audio) return;

    const syncMute = () => {
      setIsMuted(audio.muted);
    };

    syncMute();

    audio.addEventListener(
      "volumechange",
      syncMute
    );

    return () => {
      audio.removeEventListener(
        "volumechange",
        syncMute
      );
    };
  }, []);

  /* ========================================
     공용 BGM 음소거 버튼
  ======================================== */

  const handleToggleSound = () => {
    const audio = document.getElementById(
      "menu-bgm"
    ) as HTMLAudioElement | null;

    if (!audio) return;

    audio.muted = !audio.muted;

    setIsMuted(audio.muted);

    if (!audio.muted && audio.paused) {
      void audio.play().catch(() => {});
    }
  };

  /* ========================================
     수집 진행률
  ======================================== */

  const progress =
    (discoveredCount / totalEndings) * 100;

  return (
    <main
      className="
        game-safe-area relative mx-auto
        flex h-dvh w-full max-w-[480px]
        flex-col overflow-hidden
      "
      style={{
        background:
          "linear-gradient(180deg, #A240FF 0%, #7600DB 35%, #480093 70%, #21003D 100%)",
      }}
    >
      {/* 방사형 배경 */}

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "repeating-conic-gradient(from 0deg at 50% 20%, #ffffff14 0deg 5deg, transparent 5deg 15deg)",
        }}
      />

      {/* 도트 패턴 */}

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(#ffffff30 1.5px, transparent 1.5px)",
          backgroundSize: "14px 14px",
        }}
      />

      {/* ========================================
          상단 고정 헤더
      ======================================== */}

      <header className="relative z-20 shrink-0 px-4 pt-4 pb-3">

        <div className="flex items-center justify-between">

          {/* 뒤로가기 */}

          <Link
            href="/stages"
            aria-label="스테이지 선택으로 돌아가기"
            className="
              game-button flex h-12 w-12
              items-center justify-center
              rounded-xl border-4 border-[#100b19]
              bg-[#00E5FF] text-[#100b19]
              shadow-[0_5px_0_#100b19]
              transition-transform
              active:translate-y-1
            "
          >
            <ArrowLeft
              size={28}
              strokeWidth={4}
            />
          </Link>

          {/* 도감 제목 */}

          <div className="flex flex-col items-center">

            <h1
              className="
                text-[clamp(24px,7vw,34px)]
                font-black tracking-tight text-white
              "
              style={{
                textShadow:
                  "3px 3px 0 #100b19, -2px -2px 0 #100b19, 2px -2px 0 #100b19, -2px 2px 0 #100b19",
              }}
            >
              엔딩 도감
            </h1>

            <span
              className="
                text-[11px] font-black italic
                tracking-widest text-yellow-300
              "
              style={{
                textShadow: "2px 2px 0 #100b19",
              }}
            >
              ENDING COLLECTION
            </span>

          </div>

          {/* 사운드 버튼 */}

          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={
              isMuted ? "소리 켜기" : "소리 끄기"
            }
            aria-pressed={isMuted}
            className="
              game-button flex h-12 w-12
              items-center justify-center
              rounded-xl border-4 border-[#100b19]
              bg-[#00E5FF] text-[#100b19]
              shadow-[0_5px_0_#100b19]
              transition-transform
              active:translate-y-1
            "
          >
            {isMuted ? (
              <VolumeX
                size={26}
                strokeWidth={3}
              />
            ) : (
              <Volume2
                size={26}
                strokeWidth={3}
              />
            )}
          </button>

        </div>

        {/* ========================================
            엔딩 수집 진행도
        ======================================== */}

        <div
          className="
            mt-5 rounded-xl border-4
            border-[#100b19] bg-[#19112F]
            p-3 shadow-[0_5px_0_#100b19]
          "
        >
          <div className="mb-2 flex items-center justify-between">

            <div className="flex items-center gap-2">

              <Clapperboard
                size={23}
                color="#FFD700"
                strokeWidth={2.5}
              />

              <span className="text-base font-black text-white">
                엔딩 수집
              </span>

            </div>

            <div className="flex items-center gap-2">

              <span className="text-xl font-black text-yellow-300">
                {discoveredCount}
              </span>

              <span className="font-black text-white">
                / {totalEndings}
              </span>

            </div>
          </div>

          {/* 프로그레스 바 */}

          <div
            role="progressbar"
            aria-label="엔딩 수집 진행률"
            aria-valuenow={discoveredCount}
            aria-valuemin={0}
            aria-valuemax={totalEndings}
            className="
              h-4 overflow-hidden rounded-sm
              border-2 border-black bg-[#40345C]
            "
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5 }}
              className="h-full"
              style={{
                background:
                  "linear-gradient(90deg, #FF9800, #FFEA00)",
              }}
            />
          </div>

        </div>
      </header>

      {/* ========================================
          엔딩 카드 목록
          가로 3열 / 세로 7행 / 전체 21장
      ======================================== */}

      <section
        className="
          relative z-10 min-h-0 flex-1
          overflow-y-auto overscroll-contain
          px-4 pt-3 pb-8
        "
      >
        <div className="grid grid-cols-3 gap-3">

          {Array.from(
            { length: totalEndings },
            (_, index) => (
              <EndingCard
                key={index + 1}
                number={index + 1}
              />
            )
          )}

        </div>
      </section>
    </main>
  );
}

/* ========================================
   엔딩 잠금 카드
======================================== */

interface EndingCardProps {
  number: number;
}

function EndingCard({ number }: EndingCardProps) {
  const [shaking, setShaking] = useState(false);

  return (
    <motion.button
      type="button"
      aria-label={`미획득 엔딩 ${number}번`}
      onClick={() => setShaking(true)}
      animate={{
        x: shaking
          ? [0, -5, 5, -4, 4, 0]
          : 0,
      }}
      transition={{
        duration: 0.3,
      }}
      onAnimationComplete={() =>
        setShaking(false)
      }
      className="
        relative flex aspect-[2/3] w-full
        flex-col items-center justify-between
        overflow-hidden rounded-xl
        border-[3px] border-[#100b19]
        px-2 py-3
        shadow-[0_5px_0_#100b19]
      "
      style={{
        background:
          "linear-gradient(145deg, #462867 0%, #2B1746 50%, #160D29 100%)",
      }}
    >
      {/* 골드 내부 테두리 */}

      <div
        className="
          pointer-events-none absolute inset-1
          rounded-lg border-2 border-[#E8BA48]
        "
      />

      {/* 카드 체크 패턴 */}

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "repeating-conic-gradient(#ffffff08 0% 25%, transparent 0% 50%)",
          backgroundSize: "16px 16px",
        }}
      />

      {/* 카드 광택 */}

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(135deg, #ffffff10 0%, transparent 45%, transparent 100%)",
        }}
      />

      {/* 카드 번호 */}

      <span
        className="
          relative z-10 font-mono
          text-xs font-black text-[#FFD76A]
        "
      >
        No.{String(number).padStart(3, "0")}
      </span>

      {/* 중앙 자물쇠 */}

      <div className="relative z-10 flex flex-col items-center gap-2">

        <LockKeyhole
          size={34}
          strokeWidth={2.5}
          className="
            text-[#B6A2D0]
            drop-shadow-[0_3px_0_#100b19]
          "
        />

        <span
          className="
            text-[9px] font-black
            tracking-widest text-[#9D89BB]
          "
        >
          SECRET
        </span>

      </div>

      {/* 미획득 엔딩 제목 */}

      <span
        className="
          relative z-10 text-lg
          font-black tracking-widest text-white
        "
        style={{
          textShadow: "2px 2px 0 #000000",
        }}
      >
        ???
      </span>
    </motion.button>
  );
}