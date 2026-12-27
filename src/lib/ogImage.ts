import type { Metadata } from "next";

import { SITE_NAME } from "./site";

/* ========================================
   최애뺏기! - 화면마다 다른 링크 미리보기

   한 화면이 openGraph 를 정하면 공통 값이 통째로 바뀌므로
   이름과 언어까지 여기서 함께 채운다.
   그림은 scripts/build-images.mjs 가 만든다.
======================================== */

export function ogImage({
  path,
  file,
  title,
  alt = title,
}: {
  path: string;

  /* public/images/og 아래의 파일. 확장자는 뺀다. */
  file: string;

  title: string;
  alt?: string;
}): NonNullable<Metadata["openGraph"]> {
  return {
    type: "website",
    locale: "ko_KR",
    siteName: SITE_NAME,
    title,
    url: path,
    images: [
      { url: `/images/og/${file}.jpg`, width: 1200, height: 630, alt },
    ],
  };
}
