#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { ROOT } from "./lib/env.mjs";

/* ========================================
   저장소 통합 테스트용 로컬 DB

     node scripts/db-test.mjs up     Postgres + PostgREST 시작, 마이그레이션 적용
     node scripts/db-test.mjs test   로컬 DB 로 저장소 테스트 실행
     node scripts/db-test.mjs down   컨테이너와 데이터 삭제

   Docker 가 필요하다. 설정은 tests/db/docker-compose.yml 에 있다.
======================================== */

const COMPOSE_FILE = join(ROOT, "tests", "db", "docker-compose.yml");
const MIGRATIONS_DIR = join(ROOT, "supabase", "migrations");
const REST_URL = process.env.TEST_POSTGREST_URL ?? "http://127.0.0.1:55431";

/* docker-compose.yml 의 PGRST_JWT_SECRET 과 같은 테스트 전용 값 */
const JWT_SECRET = "ntr-local-test-secret-do-not-use-in-production";

function fail(message) {
  console.error(message);
  process.exit(1);
}

function compose(args, input) {
  const result = spawnSync("docker", ["compose", "-f", COMPOSE_FILE, ...args], {
    stdio: [input === undefined ? "inherit" : "pipe", "inherit", "inherit"],
    input,
  });

  if (result.error) {
    fail(`docker 를 실행할 수 없습니다: ${result.error.message}`);
  }

  if (result.status !== 0) process.exit(result.status ?? 1);
}

function serviceKey() {
  const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");

  const body = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({
    role: "service_role",
    exp: Math.floor(Date.now() / 1000) + 300,
  })}`;

  const signature = createHmac("sha256", JWT_SECRET)
    .update(body)
    .digest("base64url");

  return `${body}.${signature}`;
}

/* PostgREST 가 새 함수를 인식할 때까지 기다린다. */
async function waitForApi() {
  const deadline = Date.now() + 30_000;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${REST_URL}/`, {
        headers: { Authorization: `Bearer ${serviceKey()}` },
        signal: AbortSignal.timeout(2_000),
      });

      if (response.ok) {
        const spec = await response.json();

        /* 가장 나중 마이그레이션의 함수까지 보여야 한다. */
        if (
          spec.paths?.["/rpc/ntr_save_session"] &&
          spec.paths?.["/rpc/ntr_genrank_latest"]
        ) {
          return;
        }
      }
    } catch {
      /* 아직 뜨는 중이다. */
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  fail(`PostgREST(${REST_URL})가 준비되지 않았습니다.`);
}

async function up() {
  compose(["up", "-d", "--wait"]);

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((name) => name.endsWith(".sql"))
    .sort();

  for (const name of files) {
    console.log(`마이그레이션 적용: ${name}`);

    compose(
      ["exec", "-T", "db", "psql", "-v", "ON_ERROR_STOP=1", "-q", "-U", "postgres", "-d", "postgres"],
      readFileSync(join(MIGRATIONS_DIR, name))
    );
  }

  await waitForApi();

  console.log(`로컬 테스트 DB 준비 완료: ${REST_URL}`);
}

function test() {
  const result = spawnSync(
    process.execPath,
    [
      join(ROOT, "node_modules", "vitest", "vitest.mjs"),
      "run",
      "tests/server/repository.test.ts",
    ],
    {
      cwd: ROOT,
      stdio: "inherit",
      env: { ...process.env, REQUIRE_TEST_DB: "1" },
    }
  );

  process.exit(result.status ?? 1);
}

switch (process.argv[2]) {
  case "up":
    await up();
    break;

  case "test":
    test();
    break;

  case "down":
    compose(["down", "-v"]);
    break;

  default:
    fail("사용법: node scripts/db-test.mjs up | test | down");
}
