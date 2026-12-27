"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SendHorizontal } from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import { queueFirstMessage, useGameStore } from "@/store/gameStore";

import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 첫 화면에서 바로 말 걸기

   고르거나 적은 말을 들고 게임 화면으로 넘어가 곧바로 상대의 대답을 받는다.
   자바스크립트가 준비되기 전에 누르면 주소에 실어 보내고,
   게임 화면이 입력창에 채워 준다.
======================================== */

export default function FirstLine({
  stageId,
  npcName,
  starters,
}: {
  stageId: StageId;
  npcName: string;
  starters: readonly string[];
}) {
  const router = useRouter();
  const [text, setText] = useState("");

  const path = `/play/${stageId}`;

  const go = (line: string) => {
    if (line) queueFirstMessage(stageId, line);

    router.push(path);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    const { submitter } = event.nativeEvent as SubmitEvent;

    event.preventDefault();

    go(
      submitter instanceof HTMLButtonElement && submitter.value
        ? submitter.value
        : text.trim()
    );
  };

  return (
    <form action={path} method="get" onSubmit={handleSubmit}>
      <div className="space-y-1.5">
        {starters.map((line) => (
          <button
            key={line}
            type="submit"
            name="say"
            value={line}
            className="
              game-button block w-full rounded-lg
              border-[3px] border-game-black bg-white
              px-3 py-1.5 text-left text-sm font-black
              text-game-black
            "
          >
            {line}
          </button>
        ))}
      </div>

      <div className="mt-2 flex items-center gap-2">
        <input
          type="text"
          name="say"
          value={text}
          maxLength={500}
          autoComplete="off"
          enterKeyHint="send"
          aria-label={`${npcName}에게 할 말`}
          placeholder={`${npcName}에게 할 말을 적어 보세요`}
          onFocus={() => void useGameStore.getState().ensureSession(stageId)}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;

            event.preventDefault();

            /* 한글을 조합하는 중의 엔터는 보내기가 아니다.
               그냥 두면 첫 번째 예시 버튼이 눌린다. */
            if (!event.nativeEvent.isComposing && text.trim()) go(text.trim());
          }}
          className="
            h-14 min-w-0 flex-1 rounded-xl
            border-4 border-game-black bg-white px-3.5
            text-base font-bold text-game-black
            shadow-[0_4px_0_#100b19]
            outline-none placeholder:text-game-black/55
            focus:border-game-rose
          "
        />

        <button
          type="submit"
          aria-label="말 걸기"
          className={`${buttonStyle("yellow", "large")} w-14 shrink-0 !px-0`}
        >
          <SendHorizontal size={25} strokeWidth={3} />
        </button>
      </div>
    </form>
  );
}
