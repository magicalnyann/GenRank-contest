"use client";

import { useEffect, useState } from "react";

import type { HookRank } from "@/lib/game/weekStory";

/* ========================================
   최애뺏기! - 첫 화면 제목에서 엘리베이터처럼 올라가는 순위

   이번 주 대결의 상대가 지키는 브랜드와 그 실제 순위를 한 번씩 보여 주고
   맨 처음 것으로 돌아와 멈춘다. 브랜드와 순위가 함께 움직이므로 언제 멈춰도 맞는 말이다.
======================================== */

/* 계속 움직이는 글은 읽기를 방해하므로 5초 안에 끝낸다. */
const TOTAL_MS = 4_800;

function Line({ brand, rank }: HookRank) {
  return (
    <>
      {`AI는 ${brand} `}
      <span className="text-game-rose">{rank}</span>
      라는데
    </>
  );
}

export default function RollingRank({ ranks }: { ranks: HookRank[] }) {
  const [step, setStep] = useState(0);

  const count = ranks.length;

  useEffect(() => {
    if (
      count < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let done = 0;

    const timer = window.setInterval(() => {
      done += 1;
      setStep(done);

      if (done >= count) window.clearInterval(timer);
    }, TOTAL_MS / count);

    return () => window.clearInterval(timer);
  }, [count]);

  return (
    <span className="grid h-[1.25em] overflow-hidden whitespace-nowrap">
      {step > 0 && (
        <span
          key={`out-${step}`}
          aria-hidden="true"
          className="hook-line-out [grid-area:1/1]"
        >
          <Line {...ranks[(step - 1) % count]!} />
        </span>
      )}

      <span
        key={`in-${step}`}
        className={`[grid-area:1/1] ${step > 0 ? "hook-line-in" : ""}`}
      >
        <Line {...ranks[step % count]!} />
      </span>
    </span>
  );
}
