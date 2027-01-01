import { describe, expect, it } from "vitest";

import { firstLinePlan, wellFormed } from "@/lib/game/firstLine";

describe("첫 화면에서 쓴 말을 게임 화면으로 넘기기", () => {
  const LINE = "과장님, 진라면은 국물이 순해요.";

  it("기억해 둔 말과 주소의 말이 같으면 보낸다", () => {
    expect(firstLinePlan(LINE, LINE)).toEqual({ send: LINE, fill: null });
  });

  it("주소에 말이 없으면 기억해 둔 말이 남아 있어도 보내지 않는다", () => {
    expect(firstLinePlan(LINE, undefined)).toEqual({ send: null, fill: null });
  });

  it("주소의 말만 오면 보내지 않고 입력창에 채운다", () => {
    expect(firstLinePlan(null, LINE)).toEqual({ send: null, fill: LINE });
  });

  it("두 말이 다르면 주소의 말을 입력창에 채우기만 한다", () => {
    expect(firstLinePlan("예전에 쓴 말", LINE)).toEqual({
      send: null,
      fill: LINE,
    });
  });

  it("채워 넣는 말은 500자에서 자른다", () => {
    expect(firstLinePlan(null, "가".repeat(600)).fill).toBe("가".repeat(500));
  });

  it("아무 말도 없으면 아무것도 하지 않는다", () => {
    expect(firstLinePlan(null, undefined)).toEqual({ send: null, fill: null });
  });

  it("주소에 실었다가 다시 읽은 말은 쓴 말과 같다", () => {
    const line = wellFormed("50% 할인 + 덤, 이건 어때요? #라면 & 김치 😀");
    const url = new URL(`https://example.test/play/1?say=${encodeURIComponent(line)}`);

    expect(url.searchParams.get("say")).toBe(line);
    expect(firstLinePlan(line, url.searchParams.get("say")!).send).toBe(line);
  });

  it("반만 남은 이모지는 주소에 실을 수 있는 글자로 바꾼다", () => {
    const broken = `맛있어요 ${"😀".slice(0, 1)}`;

    expect(() => encodeURIComponent(broken)).toThrow();
    expect(wellFormed(broken)).toBe("맛있어요 \uFFFD");
    expect(() => encodeURIComponent(wellFormed(broken))).not.toThrow();
    expect(wellFormed("멀쩡한 말 😀")).toBe("멀쩡한 말 😀");
  });
});
