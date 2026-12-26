"use client";

import Link from "next/link";
import { ArrowLeft, MessagesSquare, Volume2, VolumeX } from "lucide-react";

import { setMuted, useMuted } from "@/lib/client/sound";

/* ========================================
   최애뺏기! - 화면 위쪽의 네모 버튼
======================================== */

const STYLE = `
  game-button flex shrink-0
  items-center justify-center
  border-game-black
  bg-[#00E5FF] text-game-black
`;

const LARGE = `${STYLE} h-12 w-12 rounded-xl border-4 shadow-[0_4px_0_#100b19]`;
const SMALL = `${STYLE} h-9 w-9 rounded-lg border-[3px] shadow-[0_3px_0_#100b19]`;

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} aria-label={label} className={LARGE}>
      <ArrowLeft size={27} strokeWidth={4} />
    </Link>
  );
}

export function ChatLogButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="지난 대화 보기"
      onClick={onClick}
      className={SMALL}
    >
      <MessagesSquare size={19} strokeWidth={3} />
    </button>
  );
}

/* 배경음악, 보이스, 효과음을 한꺼번에 켜고 끈다. */
export function SoundButton({ size = "large" }: { size?: "large" | "small" }) {
  const muted = useMuted();
  const Icon = muted ? VolumeX : Volume2;

  return (
    <button
      type="button"
      aria-label={muted ? "소리 켜기" : "소리 끄기"}
      aria-pressed={muted}
      onClick={() => setMuted(!muted)}
      className={size === "large" ? LARGE : SMALL}
    >
      <Icon size={size === "large" ? 26 : 19} strokeWidth={3} />
    </button>
  );
}
