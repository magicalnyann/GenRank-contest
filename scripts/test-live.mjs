#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { join } from "node:path";

import { loadEnv, ROOT } from "./lib/env.mjs";

/* ========================================
   실제 모델과 실제 GenRank 데이터로 NPC 판정을 점검한다. (OpenAI 사용료가 든다)

     node scripts/test-live.mjs                전체
     node scripts/test-live.mjs genrank        GenRank 연동만 (OpenAI 는 쓰지 않는다)
     node scripts/test-live.mjs judge          한 턴 판정만
     node scripts/test-live.mjs games          한 판 진행만
     node scripts/test-live.mjs stages         전 스테이지 첫 대사와 특수 엔딩
     node scripts/test-live.mjs quiz           퀴즈 대결
     node scripts/test-live.mjs verdict        결과 화면의 판정
     node scripts/test-live.mjs hidden         히든 엔딩의 마지막 장면
     node scripts/test-live.mjs balance        난이도 (AI 가 플레이어를 맡는다)

   .env.local / .env 의 OPENAI_API_KEY 와 모델 설정, GENRANK_API_KEY 를 쓴다.
   GENRANK_API_KEY 가 없으면 GenRank 데이터 없이 판정만 점검한다.
   LIVE_GENRANK=off 를 주면 키가 있어도 GenRank 를 부르지 않는다.
======================================== */

loadEnv();

const GROUPS = [
  "genrank",
  "judge",
  "games",
  "stages",
  "quiz",
  "verdict",
  "hidden",
  "balance",
];

const only = process.argv[2] ?? "";

if (only && !GROUPS.includes(only)) {
  console.error(`알 수 없는 점검 이름: ${only} (${GROUPS.join(" | ")})`);
  process.exit(1);
}

const hasGenRank =
  Boolean(process.env.GENRANK_API_KEY?.trim()) &&
  process.env.LIVE_GENRANK !== "off";

if (only !== "genrank" && !process.env.OPENAI_API_KEY?.trim()) {
  console.error("OPENAI_API_KEY 가 설정되지 않았습니다.");
  process.exit(1);
}

if (only === "genrank" && !hasGenRank) {
  console.error("GENRANK_API_KEY 가 설정되지 않았습니다.");
  process.exit(1);
}

if (!hasGenRank) {
  console.warn("GENRANK_API_KEY 가 없어 GenRank 데이터 없이 점검합니다.");
}

const result = spawnSync(
  process.execPath,
  [
    join(ROOT, "node_modules", "vitest", "vitest.mjs"),
    "run",
    "tests/live",
    "--silent=false",
  ],
  {
    cwd: ROOT,
    stdio: "inherit",
    env: {
      ...process.env,
      AI_PROVIDER: "openai",
      LIVE_AI: "1",
      LIVE_ONLY: only,
    },
  }
);

process.exit(result.status ?? 1);
