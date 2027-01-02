"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { LockOpen, Star } from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import GameDialog from "@/components/common/GameDialog";
import { playSound } from "@/lib/client/sound";

/* ========================================
   최애뺏기! - 히든 스테이지를 여는 두 팝업
======================================== */

const SECRET_PASSWORD = "부산갈매기";

/* 오른쪽 화살표를 777번 누르면 나오는 암호 입력창 */
export function SecretCodeDialog({
  onClose,
  onUnlock,
}: {
  onClose: () => void;
  onUnlock: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState("");
  const [isWrong, setIsWrong] = useState(false);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (password.normalize("NFC").trim() === SECRET_PASSWORD) {
      onUnlock();

      return;
    }

    setIsWrong(true);
    setPassword("");
    inputRef.current?.focus();
  };

  return (
    <GameDialog title="마! 니 야구 좋아하나?" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <p className="mt-2 text-[15px] font-bold leading-relaxed text-white/85">
          그라모 암호를 대 봐라.
        </p>

        <input
          ref={inputRef}
          type="text"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setIsWrong(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && event.nativeEvent.isComposing) {
              event.preventDefault();
            }
          }}
          aria-label="히든 스테이지 암호"
          autoComplete="off"
          enterKeyHint="done"
          maxLength={30}
          className="
            mt-4 h-14 w-full rounded-xl
            border-4 border-game-black bg-white
            text-center text-xl font-black text-game-black
            outline-none focus:border-game-rose
          "
        />

        {isWrong && (
          <p role="alert" className="mt-2 text-[15px] font-black text-[#FF8FAB]">
            마! 그거 아이다.
          </p>
        )}

        <button
          type="submit"
          className={`${buttonStyle("yellow", "large")} mt-4 w-full`}
        >
          암호 대기
        </button>
      </form>
    </GameDialog>
  );
}

/* 히든 스테이지가 열렸을 때 */
export function UnlockedDialog({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    playSound("unlock");
  }, []);

  return (
    <GameDialog title="히든 스테이지가 열렸습니다" onClose={onClose}>
      <div className="mt-3 rounded-2xl border-4 border-game-black bg-[#E8B100] px-4 py-5 text-center text-game-black">
        <LockOpen
          aria-hidden="true"
          size={52}
          strokeWidth={2.5}
          className="mx-auto"
        />

        <p className="mt-2 text-sm font-black">STAGE 07</p>

        <p className="text-2xl font-black leading-tight">부산 사나이의 순정</p>

        <p
          role="img"
          aria-label="난이도 5단계 가운데 5"
          className="mt-2 flex justify-center gap-1"
        >
          {Array.from({ length: 5 }, (_, index) => (
            <Star
              key={index}
              size={22}
              strokeWidth={2.5}
              className="fill-game-rose"
            />
          ))}
        </p>
      </div>

      <button
        type="button"
        onClick={onClose}
        className={`${buttonStyle("yellow", "large")} mt-4 w-full`}
      >
        상대 보러 가기
      </button>
    </GameDialog>
  );
}
