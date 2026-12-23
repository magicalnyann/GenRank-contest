import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/* 저장소 루트 */
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/* .env.local, .env 를 읽어 process.env 에 넣는다.
   이미 있는 값은 덮어쓰지 않으므로 셸 → .env.local → .env 순으로 우선한다.
   (Next.js 가 읽는 순서와 같다) */
export function loadEnv() {
  for (const name of [".env.local", ".env"]) {
    const file = join(ROOT, name);

    if (existsSync(file)) process.loadEnvFile(file);
  }
}
