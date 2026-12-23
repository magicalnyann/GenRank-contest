import "server-only";

import { GameError } from "./errors";

/* ========================================
   최애뺏기! - 요청 빈도 제한 (고정 구간)

   횟수를 프로세스 메모리에 두므로 서버 인스턴스마다 따로 센다.
   배포 환경에서는 호스팅의 제한 기능이나 공유 저장소를 함께 써야 한다.
======================================== */

interface Counter {
  count: number;
  resetAt: number;
}

const COUNTERS_KEY = Symbol.for("ntr.rateLimitCounters");

type GlobalWithCounters = typeof globalThis & {
  [COUNTERS_KEY]?: Map<string, Counter>;
};

const MAX_KEYS = 20_000;

function getCounters(): Map<string, Counter> {
  const scope = globalThis as GlobalWithCounters;

  scope[COUNTERS_KEY] ??= new Map();

  return scope[COUNTERS_KEY];
}

export function assertRateLimit(
  bucket: string,
  key: string,
  rule: { limit: number; windowMs: number },
  now: number = Date.now()
): void {
  const counters = getCounters();
  const id = `${bucket}:${key}`;
  const current = counters.get(id);

  if (!current || current.resetAt <= now) {
    if (counters.size >= MAX_KEYS) {
      for (const [k, v] of counters) {
        if (v.resetAt <= now) counters.delete(k);
      }

      /* 그래도 가득 차 있으면 새 키는 세지 않고 통과시킨다. */
      if (counters.size >= MAX_KEYS) return;
    }

    counters.set(id, { count: 1, resetAt: now + rule.windowMs });

    return;
  }

  if (current.count >= rule.limit) {
    throw new GameError("RATE_LIMIT");
  }

  current.count += 1;
}

/* 프록시가 붙여 준 헤더에서 클라이언트 주소를 얻는다. */
export function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();

  return first || request.headers.get("x-real-ip")?.trim() || "unknown";
}
