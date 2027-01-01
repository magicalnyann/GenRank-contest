import { ArrowDown, ArrowUp, ExternalLink } from "lucide-react";

import { rankLabel, rankMove } from "@/lib/genrank/format";

import type { Matchup, MatchupBrand } from "@/lib/genrank/matchup";

/* ========================================
   최애뺏기! - 두 브랜드의 순위판

   대전 게임처럼 내 편(민트)이 왼쪽, 상대 편(분홍)이 오른쪽이다.
   누르면 GenRank.com 의 그 브랜드 페이지가 열린다.
======================================== */

const SIDES = {
  mine: "bg-game-mint text-game-black",
  theirs: "bg-game-rose text-white",
} as const;

type Side = keyof typeof SIDES;

function Move({ item, size }: { item: MatchupBrand; size: number }) {
  const move = rankMove(item);

  if (move !== "up" && move !== "down") return null;

  const Icon = move === "up" ? ArrowUp : ArrowDown;

  return <Icon aria-hidden="true" size={size} strokeWidth={4} className="shrink-0" />;
}

function describe(item: MatchupBrand): string {
  const before =
    item.previousRank === null ? "" : `, 지난주 ${rankLabel(item.previousRank)}`;

  return `${item.label} ${rankLabel(item.rank)}${before}. GenRank.com에서 보기`;
}

/* 게임 화면 위쪽에 쓰는 한 줄짜리 */
function Strip({ side, item }: { side: Side; item: MatchupBrand }) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={describe(item)}
      className={`
        flex h-10 min-w-0 items-center gap-1.5
        border-[3px] border-game-black px-2
        text-[13px] font-black leading-none
        ${SIDES[side]}
        ${side === "mine" ? "rounded-l-lg" : "rounded-r-lg border-l-0"}
      `}
    >
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      <Move item={item} size={13} />
      <span className="shrink-0 text-base tabular-nums">
        {rankLabel(item.rank)}
      </span>
    </a>
  );
}

function Plate({ side, item }: { side: Side; item: MatchupBrand }) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={describe(item)}
      className={`
        block min-w-0 border-[3px] border-game-black px-3 py-2
        font-black
        ${SIDES[side]}
        ${side === "mine" ? "rounded-l-xl" : "rounded-r-xl border-l-0"}
      `}
    >
      <span className="block text-xs font-bold">
        {side === "mine" ? "내가 권할 것" : "상대의 최애"}
      </span>

      <span className="mt-0.5 block text-[15px] leading-tight">
        {item.label}
      </span>

      <span className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
        <span className="text-[28px] leading-none tabular-nums">
          {rankLabel(item.rank)}
        </span>

        {item.previousRank !== null && (
          <span className="flex items-center gap-0.5 whitespace-nowrap text-xs font-bold">
            <Move item={item} size={12} />
            지난주 {rankLabel(item.previousRank)}
          </span>
        )}
      </span>

      {/* 칸이 좁아 줄이 바뀌어도 화살표 그림만 다음 줄로 떨어지지 않게 묶는다. */}
      <span className="mt-1.5 block text-xs font-bold underline underline-offset-2">
        GenRank.com에서{" "}
        <span className="whitespace-nowrap">
          보기
          <ExternalLink
            aria-hidden="true"
            size={11}
            strokeWidth={3}
            className="ml-0.5 inline align-[-1px]"
          />
        </span>
      </span>
    </a>
  );
}

export default function RankPlates({
  matchup,
  compact = false,
}: {
  matchup: Pick<Matchup, "current" | "target">;
  compact?: boolean;
}) {
  const Item = compact ? Strip : Plate;

  return (
    <div className="grid grid-cols-2">
      <Item side="mine" item={matchup.target} />
      <Item side="theirs" item={matchup.current} />
    </div>
  );
}
