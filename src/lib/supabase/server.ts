import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { SupabaseClient } from "@supabase/supabase-js";

/* ========================================
   최애뺏기! - 서버 전용 Supabase 클라이언트

   secret(service_role) 키로 접속하므로 RLS 를 우회한다.
   이 파일은 서버에서만 불러야 하고, 키를 브라우저 번들에 넣어서는 안 된다.
======================================== */

export type ServerSupabase = SupabaseClient;

/* DB 요청 하나가 기다리는 최대 시간 */
const DB_TIMEOUT_MS = 10_000;

export function createServerSupabase(
  url: string,
  secretKey: string,
  options: { fetch?: typeof fetch } = {}
): ServerSupabase {
  return createClient(url, secretKey, {
    /* 로그인 세션을 쓰지 않는다. 요청마다 secret 키로 인증한다. */
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    db: { timeout: DB_TIMEOUT_MS },
    ...(options.fetch ? { global: { fetch: options.fetch } } : {}),
  });
}
