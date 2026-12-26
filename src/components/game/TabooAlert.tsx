"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Zap } from "lucide-react";

import { playSound } from "@/lib/client/sound";
import {
  cardNumber,
  TABOO_LEVEL_COLORS,
  TABOO_LEVEL_LABELS,
} from "@/lib/game/labels";

import type { TriggeredTaboo } from "@/store/gameStore";

/* ========================================
   최애뺏기! - 역린 발동 연출
======================================== */

const SHOW_MS = 3000;

export default function TabooAlert({
  taboo,
  isNew,
  onClose,
}: {
  taboo: TriggeredTaboo | null;
  isNew: boolean;
  onClose: () => void;
}) {
  const tabooId = taboo?.id ?? null;

  useEffect(() => {
    if (tabooId === null) return;

    playSound("taboo");

    const timer = window.setTimeout(onClose, SHOW_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [tabooId, onClose]);

  return (
    <AnimatePresence>
      {taboo && (
        <motion.div
          key={taboo.id}
          role="alert"
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="absolute inset-0 z-50 flex items-center overflow-hidden"
          style={{
            background:
              "radial-gradient(ellipse at 50% 45%, transparent 25%, rgba(190,0,40,0.72) 100%)",
          }}
        >
          <motion.div
            initial={{ x: "-110%", rotate: -4 }}
            animate={{ x: "-3%", rotate: -4 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="
              w-[108%] shrink-0
              border-y-[6px] border-game-black
              bg-[#FF1744] py-4 pl-9 pr-10
            "
            style={{
              boxShadow: "0 -5px 0 #FFFFFF, 0 5px 0 #FFFFFF, 0 13px 0 #100B19",
            }}
          >
            <p
              className="flex items-center gap-2 text-4xl font-black italic text-white"
              style={{
                WebkitTextStroke: "1.5px #100B19",
                textShadow: "3px 4px 0 #100B19",
              }}
            >
              <Zap
                size={36}
                fill="#FFDF00"
                stroke="#100B19"
                strokeWidth={2.5}
              />
              역린 발동!
            </p>

            <p className="mt-2 text-xl font-black leading-tight text-white">
              {taboo.title}
            </p>

            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm font-black text-game-black">
              <span
                className="rounded-md border-2 border-game-black px-2 py-0.5"
                style={{ backgroundColor: TABOO_LEVEL_COLORS[taboo.level] }}
              >
                {TABOO_LEVEL_LABELS[taboo.level]}
              </span>

              {isNew && (
                <span className="rounded-md border-2 border-game-black bg-white px-2 py-0.5">
                  도감 {cardNumber(taboo.collectionNumber)} 새로 등록
                </span>
              )}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
