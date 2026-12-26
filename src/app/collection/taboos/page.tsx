import type { Metadata } from "next";

import TabooCollection from "@/components/collection/TabooCollection";

/* ========================================
   최애뺏기! - 역린 도감
   src/app/collection/taboos/page.tsx
======================================== */

export const metadata: Metadata = {
  title: "역린 도감",
  description:
    "지금까지 건드린 역린을 모아 봅니다. 어떤 말이 상대를 화나게 했는지 확인하세요.",
  alternates: { canonical: "/collection/taboos" },
};

export default function TabooCollectionPage() {
  return <TabooCollection />;
}
