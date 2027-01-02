"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

/* ========================================
   최애뺏기! - 공통 팝업

   바깥을 누르거나 Esc 를 누르면 닫힌다.
======================================== */

const TONES = {
  night: {
    dialog:
      "border-white bg-game-navy text-white outline-game-black [--focus:var(--game-mint)]",
    title: "font-black",
    close: "rounded-xl border-[3px] border-game-black bg-game-rose",
  },

  /* 히든 보스가 막아설 때 쓰는 흰 종이. 제목과 닫기 버튼이 도트 모양이다. */
  paper: {
    dialog:
      "border-game-black bg-white text-game-black outline-white [--focus:var(--game-black)]",
    title: "font-pixel font-bold",
    close: "pixel-nav-button pixel-rose",
  },
} as const;

export default function GameDialog({
  title,
  tone = "night",
  onClose,
  children,
}: {
  title: string;
  tone?: keyof typeof TONES;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  /* 화면에서 빠지기 전에 닫아야 브라우저가 키보드 위치를 팝업을 연 버튼으로 돌려준다.
     useEffect 의 정리는 빠진 뒤에 돌아서 맨 처음으로 되돌아간다. */
  useLayoutEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={`
        fixed inset-0 m-auto max-h-[94dvh]
        w-[90%] max-w-[400px]
        overflow-y-auto overscroll-contain
        rounded-3xl border-4 p-4 outline-4
        backdrop:bg-black/75
        ${TONES[tone].dialog}
      `}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className={`min-w-0 text-xl leading-tight ${TONES[tone].title}`}>
          {title}
        </h2>

        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className={`
            game-button flex h-10 w-10 shrink-0
            items-center justify-center
            ${TONES[tone].close}
          `}
        >
          <X size={24} strokeWidth={4} />
        </button>
      </div>

      {children}
    </dialog>
  );
}
