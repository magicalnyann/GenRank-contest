import { describe, expect, it } from "vitest";

import { EXCERPT_MAX_LENGTH, excerptOf } from "@/lib/genrank/excerpt";

/* ========================================
   AI 답변에서 브랜드가 나온 부분 찾기
======================================== */

const XBOX = ["Xbox Series X", "엑스박스"];

describe("발췌", () => {
  it("브랜드가 나온 문장 하나를 서식 기호 없이 옮긴다", () => {
    const answer = [
      "## 추천 순위",
      "",
      "가족용으로는 스위치 2가 무난해요. **Xbox Series X**는 구독 게임이 많아서 좋아요. 예산도 확인하세요.",
    ].join("\n");

    expect(excerptOf(answer, XBOX)).toBe(
      "Xbox Series X는 구독 게임이 많아서 좋아요."
    );
  });

  it("인용 링크와 각주 번호는 지우고 링크의 글자는 남긴다", () => {
    expect(
      excerptOf(
        "- [엑스박스](https://x.example)는 게임패스가 강점입니다 [3] [12]. ([a.example](https://a.example/1), [b.example](https://b.example))",
        XBOX
      )
    ).toBe("엑스박스는 게임패스가 강점입니다.");
  });

  it("표에서만 나오면 칸을 이어서 보여 준다", () => {
    const answer = [
      "| 기기 | 특징 |",
      "|---|:---:|",
      "| **Xbox Series X** | 게임패스 |",
    ].join("\n");

    expect(excerptOf(answer, XBOX)).toBe("Xbox Series X · 게임패스");
  });

  it("이름만 있는 제목보다 설명이 있는 줄을 고른다", () => {
    const answer = [
      "### 3. Xbox Series X",
      "구독으로 여러 게임을 즐기려면 Xbox Series X가 잘 맞아요.",
    ].join("\n");

    expect(excerptOf(answer, XBOX)).toBe(
      "구독으로 여러 게임을 즐기려면 Xbox Series X가 잘 맞아요."
    );
  });

  it("소수점과 날짜에서는 문장을 끊지 않는다", () => {
    expect(
      excerptOf("평점 4.5점인 엑스박스는 12.20 기준으로 재고가 있습니다.", XBOX)
    ).toBe("평점 4.5점인 엑스박스는 12.20 기준으로 재고가 있습니다.");
  });

  it("긴 문장은 이름이 보이도록 자르고 … 를 붙인다", () => {
    const answer = `${"앞쪽 설명이 길게 이어지고 ".repeat(12)}엑스박스는 ${"뒤쪽 설명도 길게 이어지며 ".repeat(12)}끝난다`;
    const quote = excerptOf(answer, XBOX)!;

    expect(quote).toContain("엑스박스");
    expect(quote.startsWith("…")).toBe(true);
    expect(quote.endsWith("…")).toBe(true);
    expect(quote.length).toBeLessThanOrEqual(EXCERPT_MAX_LENGTH + 2);
  });

  it("대소문자는 가리지 않고, 없으면 null 이다", () => {
    expect(excerptOf("XBOX SERIES X도 후보에 넣을 만합니다.", XBOX)).toBe(
      "XBOX SERIES X도 후보에 넣을 만합니다."
    );
    expect(excerptOf("스위치 2를 추천합니다.", XBOX)).toBeNull();
    expect(excerptOf("", XBOX)).toBeNull();
  });
});
