import { randomUUID } from "node:crypto";

import { describe, expect, it } from "vitest";

import { publicName } from "@/lib/server/identity";

describe("랭킹에 보여 줄 이름", () => {
  it("같은 사용자는 언제나 같은 이름이고, 이름에 사용자 ID 가 들어가지 않는다", () => {
    const userId = "0b1f6c1e-6f0e-4c55-9a53-0d7f3a1c2b4d";
    const name = publicName(userId);

    expect(publicName(userId)).toBe(name);
    expect(name).toMatch(/^[가-힣]+( [가-힣]+){1,2} #\d{4}$/);

    for (const part of userId.split("-")) expect(name).not.toContain(part);
  });

  it("사용자가 다르면 이름도 거의 겹치지 않는다", () => {
    const names = Array.from({ length: 1000 }, () => publicName(randomUUID()));

    /* 2,500만 가지 가운데 1,000개면 겹치는 이름은 많아야 한두 개다. */
    expect(new Set(names).size).toBeGreaterThan(995);
  });
});
