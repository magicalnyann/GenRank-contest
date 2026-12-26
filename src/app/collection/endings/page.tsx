import type { Metadata } from "next";

import EndingCollection from "@/components/collection/EndingCollection";

/* ========================================
   최애뺏기! - 엔딩 도감
   src/app/collection/endings/page.tsx
======================================== */

export const metadata: Metadata = {
  title: "엔딩 도감",
  description:
    "스테이지마다 성공, 실패, 특수 엔딩이 하나씩 있습니다. 지금까지 본 엔딩을 모아 봅니다.",
  alternates: { canonical: "/collection/endings" },
};

export default function EndingCollectionPage() {
  return <EndingCollection />;
}
