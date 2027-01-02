"use client";

import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, KeyRound, LockKeyhole } from "lucide-react";

import { playSound } from "@/lib/client/sound";

import type { FoundClue, GameClues } from "@/store/gameStore";

/* ========================================
   최애뺏기! - 속사정

   판마다 숨은 속사정이 다르다. 대화로 알아내면 여기에 쌓인다.
======================================== */

export function ClueTracker({
  clues,
  onOpen,
}: {
  clues: GameClues;

  /* 목록을 열 때. 같은 내용의 알림을 닫는 데 쓴다. */
  onOpen: () => void;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  /* 속사정이 없던 때에 시작한 판 */
  if (clues.total === 0) return null;

  const hiddenCount = Math.max(0, clues.total - clues.found.length);

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (!open) onOpen();

          setOpen(!open);
        }}
        className={`
          game-button flex h-10 items-center gap-1.5
          rounded-lg border-[3px] border-game-black
          px-2.5 text-sm font-black
          shadow-[0_3px_0_#100b19]
          ${
            clues.found.length > 0
              ? "bg-game-mint text-game-black"
              : "bg-game-navy text-white"
          }
        `}
      >
        <KeyRound size={17} strokeWidth={3} />
        속사정 {clues.found.length}/{clues.total}
        <ChevronDown
          size={16}
          strokeWidth={3.5}
          className={open ? "rotate-180" : ""}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={panelId}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="
              absolute left-0 top-12 z-40
              w-[min(82vw,340px)] space-y-2
              rounded-xl border-[3px] border-white
              bg-game-navy p-3
              shadow-[0_5px_0_#100b19]
            "
          >
            {clues.found.map((clue) => (
              <li key={clue.id}>
                <p className="text-sm font-black text-game-mint">
                  {clue.title}
                </p>

                <p className="mt-0.5 text-sm font-bold leading-snug text-white">
                  {clue.description}
                </p>
              </li>
            ))}

            {hiddenCount > 0 && (
              <li className="flex items-start gap-2 text-sm font-bold text-white/85">
                <LockKeyhole
                  size={16}
                  strokeWidth={3}
                  className="mt-0.5 shrink-0"
                />

                <span>
                  아직 털어놓지 않은 이야기가 {hiddenCount}개 있습니다. 요즘
                  지내는 이야기나 불편한 점을 물어보세요.
                </span>
              </li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ========================================
   속사정을 알아냈을 때 잠깐 뜨는 알림
======================================== */

const TOAST_MS = 4200;

export function ClueToast({
  clue,
  onClose,
}: {
  clue: FoundClue | null;
  onClose: () => void;
}) {
  const clueId = clue?.id ?? null;

  useEffect(() => {
    if (clueId === null) return;

    playSound("clue");

    const timer = window.setTimeout(onClose, TOAST_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [clueId, onClose]);

  return (
    <AnimatePresence>
      {clue && (
        <motion.button
          key={clue.id}
          type="button"
          onClick={onClose}
          initial={{ opacity: 0, y: 24, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ type: "spring", stiffness: 380, damping: 24 }}
          className="
            absolute inset-x-5 top-[38%] z-50 mx-auto max-w-[500px]
            min-[1024px]:top-[52%]
            rounded-2xl border-4 border-game-black
            bg-game-mint px-4 py-3 text-left
            text-game-black [--focus-gap:0px]
            shadow-[0_6px_0_#100b19]
          "
        >
          <span
            role="status"
            className="flex items-center gap-1.5 text-sm font-black"
          >
            <KeyRound size={17} strokeWidth={3} />
            속사정을 알아냈습니다
          </span>

          <span className="mt-1 block text-lg font-black leading-tight">
            {clue.title}
          </span>

          <span className="mt-1 block text-sm font-bold leading-snug">
            {clue.description}
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
