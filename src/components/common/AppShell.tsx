"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "motion/react";

import { playSound, preloadSounds, useBgm } from "@/lib/client/sound";

/* ========================================
   최애뺏기! - 모든 화면이 함께 쓰는 소리와 움직임 설정
======================================== */

const MENU_PATHS = [
  "/stages",
  "/brands",
  "/questions",
  "/categories",
  "/collection",
  "/ranking",
];

/* 화면의 배경음악. 게임과 결과 화면은 스스로 정한다.
   메뉴 화면을 오가는 동안에는 음악이 끊기지 않는다. */
function bgmFor(pathname: string): string | null {
  if (pathname === "/") return "/audio/bgm/title.mp3";

  const isMenu = MENU_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  return isMenu ? "/audio/bgm/level_select.mp3" : null;
}

export default function AppShell({ children }: { children: ReactNode }) {
  useBgm(bgmFor(usePathname()));

  /* 버튼과 링크를 누르는 소리. 따로 소리를 내는 버튼에는 data-sound="off" 를 붙인다. */
  useEffect(() => {
    /* 화면을 다 그린 뒤에 받아 둔다. */
    const timer = window.setTimeout(() => preloadSounds(["click"]), 1000);

    const handleClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;

      const button = event.target.closest<HTMLElement>(
        "button, a[href], summary"
      );

      if (button && button.dataset.sound !== "off") playSound("click");
    };

    /* 화면이 바뀌며 버튼이 사라지기 전에 알아챈다. */
    document.addEventListener("click", handleClick, true);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("click", handleClick, true);
    };
  }, []);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
