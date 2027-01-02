import "server-only";

import { getSupabaseConfig } from "./config";

/* ========================================
   최애뺏기! - 미리 만드는 화면의 DB 읽기

   화면은 몇 분마다 새로 만든다. 그 순간에 DB 를 읽지 못했다고
   내용 없는 화면을 만들면, 멀쩡하던 화면이 다음 차례까지 비어 버린다.

   그래서 DB 를 쓰는 공개 서버는 오류를 그대로 낸다. 그러면 Next.js 가
   마지막으로 잘 만든 화면을 계속 내보내고, 다음 방문 때 다시 만들어 본다.
   DB 설정 없이 빌드하거나 개발할 때는 null 을 돌려주고 화면을 연다.
======================================== */

/* DB 응답에 붙이는 표시. 이 응답으로 만든 화면에도 함께 붙는다. (refreshPages.ts) */
export const PAGE_DATA_TAG = "db";

export async function readForPage<T>(
  label: string,
  read: () => Promise<T>
): Promise<T | null> {
  const hasLastPage =
    process.env.NODE_ENV === "production" &&
    getSupabaseConfig().status === "ready";

  if (hasLastPage) return read();

  try {
    return await read();
  } catch (error) {
    console.warn(
      `[${label}] 데이터 없이 화면을 만듭니다. ${error instanceof Error ? error.message : String(error)}`
    );

    return null;
  }
}
