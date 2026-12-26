"use client";

import { useEffect, useRef, type ReactNode } from "react";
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

  useEffect(() => {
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
        bg-[#170F35] p-4 text-white
        outline-4 outline-game-black
        backdrop:bg-black/70 backdrop:backdrop-blur-[3px]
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
            bg-[#FF1744]
          "
        >
          <X size={24} strokeWidth={4} />
        </button>
      </div>

      {children}
    </dialog>
  );
}
