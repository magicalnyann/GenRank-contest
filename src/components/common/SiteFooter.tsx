import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { normalStages } from "@/data/stages";
import {
  BRAND_PAGES,
  CATEGORY_PAGES,
  QUESTION_PAGES,
} from "@/lib/genrank/pages";
import { GENRANK_SITE_URL } from "@/lib/genrank/view";
import { REPOSITORY_URL } from "@/lib/site";

import type { ReactNode } from "react";

/* ========================================
   최애뺏기! - 화면 맨 아래

   브랜드, 질문, 카테고리 페이지로 가는 길과 출처
======================================== */

const LINK = "underline decoration-white/45 underline-offset-4";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-sm font-black text-game-yellow">{title}</h2>

      {/* 목록의 링크는 글자만 있어도 높이 40px 로 눌린다. */}
      <ul className="mt-1 flex flex-wrap gap-x-4 text-[15px] font-bold leading-snug text-white [&_a]:inline-flex [&_a]:min-h-10 [&_a]:items-center">
        {children}
      </ul>
    </section>
  );
}

function Item({ href, children }: { href: string; children: ReactNode }) {
  return (
    <li>
      <Link href={href} prefetch={false} className={LINK}>
        {children}
      </Link>
    </li>
  );
}

function Outside({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={LINK}
    >
      {children}
      <ExternalLink
        aria-hidden="true"
        size={13}
        strokeWidth={3}
        className="ml-0.5 inline align-[-1px]"
      />
    </a>
  );
}

export default function SiteFooter() {
  return (
    <footer className="border-t-4 border-game-black bg-game-navy px-4 pb-[max(28px,env(safe-area-inset-bottom))] pt-7 [--focus:var(--game-mint)]">
      <div className="mx-auto max-w-5xl space-y-5">
        <Group title="브랜드로 보기">
          {BRAND_PAGES.map((page) => {
            const stage = normalStages.find((item) => item.id === page.stageId)!;

            return (
              <Item key={page.slug} href={`/brands/${page.slug}`}>
                {page.side === "current"
                  ? stage.currentBrand
                  : stage.targetBrand}
              </Item>
            );
          })}
        </Group>

        <Group title="AI들이 받은 질문으로 보기">
          {QUESTION_PAGES.map((page) => (
            <Item key={page.slug} href={`/questions/${page.slug}`}>
              {page.text}
            </Item>
          ))}
        </Group>

        <Group title="카테고리로 보기">
          {CATEGORY_PAGES.map((page) => (
            <Item key={page.key} href={`/categories/${page.key}`}>
              {page.name}
            </Item>
          ))}
        </Group>

        <Group title="게임">
          <Item href="/stages">스테이지 선택</Item>
          <Item href="/ranking">랭킹</Item>
          <Item href="/collection/endings">엔딩 도감</Item>
          <Item href="/collection/taboos">역린 도감</Item>
          <li>
            <Outside href={REPOSITORY_URL}>소스 코드(GitHub)</Outside>
          </li>
        </Group>

        <div className="space-y-2 border-t-2 border-white/20 pt-4 text-[13px] font-bold leading-relaxed text-white/80">
          <p>
            순위와 AI 답변 출처{" "}
            <Outside href={GENRANK_SITE_URL}>GenRank.com</Outside>. 설득력
            점수와 AI 지원군 점수는 이 게임의 규칙이며 GenRank.com의 평가가
            아닙니다. 등장인물과 대화는 지어낸 것이고, 이 게임은 특정 브랜드를
            추천하지 않으며 등장하는 회사와 관계가 없습니다.
          </p>

          {/* Amitaro(あみたろの声素材工房)의 목소리는 이름과 주소를 잘 보이는 곳에
              적어야 쓸 수 있다. https://amitaro.net/voice/voice_rule/
              일본어 글꼴이 없는 기기에서도 읽히도록 규약에 있는 영어 표기를 쓴다. */}
          <p>
            캐릭터 목소리 소재{" "}
            <Outside href="https://amitaro.net/">
              Amitaro&apos;s Voice Material Studio (https://amitaro.net/)
            </Outside>
            ,{" "}
            <Outside href="https://youfulca.com/">
              YouFulca (https://youfulca.com/)
            </Outside>
            . 효과음{" "}
            <Outside href="https://pixabay.com/sound-effects/">Pixabay</Outside>
            , <Outside href="https://mixkit.co/free-sound-effects/">Mixkit</Outside>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
