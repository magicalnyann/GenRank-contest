import "server-only";

import { createHmac } from "node:crypto";
import { isIPv4, isIPv6 } from "node:net";

import { dayKey } from "./config";
import { GameError } from "./errors";

/* ========================================
   최애뺏기! - 접속 주소(IP)마다 요청을 제한한다. 세 겹이다.

   1. 호스팅의 방화벽: 짧은 시간에 몰려온 요청을 서버에 닿기 전에 막는다.
      (Vercel Firewall 의 규칙. README 의 "보안" 참고)
   2. assertRateLimit: 분 단위 제한. 횟수를 프로세스 메모리에 두므로
      서버 인스턴스마다 따로 센다.
   3. clientBucket: 하루 단위 한도. 저장소에서 모든 서버가 함께 센다.
      쿠키를 지워 새 사용자인 척해도 AI 요청을 끝없이 쓸 수 없다.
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

const UNKNOWN_CLIENT = "unknown";

/* 한 사람이 쓰는 주소의 범위. IPv6 는 한 회선에 주소가 수없이 많이 주어지므로
   앞쪽 64비트가 같으면 같은 곳으로 본다. */
function networkOf(address: string): string {
  const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)?.[1];

  if (mapped) return mapped;
  if (!isIPv6(address)) return address;

  const [head = "", tail] = address.toLowerCase().split("%")[0]!.split("::");
  const front = head ? head.split(":") : [];
  const back = tail ? tail.split(":") : [];

  const groups =
    tail === undefined
      ? front
      : [
          ...front,
          ...Array<string>(Math.max(0, 8 - front.length - back.length)).fill("0"),
          ...back,
        ];

  return `${groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":")}::/64`;
}

/* 프록시가 붙여 준 헤더에서 접속 주소를 얻는다.
   Vercel 은 방문자가 보낸 X-Forwarded-For 를 버리고 실제 주소로 바꿔 넣는다. */
export function getClientKey(request: Request): string {
  const address =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim();

  if (!address || !(isIPv4(address) || isIPv6(address))) return UNKNOWN_CLIENT;

  return networkOf(address);
}

/* 하루 한도를 셀 때 쓰는 이름. 주소를 알 수 없으면 null
   주소는 저장하지 않는다. 서버만 아는 값과 날짜를 섞은 해시로 바꾸므로
   되돌릴 수 없고, 어제의 기록과 이어 볼 수도 없다. */
export function clientBucket(
  kind: "chat" | "games",
  client: string,
  now: number = Date.now()
): string | null {
  if (client === UNKNOWN_CLIENT) return null;

  const day = dayKey(now);

  const tag = createHmac("sha256", process.env.SUPABASE_SECRET_KEY || "ntr")
    .update(`${day} ${client}`)
    .digest("base64url")
    .slice(0, 22);

  return `ip-${kind}:${tag}:${day}`;
}
