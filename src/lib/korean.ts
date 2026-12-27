/* ========================================
   최애뺏기! - 한국어 조사 고르기

   브랜드와 AI 서비스 이름이 데이터에서 오므로
   받침에 맞는 조사를 코드로 고른다.
======================================== */

type Particle = "은/는" | "이/가" | "을/를" | "과/와" | "으로/로";

type FinalSound = "none" | "rieul" | "other";

/* 숫자와 영문 글자를 한국어로 읽었을 때의 받침 */
const DIGIT_SOUNDS: Record<string, FinalSound> = {
  "0": "other",
  "1": "rieul",
  "3": "other",
  "6": "other",
  "7": "rieul",
  "8": "rieul",
};

const LETTER_SOUNDS: Record<string, FinalSound> = {
  l: "rieul",
  m: "other",
  n: "other",
  r: "rieul",
};

const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;
const FINAL_COUNT = 28;
const RIEUL_INDEX = 8;

function finalSound(word: string): FinalSound {
  const last = word.replace(/[^0-9a-z가-힣]+$/i, "").at(-1);

  if (!last) return "none";

  const code = last.charCodeAt(0);

  if (code >= HANGUL_START && code <= HANGUL_END) {
    const index = (code - HANGUL_START) % FINAL_COUNT;

    if (index === 0) return "none";

    return index === RIEUL_INDEX ? "rieul" : "other";
  }

  return DIGIT_SOUNDS[last] ?? LETTER_SOUNDS[last.toLowerCase()] ?? "none";
}

/* 단어 뒤에 붙일 조사만 돌려준다. */
export function josa(word: string, particle: Particle): string {
  const [closed = "", open = ""] = particle.split("/");
  const sound = finalSound(word);

  /* "로" 는 받침이 없을 때와 ㄹ 받침일 때 쓴다. */
  if (particle === "으로/로") return sound === "other" ? closed : open;

  return sound === "none" ? open : closed;
}

/* 단어에 조사를 붙인다. 예: withJosa("진라면", "을/를") → "진라면을" */
export function withJosa(word: string, particle: Particle): string {
  return word + josa(word, particle);
}

const COUNT_WORDS = ["", "한", "두", "세", "네", "다섯", "여섯"];

/* 세는 말. 예: countOf(6, "곳") → "여섯 곳" */
export function countOf(count: number, unit: string): string {
  const word = COUNT_WORDS[count];

  return word ? `${word} ${unit}` : `${count}${unit}`;
}

/* 차례. 예: nthOf(1) → "첫 번째", nthOf(3) → "세 번째" */
export function nthOf(count: number): string {
  return count === 1 ? "첫 번째" : `${countOf(count, "번")}째`;
}
