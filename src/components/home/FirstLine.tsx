"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, SendHorizontal, WifiOff } from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import { wellFormed } from "@/lib/game/firstLine";
import {
  OFFLINE_START_NOTICE,
  OPENING_NOTICE,
  OPENING_SLOW_NOTICE,
  SLOW_AFTER_MS,
} from "@/lib/notices";
import { queueFirstMessage, useGameStore } from "@/store/gameStore";

import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 첫 화면에서 바로 말 걸기

   고르거나 적은 말을 들고 게임 화면으로 넘어가 곧바로 상대의 대답을 받는다.
   자바스크립트가 준비되기 전에 누르면 주소에 실어 보내고,
   게임 화면이 입력창에 채워 준다.
   준비되기 전에 적기 시작한 말도 그대로 보낼 수 있도록, 적은 말은
   상태로 옮겨 담지 않고 보낼 때 입력창에서 읽는다.

   게임 화면이 열리기를 기다리는 동안, 오래 걸릴 때, 인터넷이 끊겼을 때
   입력창 아래에 알린다. 알림 글은 처음부터 HTML 에 들어 있고 그때만 보인다.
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
  const inputRef = useRef<HTMLInputElement>(null);

  /* 게임 화면으로 넘어가는 중인지, 그게 오래 걸리는지, 인터넷이 끊겼는지 */
  const [isOpening, startOpening] = useTransition();
  const [isSlow, setIsSlow] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  const path = `/play/${stageId}`;

  useEffect(() => {
    if (!isOpening) return;

    const timer = window.setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);

    return () => {
      window.clearTimeout(timer);
      setIsSlow(false);
    };
  }, [isOpening]);

  /* 다시 연결되면 알림을 거둔다. */
  useEffect(() => {
    if (!isOffline) return;

    const handleOnline = () => setIsOffline(false);

    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("online", handleOnline);
    };
  }, [isOffline]);

  const go = (written: string) => {
    /* 끊긴 채로 넘어가면 빈 화면만 보게 된다. 쓴 말을 둔 채 여기서 알린다. */
    if (!navigator.onLine) {
      setIsOffline(true);
      return;
    }

    setIsOffline(false);

    /* 주소에 실을 수 있는 글자로만 넘긴다. */
    const line = wellFormed(written);

    if (line) queueFirstMessage(stageId, line);

    /* 쓴 말은 주소에도 싣는다. 게임 화면은 기억해 둔 말과 주소의 말이 같을 때만 보낸다.
       연결이 나빠 화면을 통째로 다시 받게 되면 기억해 둔 말이 사라지는데,
       그때는 게임 화면이 주소의 말을 입력창에 채운다. */
    startOpening(() =>
      router.push(line ? `${path}?say=${encodeURIComponent(line)}` : path)
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    const { submitter } = event.nativeEvent as SubmitEvent;

    event.preventDefault();

    go(
      submitter instanceof HTMLButtonElement && submitter.value
        ? submitter.value
        : (inputRef.current?.value.trim() ?? "")
    );
  };

  return (
    <form action={path} method="get" onSubmit={handleSubmit}>
      {/* 쓰는 칸이 먼저 오고, 눌러서 바로 거는 첫마디가 그 아래에 온다.
          엔터를 누르면 맨 앞의 보내기 단추가 눌린다. */}
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          name="say"
          maxLength={500}
          autoComplete="off"
          enterKeyHint="send"
          aria-label={`${npcName}에게 할 말`}
          placeholder={`${npcName}에게 할 말을 적어 보세요`}
          onFocus={() => void useGameStore.getState().ensureSession(stageId)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;

            event.preventDefault();

            /* 한글을 조합하는 중의 엔터는 보내기가 아니다.
               그냥 두면 조합하던 글자까지만 보내진다. */
            const written = event.currentTarget.value.trim();

            if (!event.nativeEvent.isComposing && written) go(written);
          }}
          className="
            h-14 min-w-0 flex-1 rounded-xl
            border-4 border-game-black bg-white px-3.5
            text-base font-bold text-game-black
            shadow-[0_4px_0_#100b19]
            outline-none placeholder:text-game-black/70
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

      <div className="mt-2 space-y-1.5">
        {starters.map((line) => (
          <button
            key={line}
            type="submit"
            name="say"
            value={line}
            className="
              game-button block w-full rounded-lg
              border-[3px] border-game-black bg-white
              px-3 py-2 text-left text-sm font-black
              text-game-black
            "
          >
            {line}
          </button>
        ))}
      </div>

      {/* ====================================
          기다리는 동안과 실패했을 때의 알림
      ==================================== */}

      <p
        role="status"
        hidden={!isOpening}
        className="mt-2 text-[13px] font-bold leading-snug text-white"
      >
        <LoaderCircle
          aria-hidden="true"
          size={15}
          strokeWidth={3}
          className="mr-1.5 inline animate-spin align-[-2px]"
        />
        {OPENING_NOTICE}
        <span hidden={!isSlow}>. {OPENING_SLOW_NOTICE}</span>
      </p>

      <p
        role="alert"
        hidden={!isOffline}
        className="mt-2 rounded-lg border-[3px] border-game-black bg-white px-2.5 py-1.5 text-[13px] font-bold leading-snug text-game-black"
      >
        <WifiOff
          aria-hidden="true"
          size={15}
          strokeWidth={3}
          className="mr-1.5 inline align-[-2px] text-game-rose"
        />
        {OFFLINE_START_NOTICE}
      </p>
    </form>
  );
}
