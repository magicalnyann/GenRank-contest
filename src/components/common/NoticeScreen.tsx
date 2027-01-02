import type { ReactNode } from "react";
import Link from "next/link";

import SpeechBubble from "@/components/duel/SpeechBubble";
import { assetUrl } from "@/lib/assetUrl";
import { CHARACTER_NAMES } from "@/lib/game/labels";

import { buttonStyle } from "./buttonStyle";

import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 안내만 있는 화면 (없는 주소, 오류)

   등장인물이 무슨 일인지 말해 준다.
======================================== */

export default function NoticeScreen({
  stageId,
  title,
  message,
  children,
}: {
  /* 말하는 인물 */
  stageId: StageId;

  title: string;
  message: string;

  /* 앞에 둘 버튼 */
  children?: ReactNode;
}) {
  return (
    <main className="comic-rays flex min-h-dvh flex-col bg-game-yellow px-4 py-10 text-game-black [--focus:var(--game-black)]">
      <div className="mx-auto my-auto w-full max-w-md">
        <SpeechBubble
          speaker="opponent"
          name={CHARACTER_NAMES[stageId]}
          tail="down"
          tailAt="left-[86px]"
        >
          <h1 className="text-2xl font-black leading-snug">{title}</h1>
          <p className="mt-1 text-base font-bold leading-relaxed">{message}</p>
        </SpeechBubble>

        {/* 없는 주소 화면은 모든 페이지에 딸려 가므로, 실제로 보일 때만 그림을 받는다. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assetUrl(`/images/characters/stage0${stageId}_sd.webp`)}
          alt=""
          width={384}
          height={384}
          loading="lazy"
          className="mt-5 h-44 w-44"
        />

        <div className="mt-6 flex flex-wrap gap-3">
          {children}

          <Link
            href="/"
            className={buttonStyle(children ? "white" : "yellow")}
          >
            첫 화면으로
          </Link>

          <Link href="/stages" className={buttonStyle("white")}>
            스테이지 선택
          </Link>
        </div>
      </div>
    </main>
  );
}
