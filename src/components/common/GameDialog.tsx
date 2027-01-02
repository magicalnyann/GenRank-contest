"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

/* ========================================
   최애뺏기! - 공통 팝업

   바깥을 누르거나 Esc 를 누르면 닫힌다.
======================================== */

export default function GameDialog({
  title,
  onClose,
  children,
}: {
  title: string;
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
      className="
        fixed inset-0 m-auto max-h-[94dvh]
        w-[90%] max-w-[400px]
        overflow-y-auto overscroll-contain
        rounded-3xl border-4 border-white
        bg-game-navy p-4 text-white [--focus:var(--game-mint)]
        outline-4 outline-game-black
        backdrop:bg-black/75
      "
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 text-xl font-black leading-tight">{title}</h2>

        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="
            game-button flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl border-[3px] border-game-black
            bg-game-rose
          "
        >
          <X size={24} strokeWidth={4} />
        </button>
      </div>

      {children}
    </dialog>
  );
}
