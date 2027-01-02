import { ArrowDown, ArrowUp, ExternalLink } from "lucide-react";

import { rankLabel, rankMove } from "@/lib/genrank/format";
import { GENRANK_STAGE_SOURCES } from "@/lib/genrank/stages";
import { genRankEntityUrl } from "@/lib/genrank/view";

import type { Matchup, MatchupBrand } from "@/lib/genrank/matchup";
import type { Stage } from "@/types/game";

/* ========================================
   최애뺏기! - 두 브랜드의 순위판

   대전 게임처럼 내 편(민트)이 왼쪽, 상대 편(분홍)이 오른쪽이다.
   누르면 GenRank.com 의 그 브랜드 페이지가 열린다.

   순위를 받지 못했으면 판을 빼지 않고 숫자 자리에 "?위"를 놓는다.
   말없이 비워 두면 고장처럼 보인다.
======================================== */

/* rank 가 아예 없으면 순위를 받지 못한 것이다. null 은 "순위 밖"이다. */
type PlateItem = Pick<MatchupBrand, "label" | "url"> &
  Partial<Pick<MatchupBrand, "rank" | "previousRank">>;

const unknown = (item: PlateItem) => item.rank === undefined;

function rankText(item: PlateItem): string {
  return item.rank === undefined ? "?위" : rankLabel(item.rank);
}

const SIDES = {
  mine: "bg-game-mint text-game-black",
  theirs: "bg-game-rose text-white",
} as const;

const SIDE_LABELS = {
  mine: "내가 권할 것",
  theirs: "상대의 최애",
} as const;

type Side = keyof typeof SIDES;

function Move({ item, size }: { item: PlateItem; size: number }) {
  const move = rankMove({
    rank: item.rank ?? null,
    previousRank: item.previousRank ?? null,
  });

  if (move !== "up" && move !== "down") return null;

  const Icon = move === "up" ? ArrowUp : ArrowDown;

  return <Icon aria-hidden="true" size={size} strokeWidth={4} className="shrink-0" />;
}

/* 게임 화면 위쪽에 쓰는 한 줄짜리. 좁아서 뺀 말은 화면을 읽어 주는 기능에만 남긴다. */
function Strip({ side, item }: { side: Side; item: PlateItem }) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`
        flex h-10 min-w-0 items-center gap-1.5
        border-[3px] border-game-black px-2
        text-[13px] font-black leading-none
        ${SIDES[side]}
        ${side === "mine" ? "rounded-l-lg" : "rounded-r-lg border-l-0"}
      `}
    >
      <span className="sr-only">{SIDE_LABELS[side]}</span>

      {/* 좁은 휴대폰에서는 "아이폰 18 프로 맥스"처럼 긴 이름을 자르지 않고 두 줄로 쓴다. */}
      <span className="line-clamp-2 min-w-0 flex-1 leading-[1.15] break-keep">
        {item.label}
      </span>
      <Move item={item} size={13} />
      <span className="shrink-0 text-base tabular-nums">{rankText(item)}</span>

      <span className="sr-only">
        {unknown(item) && "아직 받지 못함. "}
        {item.previousRank != null &&
          `지난주 ${rankLabel(item.previousRank)}. `}
        GenRank.com에서 보기
      </span>
    </a>
  );
}

function Plate({ side, item }: { side: Side; item: PlateItem }) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`
        block min-w-0 border-[3px] border-game-black px-3 py-2
        font-black
        ${SIDES[side]}
        ${side === "mine" ? "rounded-l-xl" : "rounded-r-xl border-l-0"}
      `}
    >
      <span className="block text-xs font-bold">
        {SIDE_LABELS[side]}
      </span>

      <span className="mt-0.5 block text-[15px] leading-tight">
        {item.label}
      </span>

      <span className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
        <span className="text-[28px] leading-none tabular-nums">
          {rankText(item)}
        </span>

        {unknown(item) && (
          <span className="whitespace-nowrap text-xs font-bold">
            아직 받지 못함
          </span>
        )}

        {item.previousRank != null && (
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
  stage,
  matchup,
  compact = false,
}: {
  stage: Pick<Stage, "id" | "currentBrand" | "targetBrand">;

  /* 이번 주 순위를 받지 못했으면 null */
  matchup: Pick<Matchup, "current" | "target"> | null;

  compact?: boolean;
}) {
  const Item = compact ? Strip : Plate;
  const source = GENRANK_STAGE_SOURCES[stage.id];

  const mine: PlateItem = matchup?.target ?? {
    label: stage.targetBrand,
    url: genRankEntityUrl(source.target.slug),
  };

  const theirs: PlateItem = matchup?.current ?? {
    label: stage.currentBrand,
    url: genRankEntityUrl(source.current.slug),
  };

  return (
    <div className="grid grid-cols-2">
      <Item side="mine" item={mine} />
      <Item side="theirs" item={theirs} />
    </div>
  );
}
