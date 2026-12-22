"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

/* ========================================
   최애뺏기! - 메인 화면
   src/app/page.tsx
======================================== */

export default function Home() {
  const audioRef = useRef<HTMLAudioElement>(null);

  /* BGM 자동 재생 */
  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.volume = 0.5;
    audio.loop = true;

    const removeListeners = () => {
      window.removeEventListener("click", playBGM);
      window.removeEventListener("keydown", playBGM);
    };

    function playBGM() {
      if (!audio) return;

      audio.play()
        .then(removeListeners)
        .catch((error) => {
          console.warn("BGM 재생 대기:", error);
        });
    }

    window.addEventListener("click", playBGM);
    window.addEventListener("keydown", playBGM);

    playBGM();

    return () => {
      removeListeners();
      audio.pause();
    };
  }, []);

  return (
    <main
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100dvh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#100d1a",
        overflow: "hidden",
      }}
    >
      {/* 메인 BGM 자동 재생 */}
      <audio
        ref={audioRef}
        src="/audio/bgm/title.mp3"
        autoPlay
        loop
        preload="auto"
      />

      {/* 게임 화면 */}
      <div
        style={{
          position: "relative",
          width: "min(100vw, 56.25dvh, 480px)",
          aspectRatio: "9 / 16",
          overflow: "hidden",
          backgroundColor: "#ffdf00",
        }}
      >
        {/* 메인 일러스트 */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "url('/images/backgrounds/main.png')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            zIndex: 1,
          }}
        />

        {/* 제목 로고 */}
        <div
          role="img"
          aria-label="최애뺏기!"
          style={{
            position: "absolute",
            bottom: "9%",
            left: "2%",
            width: "96%",
            height: "17%",
            backgroundImage:
              "url('/images/ui/main_title.png')",
            backgroundSize: "contain",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            zIndex: 2,
          }}
        />

        {/* 게임 시작 버튼 */}
        <Link
          href="/stages"
          aria-label="게임 시작"
          style={{
            position: "absolute",
            bottom: "1.5%",
            left: "20%",
            width: "60%",
            height: "7%",
            backgroundImage:
              "url('/images/ui/start_button.png')",
            backgroundSize: "contain",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            cursor: "pointer",
            zIndex: 3,
          }}
        />
      </div>
    </main>
  );
}