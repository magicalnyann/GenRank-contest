import "server-only";

import { createServerSupabase } from "@/lib/supabase/server";

import { getSupabaseConfig, isMemoryStoreAllowed } from "../config";
import { GameError } from "../errors";
import { PAGE_DATA_TAG } from "../pageData";
import { MemoryGameRepository } from "./memory";
import { SupabaseGameRepository } from "./supabase";

import type { GameRepository } from "./types";

export type * from "./types";

/* ========================================
   최애뺏기! - 저장소 선택

   SUPABASE_URL 과 secret 키가 있으면 Supabase 를 쓴다.
   없으면 개발 환경에서만 메모리 저장소로 대신한다.

   라우트마다 모듈이 따로 로드되어도 같은 저장소를 쓰도록
   globalThis 에 보관한다.
======================================== */

const REPOSITORY_KEY = Symbol.for("ntr.gameRepository");

type GlobalWithRepository = typeof globalThis & {
  [REPOSITORY_KEY]?: GameRepository;
};

function configError(reason: string): GameError {
  return new GameError("INTERNAL_ERROR", {
    message: "서버 저장소 설정에 문제가 있어 게임을 진행할 수 없습니다.",
    retryable: false,
    cause: new Error(reason),
  });
}

/* 이 응답으로 만든 화면을 나중에 한꺼번에 낡은 것으로 표시할 수 있게 한다. */
const taggedFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, next: { tags: [PAGE_DATA_TAG] } });

function createRepository(): GameRepository {
  const config = getSupabaseConfig();

  if (config.status === "ready") {
    return new SupabaseGameRepository(
      createServerSupabase(config.url, config.secretKey, { fetch: taggedFetch })
    );
  }

  const reason =
    config.status === "publicKeyOnly"
      ? "Supabase 키가 공개용(anon/publishable)입니다. " +
        "서버에는 secret(service_role) 키를 SUPABASE_SECRET_KEY 로 넣어야 합니다."
      : "SUPABASE_URL 과 SUPABASE_SECRET_KEY 가 설정되지 않았습니다.";

  if (process.env.NODE_ENV === "production" && !isMemoryStoreAllowed()) {
    throw configError(
      `${reason} 서버 프로세스가 하나뿐인 환경이라면 ALLOW_MEMORY_STORE=true 로 메모리 저장소를 쓸 수 있습니다.`
    );
  }

  console.warn(
    `[repository] ${reason} 메모리 저장소로 대신합니다. 서버를 다시 시작하면 기록이 사라집니다.`
  );

  return new MemoryGameRepository();
}

export function getGameRepository(): GameRepository {
  const scope = globalThis as GlobalWithRepository;

  scope[REPOSITORY_KEY] ??= createRepository();

  return scope[REPOSITORY_KEY];
}
