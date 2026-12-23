import type { AIGameStatus } from "@/types/ai";

/* 엔딩이 나와 더 진행할 수 없는 상태인지 */
export function isFinished(status: AIGameStatus): boolean {
  return (
    status === "success" || status === "failure" || status === "specialEnding"
  );
}
