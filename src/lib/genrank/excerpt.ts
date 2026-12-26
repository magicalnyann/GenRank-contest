/* ========================================
   최애뺏기! - AI 답변에서 브랜드가 나온 부분 찾기

   GenRank 는 AI 서비스의 답변 원문(마크다운)을 준다.
   원문은 보관하지 않고, 브랜드를 언급한 문장 하나만 그대로 옮겨 둔다.
   표현은 고치지 않고 서식 기호만 지운다. 길면 자르고 … 를 붙인다.
======================================== */

export const EXCERPT_MAX_LENGTH = 110;

/* 이름이 뒤쪽에 있을 때 이름 앞에 남기는 길이 */
const LEAD_LENGTH = 30;

/* 이보다 짧은 문장은 뜻이 통하지 않으므로 앞뒤 문장과 함께 보여 준다. */
const MIN_SENTENCE = 20;

function plainText(line: string): string {
  return line
    /* ([gallup.co.kr](https://…)) 처럼 괄호 안에 링크만 있는 인용 표시 */
    .replace(/\s*\((?:\[[^\]]*\]\([^)]*\)[,;\s]*)+\)/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    /* 네이버 답변의 [7] [10] */
    .replace(/(?:\s*\[\d+\])+/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[*_`~]{1,3}/g, "")

    /* 제목, 인용, 목록 기호. "### 3. 제목" 처럼 겹치기도 한다. */
    .replace(/^\s*(?:(?:#{1,6}|>|[-+•]|\d+[.)])\s+)+/, "")
    .replace(/\s+/g, " ")

    /* 앞에 붙은 화살표나 그림 문자 */
    .replace(/^[^\p{L}\p{N}"'‘’“”「『(<]+/u, "")
    .trim();
}

function isTableRow(line: string): boolean {
  return /^\s*\|.*\|\s*$/.test(line);
}

function tableText(line: string): string {
  return line
    .split("|")
    .map((cell) => plainText(cell))
    .filter((cell) => cell && !/^:?-+:?$/.test(cell))
    .join(" · ");
}

function indexOfName(text: string, names: readonly string[]): number {
  const lower = text.toLowerCase();

  return names.reduce((found, name) => {
    const index = lower.indexOf(name.toLowerCase());

    return index >= 0 && (found < 0 || index < found) ? index : found;
  }, -1);
}

/* 이름이 들어간 문장만 남긴다. 소수점(2.5)이나 날짜(6.13)에서는 끊지 않는다. */
function sentenceWith(text: string, names: readonly string[]): string {
  const sentence = text
    .split(/(?<=[.!?。])\s+/)
    .find((part) => indexOfName(part, names) >= 0);

  return sentence && sentence.length >= MIN_SENTENCE ? sentence : text;
}

function shorten(text: string, names: readonly string[]): string {
  if (text.length <= EXCERPT_MAX_LENGTH) return text;

  const index = Math.max(0, indexOfName(text, names));

  /* 이름이 잘린 글의 뒤쪽 끝에 걸리면 이름 조금 앞에서부터 보여 준다. */
  let start = 0;

  if (index > EXCERPT_MAX_LENGTH - LEAD_LENGTH) {
    const space = text.lastIndexOf(" ", index - LEAD_LENGTH);

    start = space > 0 ? space + 1 : index - LEAD_LENGTH;
  }

  const cut = text.slice(start, start + EXCERPT_MAX_LENGTH).trimEnd();

  return `${start > 0 ? "…" : ""}${cut}${
    start + EXCERPT_MAX_LENGTH < text.length ? "…" : ""
  }`;
}

/* 답변에서 names 가운데 하나가 나온 부분. 없으면 null */
export function excerptOf(
  answer: string,
  names: readonly string[]
): string | null {
  const lines = answer.split(/\r?\n/).flatMap((raw) => {
    const table = isTableRow(raw);
    const text = table ? tableText(raw) : plainText(raw);

    if (indexOfName(text, names) < 0) return [];

    /* 제목처럼 이름만 있는 줄은 내용이 없다. */
    const bare = names.some(
      (name) => text.length <= name.length + 4 && text.length < 16
    );

    return [{ text, rank: bare ? 2 : table ? 1 : 0 }];
  });

  const best = lines.reduce<(typeof lines)[number] | null>(
    (chosen, line) => (!chosen || line.rank < chosen.rank ? line : chosen),
    null
  );

  return best ? shorten(sentenceWith(best.text, names), names) : null;
}
