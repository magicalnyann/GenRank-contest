"use client";

import { useEffect } from "react";

import NoticeScreen from "@/components/common/NoticeScreen";

/* ========================================
   최애뺏기! - 화면을 그리다 오류가 났을 때
======================================== */

export default function ErrorScreen({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <NoticeScreen
      image="/images/characters/stage03_sd.webp"
      title="화면을 불러오지 못했습니다"
      message="잠시 뒤에 다시 시도해 주세요."
    >
      <button
        type="button"
        onClick={retry}
        className="game-button rounded-xl border-4 border-game-black bg-[#00E5FF] px-5 py-3 font-black text-game-black"
      >
        다시 시도
      </button>
    </NoticeScreen>
  );
}
