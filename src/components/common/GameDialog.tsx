"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

/* ========================================
   최애뺏기! - 공통 팝업
======================================== */

export default function GameDialog({
  title,
  onClose,
  children,
  translucent = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  translucent?: boolean;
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
      className={`
        fixed inset-0 m-auto max-h-[94dvh]
        w-[90%] max-w-[400px]
        overflow-y-auto overscroll-contain
        rounded-3xl p-4

        ${
          translucent
            ? `
              border-2 border-white/80
              bg-white/[0.92]
              text-game-black
              backdrop-blur-md
              shadow-xl
              backdrop:bg-black/50
            `
            : `
              border-4 border-white
              bg-game-navy text-white
              outline-4 outline-game-black
              backdrop:bg-black/75
            `
        }
      `}
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          className="min-w-0 text-xl font-black leading-tight"
          style={
            translucent
              ? { fontFamily: "Galmuri11, sans-serif" }
              : undefined
          }
        >
          {title}
        </h2>

                <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className={`
            game-button flex h-10 w-10 shrink-0
            items-center justify-center
            ${
              translucent
                ? "pixel-nav-button pixel-close"
                : "rounded-xl border-[3px] border-game-black bg-game-rose text-white"
            }
          `}
        >
          <X size={24} strokeWidth={4} />
        </button>
      </div>

      {children}
    </dialog>
  );
}