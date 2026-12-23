"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export default function MenuBGM() {
  const pathname = usePathname();

  const audioRef = useRef<HTMLAudioElement>(null);

  const isMenuPage =
    pathname === "/stages" ||
    pathname === "/collection/taboos" ||
    pathname === "/collection/endings" ||
    pathname === "/ranking";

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

  return (
    <audio
      id="menu-bgm" ref={audioRef}
      src="/audio/bgm/level_select.mp3"
      preload="auto"
      loop
    />
  );
}