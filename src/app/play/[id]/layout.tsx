import type { Metadata } from "next";

import { getStageById } from "@/data/stages";

/* ========================================
   최애뺏기! - 게임 화면의 제목

   게임 화면은 클라이언트 화면이라 여기서 제목을 정한다.
======================================== */

export async function generateMetadata({
  params,
}: LayoutProps<"/play/[id]">): Promise<Metadata> {
  const stage = getStageById(Number((await params).id));

  return {
    title: stage && !stage.isHidden ? stage.title : "히든 스테이지",
    robots: { index: false },
  };
}

export default function PlayLayout({ children }: LayoutProps<"/play/[id]">) {
  return children;
}
