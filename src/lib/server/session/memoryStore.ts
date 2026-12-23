import "server-only";

import type { GameSession, SessionStore } from "./types";

/* ========================================
   최애뺏기! - 메모리 세션 저장소

   로컬 개발과 테스트용이다.
   서버 프로세스가 하나일 때만 동작하므로
   Vercel 같은 서버리스 배포에서는 DB 저장소를 써야 한다.
======================================== */

/* 메모리 보호용 상한. 넘으면 만료가 가장 가까운 세션부터 지운다. */
const MAX_SESSIONS = 5_000;

export class MemorySessionStore implements SessionStore {
  private readonly sessions = new Map<string, GameSession>();

  constructor(private readonly now: () => number = Date.now) {}

  async create(session: GameSession): Promise<void> {
    this.sweep();

    if (this.sessions.has(session.id)) {
      throw new Error("SESSION_ALREADY_EXISTS");
    }

    this.sessions.set(session.id, structuredClone(session));
  }

  async get(id: string): Promise<GameSession | null> {
    const session = this.sessions.get(id);

    /* 저장된 객체를 호출자가 직접 고치지 못하게 복사본을 준다. */
    return session ? structuredClone(session) : null;
  }

  async update(session: GameSession): Promise<boolean> {
    const stored = this.sessions.get(session.id);

    if (!stored || stored.version !== session.version) {
      return false;
    }

    this.sessions.set(session.id, {
      ...structuredClone(session),
      version: session.version + 1,
    });

    return true;
  }

  async delete(id: string): Promise<void> {
    this.sessions.delete(id);
  }

  get size(): number {
    return this.sessions.size;
  }

  /* 만료된 세션 정리 */
  private sweep() {
    if (this.sessions.size < MAX_SESSIONS) return;

    const now = this.now();

    for (const [id, session] of this.sessions) {
      if (session.expiresAt <= now) this.sessions.delete(id);
    }

    if (this.sessions.size < MAX_SESSIONS) return;

    const oldest = [...this.sessions.values()]
      .sort((a, b) => a.expiresAt - b.expiresAt)
      .slice(0, Math.ceil(MAX_SESSIONS / 10));

    for (const session of oldest) this.sessions.delete(session.id);
  }
}
