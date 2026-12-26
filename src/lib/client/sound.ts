"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/* ========================================
   최애뺏기! - 소리

   음소거는 모든 화면이 함께 쓰고, 다음에 들어와도 유지한다.
   효과음은 파일 없이 Web Audio 로 만든다.
======================================== */

/* ========================================
   01. 음소거
======================================== */

const STORAGE_KEY = "ntr_muted";

const listeners = new Set<() => void>();

let muted: boolean | null = null;

export function isMuted(): boolean {
  if (muted === null) {
    try {
      muted = localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
      /* 저장소를 쓸 수 없는 브라우저에서는 이번 방문 동안만 기억한다. */
      muted = false;
    }
  }

  return muted;
}

export function setMuted(next: boolean) {
  muted = next;

  try {
    localStorage.setItem(STORAGE_KEY, String(next));
  } catch {
    /* 위와 같다. */
  }

  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function useMuted(): boolean {
  return useSyncExternalStore(subscribe, isMuted, () => false);
}

/* ========================================
   02. 배경음악

   브라우저는 사용자가 화면을 누르기 전에는 소리를 막는다.
   막히면 첫 입력을 기다렸다가 다시 재생한다.
======================================== */

const FIRST_INPUTS = ["click", "touchend", "keydown"] as const;

export function useBgm(
  src: string | null,
  { volume = 0.5, loop = true }: { volume?: number; loop?: boolean } = {}
) {
  const silent = useMuted();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!src) return;

    const audio = new Audio(src);

    audio.volume = volume;
    audio.loop = loop;
    audio.muted = isMuted();
    audioRef.current = audio;

    let disposed = false;

    const stopWaiting = () => {
      FIRST_INPUTS.forEach((name) => window.removeEventListener(name, play));
    };

    function play() {
      if (disposed || document.hidden || !audio.paused || audio.ended) return;

      audio.play().then(stopWaiting, () => {
        if (disposed) return;

        FIRST_INPUTS.forEach((name) => window.addEventListener(name, play));
      });
    }

    /* 다른 앱이나 탭으로 옮겨 가면 멈춘다. */
    const handleVisibility = () => {
      if (document.hidden) audio.pause();
      else play();
    };

    document.addEventListener("visibilitychange", handleVisibility);

    play();

    return () => {
      disposed = true;
      stopWaiting();
      document.removeEventListener("visibilitychange", handleVisibility);

      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
    };
  }, [src, volume, loop]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = silent;
  }, [silent, src]);
}

/* ========================================
   03. 효과음
======================================== */

interface Tone {
  /* 시작하는 때와 길이(초) */
  at: number;
  length: number;

  /* 시작 음과 끝 음(Hz) */
  from: number;
  to?: number;

  wave?: OscillatorType;
  gain?: number;
}

const EFFECTS = {
  /* 버튼 */
  click: [{ at: 0, length: 0.05, from: 540, to: 820, wave: "square", gain: 0.05 }],

  /* 스테이지 카드 넘기기 */
  card: [
    { at: 0, length: 0.07, from: 300, to: 620, wave: "triangle", gain: 0.16 },
    { at: 0.05, length: 0.06, from: 720, to: 980, wave: "triangle", gain: 0.1 },
  ],

  /* 대사 한 글자 */
  type: [{ at: 0, length: 0.02, from: 1080, wave: "square", gain: 0.018 }],

  /* 속사정 발견 */
  clue: [
    { at: 0, length: 0.12, from: 659, wave: "triangle", gain: 0.16 },
    { at: 0.09, length: 0.12, from: 784, wave: "triangle", gain: 0.16 },
    { at: 0.18, length: 0.12, from: 988, wave: "triangle", gain: 0.16 },
    { at: 0.27, length: 0.34, from: 1319, wave: "triangle", gain: 0.18 },
  ],

  /* 역린 발동 */
  taboo: [
    { at: 0, length: 0.5, from: 220, to: 55, wave: "sawtooth", gain: 0.2 },
    { at: 0, length: 0.5, from: 233, to: 58, wave: "sawtooth", gain: 0.2 },
    { at: 0.06, length: 0.16, from: 880, to: 180, wave: "square", gain: 0.07 },
  ],

  success: [
    { at: 0, length: 0.14, from: 523, wave: "square", gain: 0.08 },
    { at: 0.12, length: 0.14, from: 659, wave: "square", gain: 0.08 },
    { at: 0.24, length: 0.14, from: 784, wave: "square", gain: 0.08 },
    { at: 0.36, length: 0.5, from: 1047, wave: "square", gain: 0.09 },
    { at: 0.36, length: 0.5, from: 1319, wave: "triangle", gain: 0.12 },
  ],

  failure: [
    { at: 0, length: 0.22, from: 392, to: 370, wave: "triangle", gain: 0.18 },
    { at: 0.2, length: 0.22, from: 349, to: 330, wave: "triangle", gain: 0.18 },
    { at: 0.4, length: 0.6, from: 294, to: 196, wave: "triangle", gain: 0.2 },
  ],

  /* 새 엔딩, 새 칭호 */
  achievement: [
    { at: 0, length: 0.08, from: 988, wave: "square", gain: 0.07 },
    { at: 0.08, length: 0.42, from: 1319, wave: "square", gain: 0.08 },
  ],
} satisfies Record<string, Tone[]>;

export type SoundEffect = keyof typeof EFFECTS;

let context: AudioContext | null = null;

export function playSound(name: SoundEffect) {
  if (typeof window === "undefined" || isMuted()) return;

  /* 화면을 한 번도 누르지 않았으면 브라우저가 소리를 막는다. */
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) {
    return;
  }

  try {
    context ??= new AudioContext();

    if (context.state === "suspended") void context.resume();

    const start = context.currentTime + 0.01;

    for (const tone of EFFECTS[name] as Tone[]) {
      const oscillator = context.createOscillator();
      const volume = context.createGain();

      const from = start + tone.at;
      const until = from + tone.length;

      oscillator.type = tone.wave ?? "sine";
      oscillator.frequency.setValueAtTime(tone.from, from);

      if (tone.to) {
        oscillator.frequency.exponentialRampToValueAtTime(tone.to, until);
      }

      /* 뚝 끊기는 소리가 나지 않도록 끝을 줄인다. */
      volume.gain.setValueAtTime(tone.gain ?? 0.1, from);
      volume.gain.exponentialRampToValueAtTime(0.0001, until);

      oscillator.connect(volume).connect(context.destination);
      oscillator.start(from);
      oscillator.stop(until);
    }
  } catch {
    /* 소리를 낼 수 없어도 게임은 이어진다. */
  }
}
