import type { ReactNode } from "react";
import Link from "next/link";

/* ========================================
   최애뺏기! - 안내 한 줄만 있는 화면 (없는 주소, 오류)
======================================== */

export default function NoticeScreen({
  image,
  title,
  message,
  children,
}: {
  image: string;
  title: string;
  message: string;
  children?: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[540px] flex-col items-center justify-center bg-[#170F35] p-6 text-center">
      {/* 없는 주소 화면은 모든 페이지에 딸려 가므로, 실제로 보일 때만 그림을 받는다. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" loading="lazy" className="h-40 w-40" />

      <h1 className="mt-4 text-2xl font-black text-white">{title}</h1>

      <p className="mt-2 text-base font-bold text-white/75">{message}</p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {children}

        <Link
          href="/"
          className="game-button rounded-xl border-4 border-game-black bg-game-yellow px-5 py-3 font-black text-game-black"
        >
          첫 화면으로
        </Link>
      </div>
    </main>
  );
}
