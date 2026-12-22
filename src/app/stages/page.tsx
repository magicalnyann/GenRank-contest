"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import StageHeader from "@/components/stage/StageHeader";
import StageCarousel from "@/components/stage/StageCarousel";
import StageFooter from "@/components/stage/StageFooter";
import StageBriefingModal from "@/components/modal/StageBriefingModal";

import { stages, totalStages } from "@/data/stages";
import type { Stage } from "@/types/game";

/* ========================================
   스테이지 선택 화면
   src/app/stages/page.tsx
======================================== */

export default function StagesPage() {
  const router = useRouter();

  const [currentIndex, setCurrentIndex] = useState(0);

  const [selectedStage, setSelectedStage] =
    useState<Stage | null>(null);

  const audioRef = useRef<HTMLAudioElement>(null);
  const [isMuted, setIsMuted] = useState(false);

  /* BGM 자동 재생 */
  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.volume = 0.5;

    const playBGM = () => {
      audio.play().catch(console.warn);
    };

    playBGM();

    window.addEventListener("click", playBGM);
    window.addEventListener("keydown", playBGM);

    return () => {
      audio.pause();
      window.removeEventListener("click", playBGM);
      window.removeEventListener("keydown", playBGM);
    };
  }, []);

  /* 음소거 */
  const handleToggleSound = () => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  /* 클리어 및 잠금 상태 */
  const clearedCount = 0;
  const hiddenUnlocked = clearedCount >= 6;

  const currentStage = stages[currentIndex];

  const isLocked =
    currentStage.isHidden && !hiddenUnlocked;

  /* 미션 브리핑 */
  const handleSelectStage = (stage: Stage) => {
    if (stage.isHidden && !hiddenUnlocked) return;

    setSelectedStage(stage);
  };

  /* 설득 시작 */
  const handleStartGame = () => {
    if (!selectedStage) return;

    router.push(`/play/${selectedStage.id}`);
  };

  return (
    <main className="game-safe-area relative flex h-full w-full flex-col justify-between overflow-y-auto">

      {/* 스테이지 BGM */}
      <audio
        ref={audioRef}
        src="/audio/bgm/level_select.mp3"
        autoPlay
        loop
        preload="auto"
      />

      {/* 배경 */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, #FFDF00 0%, #FFF200 40%, #FF0080 75%, #650039 100%)",
        }}
      />

      {/* 방사형 효과 */}
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          background:
            "repeating-conic-gradient(from 0deg at 50% 35%, #FFFFFF 0deg 6deg, transparent 6deg 15deg)",
        }}
      />

      {/* 상단 메뉴 */}
      <StageHeader
        clearedCount={clearedCount}
        totalCount={totalStages}
        isMuted={isMuted}
        onToggleSound={handleToggleSound}
      />

      {/* 스테이지 카드 */}
      <div className="relative z-10 flex flex-1 items-center justify-center py-5">
        <StageCarousel
          stages={stages}
          currentIndex={currentIndex}
          onIndexChange={setCurrentIndex}
          onSelect={handleSelectStage}
          hiddenUnlocked={hiddenUnlocked}
        />
      </div>

      {/* 하단 메뉴 */}
      <StageFooter
        isLocked={isLocked}
        onSelect={() => handleSelectStage(currentStage)}
      />

      {/* 미션 브리핑 */}
      {selectedStage && (
        <StageBriefingModal
          stage={selectedStage}
          onClose={() => setSelectedStage(null)}
          onStart={handleStartGame}
          discoveredTaboos={0}
          discoveredEndings={0}
        />
      )}
    </main>
  );
}