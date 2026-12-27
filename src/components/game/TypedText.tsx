"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

import { playSound } from "@/lib/client/sound";

/* ========================================
   최애뺏기! - 한 글자씩 나오는 대사

   대사가 바뀌면 key 를 바꿔 새로 만든다.
   화면 낭독기에는 처음부터 전체 대사를 읽어 준다.
   서버가 미리 그린 첫 대사(instant)는 이미 보이는 글이므로 다시 치지 않는다.
======================================== */

const CHAR_MS = 32;

/* 소리는 몇 글자마다 한 번만 낸다. */
const SOUND_EVERY = 3;

export default function TypedText({
  text,
  instant = false,
}: {
  text: string;
  instant?: boolean;
}) {
  return instant ? text : <Typing text={text} />;
}

function Typing({ text }: { text: string }) {
  const reduceMotion = useReducedMotion();
  const chars = Array.from(text);

  const [typed, setTyped] = useState(0);
  const cursorRef = useRef<HTMLSpanElement>(null);

  const shown = reduceMotion ? chars.length : Math.min(typed, chars.length);
  const isDone = shown >= chars.length;

  useEffect(() => {
    if (isDone) return;

    const timer = window.setTimeout(() => {
      setTyped(shown + 1);

      if (shown % SOUND_EVERY === 0 && /\S/.test(chars[shown] ?? "")) {
        playSound("type");
      }
    }, CHAR_MS);

    return () => {
      window.clearTimeout(timer);
    };
  });

  /* 긴 대사는 나오는 자리를 따라 대화창만 내려간다. */
  useEffect(() => {
    const cursor = cursorRef.current;
    const box = cursor?.closest("[data-dialogue]");

    if (isDone || !cursor || !box) return;

    const hidden =
      cursor.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom;

    if (hidden > 0) box.scrollTop += hidden;
  }, [shown, isDone]);

  return (
    <span onClick={() => setTyped(chars.length)}>
      <span className="sr-only">{text}</span>

      <span aria-hidden="true">
        {chars.slice(0, shown).join("")}
        <span ref={cursorRef} />

        {/* 아직 나오지 않은 글자도 자리를 차지해 줄이 흔들리지 않는다. */}
        <span className="opacity-0">{chars.slice(shown).join("")}</span>
      </span>
    </span>
  );
}
