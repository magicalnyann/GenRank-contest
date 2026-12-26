"use client";

import { useEffect, useRef } from "react";

import GameDialog from "@/components/common/GameDialog";

import type { GameChatMessage } from "@/store/gameStore";

/* ========================================
   최애뺏기! - 지난 대화

   화면에는 캐릭터의 마지막 대사만 보인다. 되풀이한 이야기는 점수가 오르지 않으므로
   무슨 말을 주고받았는지 다시 볼 수 있게 한다.
======================================== */

export default function ChatLog({
  messages,
  npcName,
  onClose,
}: {
  messages: GameChatMessage[];
  npcName: string;
  onClose: () => void;
}) {
  const listRef = useRef<HTMLUListElement>(null);

  /* 가장 최근 대화가 보이는 채로 연다. */
  useEffect(() => {
    const list = listRef.current;

    if (list) list.scrollTop = list.scrollHeight;
  }, []);

  return (
    <GameDialog title="지난 대화" onClose={onClose}>
      <ul
        ref={listRef}
        tabIndex={0}
        aria-label="주고받은 대화"
        className="
          mt-4 max-h-[66dvh] space-y-3
          overflow-y-auto overscroll-contain
          pr-1
        "
      >
        {messages.map((message) => {
          const isPlayer = message.role === "player";

          return (
            <li
              key={message.id}
              className={`flex flex-col ${
                isPlayer ? "items-end pl-9" : "items-start pr-9"
              }`}
            >
              <span
                className={`px-1 text-xs font-black ${
                  isPlayer ? "text-[#00E5FF]" : "text-[#FFDF00]"
                }`}
              >
                {isPlayer ? "나" : npcName}
              </span>

              <p
                className={`
                  mt-1 whitespace-pre-wrap break-words
                  rounded-2xl border-2 border-game-black
                  px-3.5 py-2
                  text-[15px] font-bold leading-snug text-game-black
                  ${
                    isPlayer
                      ? "rounded-tr-sm bg-[#00E5FF]"
                      : "rounded-tl-sm bg-white"
                  }
                `}
              >
                {message.content}
              </p>
            </li>
          );
        })}
      </ul>
    </GameDialog>
  );
}
