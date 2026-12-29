import type { Metadata } from "next";

import CollectionPage from "@/components/collection/CollectionPage";
import EndingCollection from "@/components/collection/EndingCollection";
import { ogImage } from "@/lib/ogImage";
import { endingCollectionOf } from "@/lib/server/collections";

/* ========================================
   최애뺏기! - 엔딩 도감
   src/app/collection/endings/page.tsx
======================================== */

const TITLE = "엔딩 도감";

const DESCRIPTION =
  "최애뺏기!의 상대마다 성공, 실패, 특수, 히든 엔딩이 하나씩 있고, 기록을 모으면 주인공 엔딩도 열립니다. 지금까지 본 엔딩과 아직 열지 못한 엔딩을 모아 봅니다.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/collection/endings" },
  openGraph: ogImage({
    path: "/collection/endings",
    file: "endings",
    title: TITLE,
  }),
};

/* 아무것도 보지 못한 도감. 내 기록은 화면이 열린 뒤에 받는다. */
const initial = endingCollectionOf([]);

export default function EndingCollectionPage() {
  return (
    <CollectionPage
      title={TITLE}
      path="/collection/endings"
      color="#FF8AC4"
      intro={
        <p>
          상대마다 성공, 실패, 특수, 히든 엔딩이 하나씩 있고, 기록을 모으면
          주인공 엔딩도 열립니다. 모두 {initial.total}개이고, 진 판에서도 하나를
          얻습니다.
        </p>
      }
    >
      <EndingCollection initial={initial} />
    </CollectionPage>
  );
}
