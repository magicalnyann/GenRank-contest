import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { afterAll, beforeAll, vi } from "vitest";

import { openAIProvider } from "@/lib/ai/client";
import { createGenRankClient } from "@/lib/genrank/client";
import { createGenRankService } from "@/lib/genrank/service";
import { parseStageSnapshot } from "@/lib/genrank/snapshot";
import { getGenRankConfig } from "@/lib/server/config";
import { createGameService } from "@/lib/server/gameService";
import { MemoryGameRepository } from "@/lib/server/repository/memory";

import type { GenRankStageSnapshot } from "@/lib/genrank/types";
import type { StageId } from "@/types/game";

/* ========================================
   실제 모델 점검(tests/live)이 함께 쓰는 것

   게임은 메모리에만 저장한다. 실제 DB 는 쓰지 않는다.
======================================== */

export const LIVE = process.env.LIVE_AI === "1";

const ONLY = process.env.LIVE_ONLY ?? "";

export const runs = (group: string) => LIVE && (!ONLY || ONLY === group);

/* ========================================
   GenRank 데이터

   받아 온 데이터는 node_modules/.cache 에 두고 같은 주에는 다시 쓴다.
   점검을 여러 번 돌려도 GenRank 의 하루 한도를 쓰지 않게 하기 위해서다.
======================================== */

const CACHE_FILE = join(process.cwd(), "node_modules", ".cache", "ntr-genrank.json");

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

type SnapshotCache = Partial<Record<StageId, GenRankStageSnapshot>>;

function readCache(): SnapshotCache {
  try {
    const raw = JSON.parse(readFileSync(CACHE_FILE, "utf8")) as Record<string, unknown>;

    return Object.fromEntries(
      Object.entries(raw).flatMap(([stageId, value]) => {
        const snapshot = parseStageSnapshot(value);
        const age = snapshot
          ? Date.now() - Date.parse(`${snapshot.weekStart}T00:00:00+09:00`)
          : Infinity;

        return snapshot && age < WEEK_MS ? [[stageId, snapshot]] : [];
      })
    );
  } catch {
    return {};
  }
}

const genRankConfig =
  LIVE && process.env.LIVE_GENRANK !== "off" ? getGenRankConfig() : null;

export const genRankClient = genRankConfig
  ? createGenRankClient(genRankConfig)
  : null;

export const genRank = createGenRankService({
  repo: new MemoryGameRepository(),
  getClient: () => genRankClient,
  now: Date.now,
});

const cache = LIVE ? readCache() : {};

async function snapshotOf(stageId: StageId): Promise<GenRankStageSnapshot | null> {
  if (!genRankConfig) return null;

  const cached = cache[stageId];

  if (cached) return cached;

  const snapshot = await genRank.getStageSnapshot(stageId);

  if (snapshot) {
    cache[stageId] = snapshot;
    mkdirSync(dirname(CACHE_FILE), { recursive: true });
    writeFileSync(CACHE_FILE, JSON.stringify(cache));
  }

  return snapshot;
}

/* ========================================
   게임
======================================== */

export function newService(quizEnabled: boolean) {
  const repo = new MemoryGameRepository();

  const service = createGameService({
    repo,
    getAI: () => openAIProvider,
    now: Date.now,
    newId: randomUUID,
    random: Math.random,
    quizEnabled: () => quizEnabled,
    limits: () => ({
      dailyAIRequests: 0,
      dailyGamesPerUser: 0,
      dailyChatsPerIp: 0,
      dailyGamesPerIp: 0,
    }),

    /* 운영과 같이 게임을 시작할 때의 GenRank 데이터를 그 판에 고정한다. */
    genRank: snapshotOf,
  });

  return { service, repo };
}

export type LiveService = ReturnType<typeof newService>["service"];

export async function startGame(service: LiveService, stageId: number) {
  const started = await service.start({
    stageId,
    requestId: randomUUID(),
    userId: null,
  });

  return started.response;
}

/* 한 번에 size 개까지만 동시에 처리한다. 결과는 넣은 순서대로 돌려준다. */
export async function inPool<T, R>(
  items: T[],
  worker: (item: T) => Promise<R>,
  size = 4
): Promise<R[]> {
  const results = new Array<R>(items.length);

  let next = 0;

  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const index = next;

        next += 1;
        results[index] = await worker(items[index]!);
      }
    })
  );

  return results;
}

/* ========================================
   사용량

   client.ts 가 남기는 사용량 로그를 모아 마지막에 출력한다.
======================================== */

interface Usage {
  ms: number;
  input: number;
  cached: number;
  output: number;
}

export function reportUsage() {
  const usages: Usage[] = [];

  beforeAll(() => {
    vi.spyOn(console, "info").mockImplementation((line: unknown) => {
      const match =
        typeof line === "string"
          ? line.match(
              /^\[ai\] .* ms=(\d+) in=(\d+) cached=(\d+) out=(\d+)/
            )
          : null;

      if (!match) return;

      usages.push({
        ms: Number(match[1]),
        input: Number(match[2]),
        cached: Number(match[3]),
        output: Number(match[4]),
      });
    });
  });

  afterAll(() => {
    if (usages.length === 0) return;

    const sum = (pick: (usage: Usage) => number) =>
      usages.reduce((total, usage) => total + pick(usage), 0);

    const sorted = usages.map((usage) => usage.ms).sort((a, b) => a - b);
    const at = (ratio: number) =>
      sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * ratio))];

    console.log(
      [
        "",
        `모델 ${process.env.OPENAI_MODEL ?? "(기본값)"} / 추론 강도 ${process.env.OPENAI_REASONING_EFFORT || "(기본값)"}`,
        `호출 ${usages.length}회`,
        `응답 시간 중앙값 ${at(0.5)}ms, 90% ${at(0.9)}ms, 최대 ${sorted.at(-1)}ms`,
        `입력 ${sum((u) => u.input)} 토큰 (캐시 ${sum((u) => u.cached)}), 출력 ${sum((u) => u.output)} 토큰`,
        `호출당 평균 입력 ${Math.round(sum((u) => u.input) / usages.length)}, 출력 ${Math.round(sum((u) => u.output) / usages.length)}`,
      ].join("\n")
    );
  });
}
