"use client";

import { useEffect, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";

/* ========================================
   메인 타이틀 - 순위 엘리베이터
======================================== */

const FALLBACK_RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function RollingRank({
  ranks,
}: {
  ranks: number[];
}) {
  const reducedMotion = useReducedMotion();

  const hasData = ranks.length > 0;
  const numbers = hasData ? ranks : FALLBACK_RANKS;

  const [step, setStep] = useState(0);

  const last = numbers.length - 1;
  const cycle = Math.max(last * 2, 1);
  const position = step % cycle;

  const index =
    position <= last ? position : cycle - position;

  const direction =
    position > 0 && position <= last ? 1 : -1;

  const value = numbers[index];

  useEffect(() => {
    if (reducedMotion || numbers.length <= 1) return;

    const isEnd = index === 0 || index === last;

    const delay = isEnd ? 1150 : 150;

    const timer = window.setTimeout(() => {
      setStep((prev) => prev + 1);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [step, index, last, hasData, numbers.length, reducedMotion]);

  return (
    <span
      className="
        relative inline-block overflow-hidden
        text-center align-bottom
        font-black tabular-nums
        text-[#DC004C]
      "
      style={{
        width: `${Math.max(
          ...numbers.map((n) => String(n).length)
        )}ch`,
        height: "1.25em",
      }}
    >
      <AnimatePresence initial={false} custom={direction}>
        <motion.span
          key={value}
          custom={direction}
          variants={{
            enter: (d: number) => ({
              y: `${d * 100}%`,
            }),
            center: {
              y: "0%",
            },
            exit: (d: number) => ({
              y: `${d * -100}%`,
            }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            duration: reducedMotion ? 0 : 0.15,
            ease: "easeInOut",
          }}
          className="absolute inset-0 block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}