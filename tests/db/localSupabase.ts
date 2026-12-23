import { createHmac } from "node:crypto";

import { createServerSupabase } from "@/lib/supabase/server";

import type { ServerSupabase } from "@/lib/supabase/server";

/* ========================================
   로컬 테스트 DB (tests/db/docker-compose.yml) 접속 도우미

   Supabase 의 데이터 API 는 PostgREST 다.
   supabase-js 가 보내는 /rest/v1/... 요청을 로컬 PostgREST 로 돌려서
   배포 환경과 같은 클라이언트 코드, 같은 SQL 로 검증한다.
======================================== */

export const LOCAL_REST_URL =
  process.env.TEST_POSTGREST_URL ?? "http://127.0.0.1:55431";

/* docker-compose.yml 의 PGRST_JWT_SECRET 과 같은 테스트 전용 값 */
const JWT_SECRET = "ntr-local-test-secret-do-not-use-in-production";

type DbRole = "service_role" | "anon" | "authenticated";

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

/* Supabase 의 예전 형식 키와 같은 모양의 JWT 를 만든다. */
export function signLocalKey(role: DbRole): string {
  const body = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({
    role,
    iss: "ntr-local-test",
    exp: Math.floor(Date.now() / 1000) + 60 * 60,
  })}`;

  const signature = createHmac("sha256", JWT_SECRET)
    .update(body)
    .digest("base64url");

  return `${body}.${signature}`;
}

export function createLocalSupabase(
  role: DbRole = "service_role"
): ServerSupabase {
  return createServerSupabase("http://supabase.local", signLocalKey(role), {
    fetch: (input, init) => {
      const url = new URL(
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url
      );

      const path = url.pathname.replace(/^\/rest\/v1/, "");

      return fetch(`${LOCAL_REST_URL}${path}${url.search}`, init);
    },
  });
}

/* 로컬 PostgREST 가 떠 있고 마이그레이션이 적용되어 있는지 확인한다. */
export async function isLocalDbReady(): Promise<boolean> {
  try {
    const response = await fetch(`${LOCAL_REST_URL}/`, {
      headers: { Authorization: `Bearer ${signLocalKey("service_role")}` },
      signal: AbortSignal.timeout(1_500),
    });

    if (!response.ok) return false;

    const spec = (await response.json()) as { paths?: Record<string, unknown> };

    return Boolean(spec.paths?.["/rpc/ntr_save_session"]);
  } catch {
    return false;
  }
}
