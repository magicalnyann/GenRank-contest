"use client";

import { useEffect, useRef } from "react";

import { assetUrl } from "@/lib/assetUrl";

import { isMuted, useMuted } from "./sound";

/* ========================================
   최애뺏기! - 캐릭터 목소리

   브라우저는 사용자가 화면을 누르기 전에는 소리를 막는다.
   그때는 첫 입력을 기다렸다가, 아직 같은 대사이면 재생한다.
======================================== */

const FIRST_INPUTS = ["click", "touchend", "keydown"] as const;

/* lineKey 가 바뀔 때마다 src 를 한 번 재생한다. src 가 null 이면 아무것도 하지 않는다. */
export function useVoice(src: string | null, lineKey: string) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const muted = useMuted();

  useEffect(() => {
    if (!src) return;

    const audio = new Audio(assetUrl(src));

    audio.volume = 0.8;
    audio.preload = "auto";
    audio.muted = isMuted();
    audioRef.current = audio;

    const stopWaiting = () => {
      FIRST_INPUTS.forEach((name) => window.removeEventListener(name, play));
    };

    function play() {
      stopWaiting();

      /* 등록되지 않은 목소리여도 게임은 이어진다. */
      audio.play().catch(() => {});
    }

    audio.play().catch(() => {
      if (audioRef.current !== audio) return;

      FIRST_INPUTS.forEach((name) => window.addEventListener(name, play));
    });

    return () => {
      stopWaiting();
      audio.pause();
      audioRef.current = null;
    };
  }, [src, lineKey]);

  /* 재생 중에 음소거를 바꿔도 바로 반영한다. */
  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted]);
}
