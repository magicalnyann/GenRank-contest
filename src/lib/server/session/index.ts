import "server-only";

import { MemorySessionStore } from "./memoryStore";

import type { SessionStore } from "./types";

export type { GameSession, SessionNpcLine, SessionStore } from "./types";

/* ========================================
   최애뺏기! - 세션 저장소 선택

   라우트마다 모듈이 따로 로드되어도 같은 저장소를 쓰도록
   globalThis 에 보관한다.
======================================== */

const STORE_KEY = Symbol.for("ntr.sessionStore");

type GlobalWithStore = typeof globalThis & {
  [STORE_KEY]?: SessionStore;
};

export function getSessionStore(): SessionStore {
  const scope = globalThis as GlobalWithStore;

  if (!scope[STORE_KEY]) {
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[session] 메모리 세션 저장소를 사용 중입니다. " +
          "서버리스 환경에서는 요청마다 세션을 찾지 못할 수 있습니다."
      );
    }

    scope[STORE_KEY] = new MemorySessionStore();
  }

  return scope[STORE_KEY];
}
