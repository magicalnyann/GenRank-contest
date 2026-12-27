"use client";

import { LockKeyhole } from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import GameDialog from "@/components/common/GameDialog";
import { getStageById } from "@/data/stages";
import { assetUrl } from "@/lib/assetUrl";
import { cardImagePath } from "@/lib/game/collectionArt";
import { CHARACTER_NAMES } from "@/lib/game/labels";

import type { CSSProperties, ReactNode } from "react";
import type { ApiError } from "@/lib/client/api";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 도감이 함께 쓰는 부품

   처음에는 아무것도 찾지 못한 상태로 그려 두고,
   내 기록을 받으면 채운다.
======================================== */

export function Progress({
  label,
  found,
  total,
  isLoading,
  error,
  onRetry,
}: {
  /* 예: "엔딩을 봤습니다" */
  label: string;

  found: number;
  total: number;
  isLoading: boolean;
  error: ApiError | null;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-2xl border-4 border-game-black bg-white p-4">
      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-base font-black leading-snug">
            내 기록을 불러오지 못했습니다.{" "}
            <span className="font-bold">{error.message}</span>
          </p>

          <button
            type="button"
            onClick={onRetry}
            className={buttonStyle("yellow", "small")}
          >
            다시 불러오기
          </button>
        </div>
      ) : (
        <>
          <p role="status" className="text-lg font-black leading-snug">
            {/* 내 기록을 받기 전에는 몇 개를 찾았는지 말하지 않는다. */}
            {isLoading
              ? `모두 ${total}개입니다`
              : `${total}개 가운데 ${found}개의 ${label}`}
          </p>

          <div
            aria-hidden="true"
            className="mt-2 h-6 overflow-hidden rounded-lg border-[3px] border-game-black bg-[#E5E1EC]"
          >
            <div
              className="h-full origin-left bg-game-mint transition-transform duration-500 ease-out"
              style={{ transform: `scaleX(${total > 0 ? found / total : 0})` }}
            />
          </div>
        </>
      )}
    </div>
  );
}

/* ========================================
   그림 한 장이 놓이는 칸
======================================== */

const CARD =
  "relative block aspect-[2/3] w-full overflow-hidden rounded-xl border-4 border-game-black bg-game-navy";

/* 칸 아래쪽의 이름표 */
const STRIP =
  "absolute inset-x-0 bottom-0 flex min-h-[26%] items-center justify-center border-t-[3px] border-game-black px-1 py-1 text-center text-[13px] font-black leading-tight";

export function FoundCard({
  imagePath,
  title,
  tag,
  onOpen,
}: {
  imagePath: string;
  title: string;
  tag: ReactNode;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`${title} 자세히 보기`}
      onClick={onOpen}
      className={`game-button ${CARD}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={assetUrl(cardImagePath(imagePath))}
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
      />

      <span className="absolute left-1 top-1">{tag}</span>

      <span className={`${STRIP} bg-white text-game-black`}>{title}</span>
    </button>
  );
}

export function LockedCard({
  mosaic,
  tag,
  children,
}: {
  /* 그림의 색만 보이는 모자이크 */
  mosaic: CSSProperties;

  tag?: ReactNode;

  /* 여는 방법이나 번호 */
  children: ReactNode;
}) {
  return (
    <div className={CARD}>
      <span aria-hidden="true" className="absolute inset-0" style={mosaic} />

      {tag && <span className="absolute left-1 top-1">{tag}</span>}

      <span className="absolute left-1/2 top-[41%] flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-game-black bg-white text-game-black">
        <LockKeyhole role="img" aria-label="잠김" size={22} strokeWidth={3} />
      </span>

      <span className={`${STRIP} bg-game-navy text-white`}>{children}</span>
    </div>
  );
}

/* 칸을 누르면 뜨는 큰 그림 */
export function CardDialog({
  title,
  imagePath,
  alt,
  onClose,
  children,
}: {
  title: string;
  imagePath: string;
  alt: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <GameDialog title={title} onClose={onClose}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={assetUrl(imagePath)}
        alt={alt}
        width={1024}
        height={1536}
        className="mt-3 max-h-[62dvh] w-full rounded-2xl border-4 border-game-black bg-game-black object-cover object-[50%_20%]"
      />

      {children}
    </GameDialog>
  );
}

/* ========================================
   상대마다 묶기
======================================== */

interface CollectionItem {
  collectionNumber: number;
  stageId: StageId;
}

export interface CollectionGroup<Item> {
  stageId: StageId;
  title: string;
  items: Item[];
  foundCount: number;
}

/* 숨은 상대는 하나라도 찾기 전까지 이름을 알리지 않는다. */
export function groupByStage<Item extends CollectionItem>(
  items: Item[],
  isFound: (item: Item) => boolean
): Array<CollectionGroup<Item>> {
  const stageIds = [...new Set(items.map((item) => item.stageId))].sort(
    (a, b) => a - b
  );

  return stageIds.map((stageId) => {
    const own = items
      .filter((item) => item.stageId === stageId)
      .sort((a, b) => a.collectionNumber - b.collectionNumber);

    const foundCount = own.filter(isFound).length;
    const isSecret = getStageById(stageId)?.isHidden && foundCount === 0;

    return {
      stageId,
      title: isSecret ? "숨은 상대" : CHARACTER_NAMES[stageId],
      items: own,
      foundCount,
    };
  });
}

export function GroupTitle({
  group,
}: {
  group: Pick<CollectionGroup<unknown>, "title" | "items" | "foundCount">;
}) {
  return (
    <h2 className="flex items-baseline justify-between gap-3 px-1 text-xl font-black">
      {group.title}
      <span className="shrink-0 text-base tabular-nums">
        {group.foundCount}/{group.items.length}
      </span>
    </h2>
  );
}

/* "2026. 12. 27." */
export function formatDate(time: number): string {
  return new Date(time).toLocaleDateString("ko-KR");
}
