import { describe, expect, it } from "vitest";

import { countOf, nthOf, withJosa } from "@/lib/korean";

describe("withJosa", () => {
  it.each([
    ["진라면", "을/를", "진라면을"],
    ["페리카나", "을/를", "페리카나를"],
    ["롱샴", "은/는", "롱샴은"],
    ["클로드", "은/는", "클로드는"],
    ["구글 AI 개요", "이/가", "구글 AI 개요가"],
    ["네이버 AI 브리핑", "과/와", "네이버 AI 브리핑과"],

    /* 숫자와 영문은 읽는 소리로 고른다. */
    ["PS5", "을/를", "PS5를"],
    ["Xbox Series X", "은/는", "Xbox Series X는"],
    ["BBQ", "이/가", "BBQ가"],
    ["GPT", "은/는", "GPT는"],
    ["Claude Haiku 5.5", "을/를", "Claude Haiku 5.5를"],
    ["STAGE 01", "은/는", "STAGE 01은"],

    /* "로" 는 ㄹ 받침 뒤에서도 "로" 다. */
    ["진라면", "으로/로", "진라면으로"],
    ["롯데월드몰", "으로/로", "롯데월드몰로"],
    ["갤럭시", "으로/로", "갤럭시로"],
  ] as const)("%s + %s", (word, particle, expected) => {
    expect(withJosa(word, particle)).toBe(expected);
  });
});

describe("countOf", () => {
  it("여섯까지는 말로, 그보다 크면 숫자로 센다", () => {
    expect(countOf(1, "곳")).toBe("한 곳");
    expect(countOf(4, "번")).toBe("네 번");
    expect(countOf(6, "곳")).toBe("여섯 곳");
    expect(countOf(7, "곳")).toBe("7곳");
    expect(countOf(0, "번")).toBe("0번");
  });
});

describe("nthOf", () => {
  it("한 번째가 아니라 첫 번째라고 적는다", () => {
    expect(nthOf(1)).toBe("첫 번째");
    expect(nthOf(2)).toBe("두 번째");
    expect(nthOf(3)).toBe("세 번째");
    expect(nthOf(12)).toBe("12번째");
  });
});
