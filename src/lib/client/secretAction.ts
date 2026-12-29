import type { SecretActionRequest } from "@/lib/server/requestSchemas";

/* ========================================
   최애뺏기! - 숨은 엔딩의 조건이 되는 행동 남기기

   남기지 못해도 게임은 그대로 이어지므로 화면에 알리지 않는다.
======================================== */

export function recordSecretAction(action: SecretActionRequest) {
  fetch("/api/collection/taboos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(action),

    /* 바로 다른 화면으로 넘어가도 끝까지 보낸다. */
    keepalive: true,
  }).catch(() => {});
}
