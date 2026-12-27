import { afterEach, describe, expect, it, vi } from "vitest";

import { DAY_MS } from "@/lib/server/config";
import {
  assertRateLimit,
  clientBucket,
  getClientKey,
} from "@/lib/server/rateLimit";

/* ========================================
   접속 주소를 읽고 세는 방법
======================================== */

const from = (headers: Record<string, string>) =>
  getClientKey(new Request("http://localhost/api/chat", { headers }));

describe("접속 주소", () => {
  it("프록시가 붙여 준 첫 번째 주소를 쓴다", () => {
    expect(from({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" })).toBe(
      "203.0.113.7"
    );
    expect(from({ "x-real-ip": "203.0.113.7" })).toBe("203.0.113.7");
    expect(from({ "x-forwarded-for": "::ffff:203.0.113.7" })).toBe(
      "203.0.113.7"
    );
  });

  it("IPv6 는 같은 회선(앞 64비트)이면 같은 곳으로 본다", () => {
    const home = "2001:db8:12:34::/64";

    for (const address of [
      "2001:db8:12:34:aaaa:bbbb:cccc:dddd",
      "2001:0db8:0012:0034::1",
      "2001:DB8:12:34::ffff",
    ]) {
      expect(from({ "x-forwarded-for": address }), address).toBe(home);
    }

    expect(from({ "x-forwarded-for": "2001:db8:12:35::1" })).not.toBe(home);
    expect(from({ "x-forwarded-for": "::1" })).toBe("0:0:0:0::/64");
  });

  it("주소가 아닌 값은 믿지 않는다", () => {
    expect(from({})).toBe("unknown");
    expect(from({ "x-forwarded-for": "<script>" })).toBe("unknown");
    expect(from({ "x-forwarded-for": "999.1.1.1" })).toBe("unknown");
  });
});

describe("하루 한도를 세는 이름", () => {
  const NOON = Date.UTC(2026, 11, 27, 3);

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("주소를 드러내지 않고, 날짜와 서버의 비밀 값이 다르면 달라진다", () => {
    const today = clientBucket("chat", "203.0.113.7", NOON)!;

    expect(today).toMatch(/^ip-chat:[\w-]{22}:2026-12-27$/);
    expect(today).not.toContain("203.0.113.7");
    expect(clientBucket("chat", "203.0.113.7", NOON + 60_000)).toBe(today);

    const tag = (bucket: string | null) => bucket!.split(":")[1];

    expect(tag(clientBucket("chat", "203.0.113.8", NOON))).not.toBe(tag(today));
    expect(tag(clientBucket("chat", "203.0.113.7", NOON + DAY_MS))).not.toBe(
      tag(today)
    );

    vi.stubEnv("SUPABASE_SECRET_KEY", "other-secret");
    expect(tag(clientBucket("chat", "203.0.113.7", NOON))).not.toBe(tag(today));
  });

  it("주소를 모르면 세지 않는다", () => {
    expect(clientBucket("games", "unknown", NOON)).toBeNull();
  });
});

describe("분 단위 제한", () => {
  it("구간이 끝나면 다시 받고, 다른 주소는 따로 센다", () => {
    const rule = { limit: 2, windowMs: 1_000 };
    const ask = (key: string, now: number) =>
      assertRateLimit("rate-test", key, rule, now);

    ask("a", 0);
    ask("a", 10);
    expect(() => ask("a", 20)).toThrow(/너무 빠르게/);

    ask("b", 20);
    ask("a", 1_000);
  });
});
