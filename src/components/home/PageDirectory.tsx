import Link from "next/link";
import { ChevronDown } from "lucide-react";

import { normalStages } from "@/data/stages";
import {
  BRAND_PAGES,
  CATEGORY_PAGES,
  QUESTION_PAGES,
} from "@/lib/genrank/pages";

import type { ReactNode } from "react";

/* ========================================
   최애뺏기! - 게임 없이 순위와 답만 보러 온 사람에게 여는 길

   이번 주 AI 답 바로 아래에서 브랜드, 질문, 카테고리 페이지를 고른다.
   같은 목록이 화면 맨 아래에도 있다. (SiteFooter.tsx)
======================================== */

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-t-[3px] border-game-black py-2">
      <h3 className="text-sm font-black">{title}</h3>

      {/* 목록의 링크는 글자만 있어도 높이 40px 로 눌린다. */}
      <ul className="flex flex-wrap gap-x-4 text-[15px] font-bold leading-snug [&_a]:inline-flex [&_a]:min-h-10 [&_a]:items-center [&_a]:underline [&_a]:underline-offset-4">
        {children}
      </ul>
    </div>
  );
}

export default function PageDirectory() {
  return (
    <details className="group mt-5 border-y-[3px] border-game-black">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-base font-black [&::-webkit-details-marker]:hidden">
        게임 없이 순위와 답만 보기
        <ChevronDown
          aria-hidden="true"
          size={22}
          strokeWidth={3.5}
          className="shrink-0 transition-transform group-open:rotate-180"
        />
      </summary>

      <Group title={`브랜드 ${BRAND_PAGES.length}개`}>
        {BRAND_PAGES.map((page) => {
          const stage = normalStages.find((item) => item.id === page.stageId)!;

          return (
            <li key={page.slug}>
              <Link href={`/brands/${page.slug}`} prefetch={false}>
                {page.side === "current"
                  ? stage.currentBrand
                  : stage.targetBrand}
              </Link>
            </li>
          );
        })}
      </Group>

      <Group title={`AI들이 받은 질문 ${QUESTION_PAGES.length}개`}>
        {QUESTION_PAGES.map((page) => (
          <li key={page.slug}>
            <Link href={`/questions/${page.slug}`} prefetch={false}>
              {page.text}
            </Link>
          </li>
        ))}
      </Group>

      <Group title={`카테고리 ${CATEGORY_PAGES.length}개`}>
        {CATEGORY_PAGES.map((page) => (
          <li key={page.key}>
            <Link href={`/categories/${page.key}`} prefetch={false}>
              {page.name}
            </Link>
          </li>
        ))}
      </Group>
    </details>
  );
}
