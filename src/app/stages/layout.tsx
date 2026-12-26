import type { Metadata } from "next";

import { SITE_NAME } from "@/lib/site";

/* ========================================
   최애뺏기! - 스테이지 화면들의 제목

   /stages 는 클라이언트 화면이라 여기서 제목을 정한다.
   /stages/[id] 는 스스로 정한 제목을 쓴다.
======================================== */

export const metadata: Metadata = {
  title: {
    default: "스테이지 선택",
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "라면, 치킨, 떡볶이, 가방, 게임기, 스마트폰. 취향이 확고한 상대를 골라 설득에 도전하세요.",
  alternates: { canonical: "/stages" },
};

export default function StagesLayout({ children }: LayoutProps<"/stages">) {
  return children;
}
