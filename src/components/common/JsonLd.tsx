/* ========================================
   최애뺏기! - 검색 엔진용 구조화 데이터 (schema.org)
======================================== */

export default function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      /* 데이터 안의 < 가 태그로 읽히지 않게 바꾼다. */
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
