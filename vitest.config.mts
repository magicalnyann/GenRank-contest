import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const fromRoot = (path: string) =>
  fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": fromRoot("./src"),

      /* Next.js 가 빌드할 때 처리하는 표식 모듈. 테스트에서는 빈 모듈로 바꾼다. */
      "server-only": fromRoot("./tests/stubs/server-only.ts"),
    },
  },

  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
