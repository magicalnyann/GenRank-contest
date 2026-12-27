"use client";

import { MessagesSquare, Volume2, VolumeX } from "lucide-react";

import { setMuted, useMuted } from "@/lib/client/sound";

/* ========================================
   최애뺏기! - 화면 위쪽의 네모 버튼
======================================== */

const STYLE =
  "game-button flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-[3px] border-game-black bg-game-mint text-game-black shadow-[0_3px_0_#100b19]";

export function ChatLogButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="지난 대화 보기"
      onClick={onClick}
      className={STYLE}
    >
      <MessagesSquare size={20} strokeWidth={3} />
    </button>
  );
}

/* 배경음악, 보이스, 효과음을 한꺼번에 켜고 끈다. */
export function SoundButton() {
  const muted = useMuted();
  const Icon = muted ? VolumeX : Volume2;

  return (
    <button
      type="button"
      aria-label={muted ? "소리 켜기" : "소리 끄기"}
      aria-pressed={muted}
      onClick={() => setMuted(!muted)}
      className={STYLE}
    >
      <Icon size={20} strokeWidth={3} />
    </button>
  );
}
