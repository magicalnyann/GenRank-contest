import Image from "next/image";
import Link from "next/link";

import { assetUrl } from "@/lib/assetUrl";

import { buttonStyle } from "./buttonStyle";
import { SoundButton } from "./IconButtons";

/* ========================================
   최애뺏기! - 화면 맨 위의 길 안내
======================================== */

const LINKS = [
  ["/stages", "상대 고르기"],
  ["/ranking", "랭킹"],
  ["/collection/endings", "도감"],
] as const;

export default function SiteNav({
  logo = true,
}: {
  /* 첫 화면은 큰 로고가 따로 있다. */
  logo?: boolean;
}) {
  return (
    <nav
      aria-label="주요 화면"
      className="
        flex items-center justify-between gap-2
        border-b-4 border-game-black bg-game-navy
        px-3 pb-2.5 pt-[max(8px,env(safe-area-inset-top))]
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
        {LINKS.map(([href, label], index) => (
          <li
            key={href}
            /* 로고와 함께 놓으면 좁은 휴대폰에서는 자리가 모자란다. */
            className={logo && index > 0 ? "hidden sm:block" : ""}
          >
            <Link
              href={href}
              prefetch={false}
              className={`${buttonStyle("white", "small")} whitespace-nowrap`}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>

      <SoundButton />
    </nav>
  );
}
