"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { assetUrl } from "@/lib/assetUrl";

import { buttonStyle } from "./buttonStyle";
import { SoundButton } from "./IconButtons";

/* ========================================
   최애뺏기! - 화면 맨 위의 길 안내
======================================== */

const LINKS = [
  ["/stages", "스테이지 선택"],
  ["/ranking", "랭킹"],
  ["/collection/endings", "도감"],
] as const;

export default function SiteNav({
  logo = true,
}: {
  /* 첫 화면은 큰 로고가 따로 있다. */
  logo?: boolean;
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="주요 화면"
      className="
        flex items-center justify-between gap-2
        border-b-4 border-game-black bg-game-navy
        px-3 pb-2.5 pt-[max(8px,env(safe-area-inset-top))]
        [--focus:var(--game-mint)]
      "
    >
      {logo && (
        <Link href="/" className="game-button shrink-0">
          <Image
            src={assetUrl("/images/ui/main_title.webp")}
            alt="최애뺏기! 첫 화면으로"
            width={1100}
            height={367}
            loading="eager"
            className="-my-2 h-14 w-auto max-[350px]:my-0 max-[350px]:h-11"
          />
        </Link>
      )}

      <ul className="flex min-w-0 gap-1.5">
        {LINKS.map(([href, label], index) => {
          /* 도감은 엔딩과 역린 두 화면을 함께 가리킨다. */
          const isActive = pathname.startsWith(
            href === "/collection/endings" ? "/collection/" : href
          );

          return (
            <li
              key={href}
              /* 로고와 함께 놓으면 좁은 휴대폰에서는 자리가 모자란다. */
              className={logo && index > 0 ? "hidden sm:block" : ""}
            >
              <Link
                href={href}
                prefetch={false}
                aria-current={isActive ? "page" : undefined}
                className={`
                  ${buttonStyle("white", "small")}
                  pixel-nav-button whitespace-nowrap
                  max-[420px]:text-[13px] max-[420px]:tracking-[-0.5px]
                  ${isActive ? "is-active" : ""}
                `}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>

      <SoundButton />
    </nav>
  );
}
