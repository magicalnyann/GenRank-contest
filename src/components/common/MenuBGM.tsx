"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export default function MenuBGM() {
  const pathname = usePathname();

  const audioRef =
    useRef<HTMLAudioElement>(null);

  /* ========================================
     공용 메뉴 BGM 적용 페이지
  ======================================== */

  const isMenuPage =
    pathname === "/stages" ||
    pathname === "/collection/taboos" ||
    pathname === "/collection/endings" ||
    pathname === "/ranking";

  /* ========================================
     메뉴 BGM 재생
  ======================================== */

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.volume = 0.5;

    if (!isMenuPage) {
      audio.pause();
      audio.currentTime = 0;
      return;
    }

    const playBGM = () => {
      if (audio.paused) {
        void audio.play().catch(() => {});
      }
    };

    playBGM();

    window.addEventListener("click", playBGM);
    window.addEventListener("touchend", playBGM);
    window.addEventListener("keydown", playBGM);

    return () => {
      window.removeEventListener("click", playBGM);
      window.removeEventListener("touchend", playBGM);
      window.removeEventListener("keydown", playBGM);
    };
  }, [isMenuPage]);

  /* ========================================
     전체 게임 공용 버튼 효과음
  ======================================== */

  useEffect(() => {
    const buttonSound = new Audio(
      "/audio/sfx/button.wav"
    );

    buttonSound.preload = "auto";
    buttonSound.volume = 0.6;

    const handleButtonClick = (event: MouseEvent) => {
      const target = event.target;

      if (!(target instanceof Element)) return;

      const button = target.closest(
        'button, a[href], [role="button"], .game-button'
      );

      if (!button) return;

      /* 비활성화 버튼 제외 */

      if (
        button.hasAttribute("disabled") ||
        button.getAttribute("aria-disabled") === "true"
      ) {
        return;
      }

      /* 공용 음소거 상태 확인 */

      if (audioRef.current?.muted) return;

      /* 버튼 효과음 재생 */

      buttonSound.currentTime = 0;

      void buttonSound.play().catch((error) => {
        console.warn(
          "버튼 효과음 재생 실패",
          error
        );
      });
    };

    document.addEventListener(
      "click",
      handleButtonClick,
      true
    );

    return () => {
      document.removeEventListener(
        "click",
        handleButtonClick,
        true
      );

      buttonSound.pause();
      buttonSound.removeAttribute("src");
      buttonSound.load();
    };
  }, []);

  /* ========================================
     공용 오디오
  ======================================== */

  return (
    <audio
      id="menu-bgm"
      ref={audioRef}
      src="/audio/bgm/level_select.mp3"
      preload="auto"
      loop
    />
  );
}