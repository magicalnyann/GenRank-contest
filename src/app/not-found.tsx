import type { Metadata } from "next";

import NoticeScreen from "@/components/common/NoticeScreen";

/* ========================================
   최애뺏기! - 없는 주소
======================================== */

export const metadata: Metadata = {
  title: "없는 페이지",
};

export default function NotFound() {
  return (
    <NoticeScreen
      image="/images/characters/stage05_sd.webp"
      title="여기엔 아무도 없습니다"
      message="주소가 바뀌었거나 없는 페이지입니다."
    />
  );
}
