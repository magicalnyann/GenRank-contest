import { SITE_NAME, SITE_URL } from "./site";

/* ========================================
   최애뺏기! - 소개 화면의 구조화 데이터 (schema.org)
======================================== */

export function pageData({
  name,
  path,
  description,
  image,
  citation,
  trail = [],
}: {
  name: string;
  path: string;
  description: string;

  /* public/images/og 아래의 파일. 확장자는 뺀다. */
  image: string;

  /* 이 화면이 옮긴 GenRank.com 페이지 */
  citation: string | null;

  /* 첫 화면과 이 화면 사이의 화면 */
  trail?: Array<{ name: string; path: string }>;
}) {
  const crumbs = [
    { name: SITE_NAME, path: "/" },
    ...trail,
    { name, path },
  ];

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name,
        url: SITE_URL + path,
        description,
        inLanguage: "ko",
        primaryImageOfPage: `${SITE_URL}/images/og/${image}.jpg`,
        isPartOf: { "@type": "VideoGame", name: SITE_NAME, url: SITE_URL },
        ...(citation && {
          citation: {
            "@type": "CreativeWork",
            name: "GenRank.com",
            url: citation,
          },
        }),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          item: SITE_URL + item.path,
        })),
      },
    ],
  };
}
