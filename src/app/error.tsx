"use client";

import { useEffect } from "react";

import { buttonStyle } from "@/components/common/buttonStyle";
import NoticeScreen from "@/components/common/NoticeScreen";

/* ========================================
   최애뺏기! - 화면을 그리다 오류가 났을 때
======================================== */

export default function ErrorScreen({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <NoticeScreen
      stageId={3}
      title="화면을 불러오지 못했습니다"
      message="잠시 뒤에 다시 시도해 주세요. 하던 판은 60분 동안 남아 있습니다."
    >
      <button
        type="button"
        onClick={retry}
        className={buttonStyle("yellow")}
      >
        다시 시도
      </button>
    </NoticeScreen>
  );
}
