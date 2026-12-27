import Link from "next/link";
import { ChevronRight, ExternalLink } from "lucide-react";

import { CHARACTER_NAMES } from "@/lib/game/labels";
import { brandPath, categoryPath, questionPath } from "@/lib/genrank/pages";

import CharacterHead from "./CharacterHead";

import type { ReactNode } from "react";
import type { Stage } from "@/types/game";

/* ========================================
   최애뺏기! - 대결, 브랜드, 질문, 카테고리 화면이 함께 쓰는 부품
======================================== */

/* 화면 맨 위. 상대의 얼굴이 오른쪽 아래에서 내다본다. */
export function PageHero({
  stage,
  kicker,
  title,
  children,
}: {
  stage: Stage;
  kicker: ReactNode;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <header
      className="comic-rays border-b-4 border-game-black text-game-black"
      style={{ backgroundColor: stage.themeColor }}
    >
      <div className="mx-auto max-w-3xl px-4">
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1 self-center py-5">
            <p className="text-[15px] font-black leading-snug">{kicker}</p>

            <h1 className="mt-1.5 text-[27px] font-black leading-[1.22] lg:text-[42px]">
              {title}
            </h1>
          </div>

          <CharacterHead
            stageId={stage.id}
            side="right"
            alt={CHARACTER_NAMES[stage.id]}
            eager
            className="-mr-4 h-[126px] lg:mr-0 lg:h-[220px]"
          />
        </div>
      </div>

      <div className="border-t-4 border-game-black bg-game-navy text-white [--focus:var(--game-mint)]">
        <div className="mx-auto max-w-3xl px-4 pb-6 pt-4">{children}</div>
      </div>
    </header>
  );
}

export function Section({
  title,
  children,
}: {
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto max-w-3xl px-4 pt-9">
      <h2 className="text-2xl font-black leading-tight lg:text-3xl">{title}</h2>

      <div className="mt-3">{children}</div>
    </section>
  );
}

/* 데이터를 받지 못했을 때 */
export function NoData({ url }: { url: string }) {
  return (
    <p className="text-base font-bold leading-relaxed">
      이번 주 순위를 아직 받지 못했습니다.{" "}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-4"
      >
        GenRank.com에서 먼저 보기
        <ExternalLink
          aria-hidden="true"
          size={14}
          strokeWidth={3}
          className="ml-0.5 inline align-[-1px]"
        />
      </a>
    </p>
  );
}

/* 같은 대결을 다른 쪽에서 보는 화면 */
export function RelatedPages({
  stage,
  current,
}: {
  stage: Stage;

  /* 지금 화면의 주소. 목록에서 뺀다. */
  current: string;
}) {
  const links = [
    [`/stages/${stage.id}`, `${stage.currentBrand} vs ${stage.targetBrand} 대결`],
    [brandPath(stage.id, "current"), `${stage.currentBrand}의 순위와 이유`],
    [brandPath(stage.id, "target"), `${stage.targetBrand}의 순위와 이유`],
    [questionPath(stage.id), "AI들이 받은 질문과 답변"],
    [categoryPath(stage.id), "같은 카테고리의 대결"],
  ].filter(
    (item): item is [string, string] => item[0] !== null && item[0] !== current
  );

  return (
    <ul className="border-t-4 border-game-black">
      {links.map(([href, label]) => (
        <li key={href} className="border-b-[3px] border-game-black">
          <Link
            href={href}
            prefetch={false}
            className="flex min-h-14 items-center justify-between gap-3 px-1 text-base font-black"
          >
            {label}
            <ChevronRight
              aria-hidden="true"
              size={22}
              strokeWidth={3.5}
              className="shrink-0"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
