"use client";

import { useEffect } from "react";

import { buttonStyle } from "@/components/common/buttonStyle";
import DesignTokens from "@/components/common/DesignTokens";

import "./globals.css";

/* ========================================
   최애뺏기! - 틀(layout)까지 그리지 못했을 때

   layout 대신 나오므로 html 과 body 를 스스로 갖는다.
======================================== */

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="ko">
      <head>
        <DesignTokens />
      </head>

      <body>
        <title>화면을 불러오지 못했습니다 | 최애뺏기!</title>

        <main className="flex min-h-dvh flex-col items-start justify-center gap-4 bg-game-yellow p-6 text-game-black [--focus:var(--game-black)]">
          <h1 className="text-3xl font-black leading-tight">
            화면을 불러오지 못했습니다
          </h1>

          <p className="text-base font-bold leading-relaxed">
            잠시 뒤에 다시 시도해 주세요.
          </p>

          <button
            type="button"
            onClick={retry}
            className={buttonStyle("white", "large")}
          >
            다시 시도
          </button>
        </main>
      </body>
    </html>
  );
}
