import "server-only";

import { revalidateTag } from "next/cache";
import { after } from "next/server";

import sitemap from "@/app/sitemap";
import { hiddenStages } from "@/data/stages";
import { SITE_URL } from "@/lib/site";

import { PAGE_DATA_TAG } from "./pageData";

/* ========================================
   최애뺏기! - 새 데이터를 받은 뒤 화면 다시 만들기

   미리 만들어 둔 화면을 지우지 않고 낡은 것으로만 표시한다.
   지우면(revalidatePath) 다시 만들다 DB 가 끊겼을 때 내보낼 화면이 없다.

   표시한 화면은 누가 열 때 뒤에서 다시 만들어지고, 그 사람은 옛 화면을 본다.
   그래서 사이트맵에 적은 화면과, 거기에 적지 않는 히든 스테이지를
   여기서 먼저 한 번씩 열어 둔다.
======================================== */

const OPEN_TIMEOUT_MS = 10_000;

async function openPages(): Promise<void> {
  const urls = [
    ...(await sitemap()).map((page) => page.url),
    ...hiddenStages.map((stage) => `${SITE_URL}/play/${stage.id}`),
  ];

  await Promise.allSettled(
    urls.map(async (url) => {
      const response = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(OPEN_TIMEOUT_MS),
      });

      await response.body?.cancel();
    })
  );
}

/* 라우트 핸들러에서만 부른다. 표시는 응답을 보낼 때 반영되므로 그 뒤에 연다. */
export function refreshPages(): void {
  revalidateTag(PAGE_DATA_TAG, "max");

  after(() =>
    openPages().catch((error: unknown) => {
      console.warn("[pages] 화면을 미리 열지 못했습니다.", error);
    })
  );
}
