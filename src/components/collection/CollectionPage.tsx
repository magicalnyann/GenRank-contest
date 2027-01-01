import type { ReactNode } from "react";
import Link from "next/link";

import { buttonStyle } from "@/components/common/buttonStyle";
import SiteFooter from "@/components/common/SiteFooter";
import SiteNav from "@/components/common/SiteNav";

/* ========================================
   최애뺏기! - 도감 화면의 틀
======================================== */

const BOOKS = [
  ["/collection/endings", "엔딩 도감"],
  ["/collection/taboos", "역린 도감"],
] as const;

export default function CollectionPage({
  title,
  path,
  color,
  intro,
  children,
}: {
  title: string;

  /* 지금 화면의 주소 */
  path: (typeof BOOKS)[number][0];

  /* 위쪽 칸의 바탕색 */
  color: string;

  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="bg-white text-game-black [--focus:var(--game-black)]">
      <SiteNav />

      <header
        className="comic-rays border-b-4 border-game-black py-7"
        style={{ backgroundColor: color }}
      >
        <div className="mx-auto max-w-3xl px-4">
          <h1
          className="text-[32px] font-bold leading-tight lg:text-5xl"
          style={{
            fontFamily: "Galmuri11, sans-serif",
            textShadow: "2px 2px 0 #FFFFFF",
          }}
        >
            {title}
          </h1>

          <div className="mt-2 text-base font-bold leading-relaxed">
            {intro}
          </div>

          <ul className="mt-4 flex gap-2">
            {BOOKS.map(([href, label]) => (
              <li key={href}>
                <Link
                  href={href}
                  prefetch={false}
                  aria-current={href === path ? "page" : undefined}
                  className={`
                    ${buttonStyle("white", "small")}
                    pixel-nav-button
                    whitespace-nowrap
                    ${href === path ? "is-active" : ""}
                  `}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </header>

      {children}

      <div className="mx-auto max-w-3xl px-3 pb-12 pt-9">
        <Link
          href="/stages"
          prefetch={false}
          className={`${buttonStyle("yellow", "large")} pixel-nav-button is-active w-full`}
        >
          스테이지 선택
        </Link>
      </div>

      <SiteFooter />
    </main>
  );
}
