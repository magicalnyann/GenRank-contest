import type { Metadata } from "next";

import ResultScreen from "@/components/result/ResultScreen";

/* ========================================
   최애뺏기! - 결과 화면
   src/app/result/[sessionId]/page.tsx
======================================== */

export const metadata: Metadata = {
  title: "게임 결과",
  robots: { index: false },
};

export default async function ResultPage({
  params,
}: PageProps<"/result/[sessionId]">) {
  const { sessionId } = await params;

  return <ResultScreen sessionId={sessionId} />;
}
