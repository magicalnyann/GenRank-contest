"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Award } from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import GameDialog from "@/components/common/GameDialog";
import { SoundButton } from "@/components/common/IconButtons";
import { assetUrl } from "@/lib/assetUrl";
import { playSound } from "@/lib/client/sound";

import type { ResultPlayerEnding } from "@/lib/server/contracts";

/* ========================================
   최애뺏기! - 이 판으로 열린 주인공 엔딩

   결과를 잠깐 보여 준 다음 팝업으로 알린다. 여러 개가 한꺼번에 열리면
   하나씩 골라 보고, 다 보지 않고 닫으면 결과 화면 아래에 남겨 둔다.
   본 엔딩은 이 브라우저에 적어 두어 같은 결과를 다시 열어도 알리지 않는다.
======================================== */

const NOTICE_DELAY_MS = 2000;

const viewedKey = (sessionId: string, endingId: string) =>
  `player-ending-viewed:${sessionId}:${endingId}`;

function wasViewed(sessionId: string, endingId: string): boolean {
  try {
    return localStorage.getItem(viewedKey(sessionId, endingId)) === "1";
  } catch {
    return false;
  }
}

function saveViewed(sessionId: string, endingId: string) {
  try {
    localStorage.setItem(viewedKey(sessionId, endingId), "1");
  } catch {
    /* 저장소를 쓸 수 없는 브라우저에서는 이 화면을 떠날 때까지만 기억한다. */
  }
}

export interface PlayerEndingsState {
  /* 아직 보지 않은 엔딩 */
  unviewed: ResultPlayerEnding[];

  /* 지금 보고 있는 엔딩 */
  watching: ResultPlayerEnding | null;

  noticeOpen: boolean;

  /* 팝업을 다시 여는 단추를 둘지. 팝업이 열려 있는 동안에도 두어야
     닫았을 때 키보드 위치가 그 단추로 돌아온다. */
  hasReminder: boolean;

  openNotice: () => void;
  closeNotice: () => void;
  watch: (ending: ResultPlayerEnding) => void;
  finishWatching: () => void;
}

/* 결과를 받은 뒤 브라우저에서만 그리는 자리에서 쓴다. */
export function usePlayerEndings(
  sessionId: string,
  endings: ResultPlayerEnding[]
): PlayerEndingsState {
  const [viewedIds, setViewedIds] = useState<string[]>(() =>
    endings.map(({ id }) => id).filter((id) => wasViewed(sessionId, id))
  );

  const [notice, setNotice] = useState<"waiting" | "open" | "closed">(
    "waiting"
  );

  const [watching, setWatching] = useState<ResultPlayerEnding | null>(null);

  const unviewed = endings.filter(({ id }) => !viewedIds.includes(id));
  const hasUnviewed = unviewed.length > 0;

  useEffect(() => {
    if (notice !== "waiting" || !hasUnviewed) return;

    const timer = window.setTimeout(() => {
      setNotice("open");
      playSound("unlock");
    }, NOTICE_DELAY_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [notice, hasUnviewed]);

  return {
    unviewed,
    watching,
    noticeOpen: notice === "open" && hasUnviewed && !watching,
    hasReminder: notice !== "waiting" && hasUnviewed,

    openNotice: () => setNotice("open"),
    closeNotice: () => setNotice("closed"),

    watch: (ending) => {
      setWatching(ending);
      window.scrollTo(0, 0);
    },

    finishWatching: () => {
      if (!watching) return;

      saveViewed(sessionId, watching.id);
      setViewedIds((ids) => [...ids, watching.id]);
      setWatching(null);
      window.scrollTo(0, 0);
    },
  };
}

/* ========================================
   새 엔딩을 알리는 팝업
======================================== */

export function PlayerEndingNotice({
  unviewed,
  onWatch,
  onClose,
}: {
  unviewed: ResultPlayerEnding[];
  onWatch: (ending: ResultPlayerEnding) => void;
  onClose: () => void;
}) {
  return (
    <GameDialog title="새로운 엔딩이 열렸습니다!" onClose={onClose}>
      <p className="mt-4 text-base font-bold leading-relaxed">
        당신의 이야기가 새로운 결말을 맞이했습니다.
      </p>

      <div className="mt-5 grid gap-3">
        {unviewed.map((ending) => (
          <button
            key={ending.id}
            type="button"
            onClick={() => onWatch(ending)}
            className={`${buttonStyle("yellow", "large")} w-full`}
          >
            {unviewed.length === 1 ? "엔딩 확인하기" : `${ending.type} 확인하기`}
          </button>
        ))}
      </div>
    </GameDialog>
  );
}

/* ========================================
   주인공 엔딩 한 편. 검은 화면에 그림과 이야기만 둔다.
======================================== */

export function PlayerEndingScene({
  ending,
  onBack,
}: {
  ending: ResultPlayerEnding;
  onBack: () => void;
}) {
  return (
    <main className="min-h-dvh bg-game-black text-white [--focus:var(--game-mint)]">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))]"
      >
        <div className="flex justify-end">
          <SoundButton />
        </div>

        <p className="mt-2 text-center text-base font-black text-game-yellow">
          {ending.type}
        </p>

        <h1 className="mt-1 text-center text-3xl font-black leading-tight">
          {ending.title}
        </h1>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assetUrl(ending.imagePath)}
          alt={`${ending.type} 그림`}
          width={1024}
          height={1536}
          className="mt-6 max-h-[68dvh] w-full object-contain"
        />

        <p className="mt-8 whitespace-pre-line text-center text-base font-bold leading-8">
          {ending.description}
        </p>

        <p className="mt-7 flex items-center justify-center gap-1.5 text-lg font-black text-game-yellow">
          <Award
            aria-hidden="true"
            size={22}
            strokeWidth={3}
            className="shrink-0"
          />
          칭호 「{ending.achievementTitle}」
        </p>

        <button
          type="button"
          onClick={onBack}
          className={`${buttonStyle("yellow", "large")} mt-10 w-full`}
        >
          결과 화면으로 돌아가기
        </button>
      </motion.div>
    </main>
  );
}
