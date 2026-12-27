import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchApi } from "@/lib/client/api";

/* ========================================
   조회 API 의 오류 안내

   랭킹, 도감, 결과 화면은 이 문장을 그대로 보여 준다.
======================================== */

const answer = (body: string, status: number, type: string) => {
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response(body, { status, headers: { "Content-Type": type } })
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("조회 API", () => {
  it("받은 데이터를 돌려준다", async () => {
    answer('{"success":true,"data":{"total":3}}', 200, "application/json");

    expect(await fetchApi("/api/ranking")).toEqual({ total: 3 });
  });

  it("서버가 보낸 오류 문장은 그대로 쓴다", async () => {
    answer(
      '{"success":false,"error":{"code":"RATE_LIMIT","message":"너무 빠르게 여러 번 눌렀습니다."}}',
      429,
      "application/json; charset=utf-8"
    );

    await expect(fetchApi("/api/ranking")).rejects.toMatchObject({
      code: "RATE_LIMIT",
      message: "너무 빠르게 여러 번 눌렀습니다.",
    });
  });

  it("방화벽이 막으면 인터넷 탓을 하지 않고 1분 뒤에 하라고 알린다", async () => {
    answer("Too Many Requests\n", 429, "text/plain; charset=utf-8");

    await expect(fetchApi("/api/ranking")).rejects.toMatchObject({
      message: "요청이 몰려 잠시 막혔습니다. 1분 뒤에 다시 시도해 주세요.",
    });
  });

  it("다른 곳에서 온 오류 화면은 옮기지 않는다", async () => {
    answer("<html>502 Bad Gateway</html>", 502, "text/html");

    await expect(fetchApi("/api/ranking")).rejects.toMatchObject({
      message: "서버의 대답을 읽지 못했습니다. 다시 시도해 주세요.",
    });
  });

  it("서버에 닿지 못했을 때만 인터넷 연결을 확인하라고 한다", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("Failed to fetch");
    });

    await expect(fetchApi("/api/ranking")).rejects.toMatchObject({
      code: "NETWORK",
      message:
        "서버에 닿지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.",
    });
  });
});
