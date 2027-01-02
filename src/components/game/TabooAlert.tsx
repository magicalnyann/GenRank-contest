"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Zap } from "lucide-react";

import { TabooLevelTag } from "@/components/common/Tags";
import { assetUrl } from "@/lib/assetUrl";
import { playSound } from "@/lib/client/sound";
import { cardImagePath, tabooImagePath } from "@/lib/game/collectionArt";
import { cardNumber } from "@/lib/game/labels";

import type { TriggeredTaboo } from "@/store/gameStore";

/* ========================================
   최애뺏기! - 역린 발동 연출
======================================== */

const SHOW_MS = 3500;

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
          className="absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-game-black/55"
        >
          {/* 도감에 남는 그림. 받지 못하면 띠만 보인다. */}

          <motion.img
            src={assetUrl(cardImagePath(tabooImagePath(taboo.id)))}
            alt=""
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
            initial={{ y: 80, rotate: 14, opacity: 0 }}
            animate={{ y: 0, rotate: 4, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="
              -mb-5 aspect-[2/3] h-[min(40dvh,340px)] shrink-0
              rounded-2xl border-[6px] border-white object-cover
              outline-4 outline-game-black
            "
          />

          <motion.div
            initial={{ x: "-110%", rotate: -4 }}
            animate={{ x: "-3%", rotate: -4 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="
              relative w-[108%] shrink-0
              border-y-[6px] border-game-black
              bg-game-rose py-4 pl-9 pr-10
              min-[1024px]:pl-[calc(50%-220px)]
            "
            style={{
              boxShadow: "0 -5px 0 #FFFFFF, 0 5px 0 #FFFFFF, 0 13px 0 #100B19",
            }}
          >
            <p
              className="flex items-center gap-2 text-4xl font-black text-white"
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
              <TabooLevelTag level={taboo.level} />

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
