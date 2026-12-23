#!/usr/bin/env node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { loadEnv, ROOT } from "./lib/env.mjs";

/* ========================================
   supabase/migrations 의 SQL 을 Supabase 프로젝트에 적용한다.

     node scripts/db-migrate.mjs            아직 적용하지 않은 파일을 순서대로 적용
     node scripts/db-migrate.mjs --status   적용 여부만 출력

   필요한 환경변수 (.env.local 또는 .env)
     SUPABASE_ACCESS_TOKEN   계정의 Access Token (sbp_...). Supabase 대시보드 > Account > Access Tokens
     SUPABASE_URL            https://<프로젝트 ref>.supabase.co
                             (또는 SUPABASE_PROJECT_REF 로 ref 를 직접 지정)

   Supabase Management API 의 SQL 실행 기능을 쓴다. DB 비밀번호는 필요 없다.
   적용 기록은 Supabase CLI 와 같은 표(supabase_migrations.schema_migrations)에
   남기므로 나중에 CLI(supabase db push)로 바꿔도 이어서 쓸 수 있다.
======================================== */

loadEnv();

const API_URL = (
  process.env.SUPABASE_MANAGEMENT_URL ?? "https://api.supabase.com"
).replace(/\/+$/, "");

const MIGRATIONS_DIR = join(ROOT, "supabase", "migrations");

function fail(message) {
  console.error(message);
  process.exit(1);
}

function projectRef() {
  const explicit = process.env.SUPABASE_PROJECT_REF?.trim();

  if (explicit) return explicit;

  const url = process.env.SUPABASE_URL?.trim();

  if (!url) return null;

  try {
    const host = new URL(url).hostname;

    return host.endsWith(".supabase.co") ? host.split(".")[0] : null;
  } catch {
    return null;
  }
}

const token = process.env.SUPABASE_ACCESS_TOKEN?.trim();
const ref = projectRef();

if (!token) fail("SUPABASE_ACCESS_TOKEN 이 설정되지 않았습니다.");

if (!ref) {
  fail(
    "프로젝트 ref 를 알 수 없습니다. SUPABASE_URL 또는 SUPABASE_PROJECT_REF 를 설정하세요."
  );
}

async function runSql(query) {
  let response;

  try {
    response = await fetch(`${API_URL}/v1/projects/${ref}/database/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    fail(`Supabase API 에 연결하지 못했습니다: ${error.message}`);
  }

  const text = await response.text();

  if (!response.ok) {
    fail(`SQL 실행 실패 (HTTP ${response.status}): ${text.slice(0, 2_000)}`);
  }

  try {
    return JSON.parse(text);
  } catch {
    return [];
  }
}

/* SQL 문자열 리터럴 */
const quote = (value) => `'${String(value).replace(/'/g, "''")}'`;

function readMigrations() {
  return readdirSync(MIGRATIONS_DIR)
    .filter((name) => /^\d+_.+\.sql$/.test(name))
    .sort()
    .map((file) => {
      const [, version, name] = /^(\d+)_(.+)\.sql$/.exec(file);

      return { file, version, name };
    });
}

await runSql(`
  create schema if not exists supabase_migrations;

  create table if not exists supabase_migrations.schema_migrations (
    version text primary key,
    statements text[],
    name text
  );
`);

const rows = await runSql(
  "select version from supabase_migrations.schema_migrations order by version"
);

const applied = new Set(
  (Array.isArray(rows) ? rows : []).map((row) => String(row.version))
);

const migrations = readMigrations();
const pending = migrations.filter((item) => !applied.has(item.version));

console.log(`프로젝트 ${ref}`);

for (const item of migrations) {
  console.log(`  ${applied.has(item.version) ? "적용됨" : "대기  "}  ${item.file}`);
}

if (process.argv.includes("--status")) process.exit(0);

if (pending.length === 0) {
  console.log("적용할 마이그레이션이 없습니다.");
  process.exit(0);
}

for (const item of pending) {
  const sql = readFileSync(join(MIGRATIONS_DIR, item.file), "utf8");

  console.log(`적용 중: ${item.file}`);

  /* 파일 내용과 적용 기록을 한 번의 요청으로 보낸다.
     Postgres 는 한 번에 받은 여러 문장을 하나의 트랜잭션으로 실행하므로
     중간에 실패하면 전부 되돌아가고 적용 기록도 남지 않는다.
     (파일 안에 begin/commit 을 직접 쓰면 이 보장이 깨진다) */
  await runSql(`
    ${sql}

    insert into supabase_migrations.schema_migrations (version, name)
    values (${quote(item.version)}, ${quote(item.name)});
  `);
}

console.log(`${pending.length}개를 적용했습니다.`);
