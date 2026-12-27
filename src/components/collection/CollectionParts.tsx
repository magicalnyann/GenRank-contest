"use client";

import { buttonStyle } from "@/components/common/buttonStyle";
import { getStageById } from "@/data/stages";
import { CHARACTER_NAMES } from "@/lib/game/labels";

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

/* 상대마다 묶는다. 숨은 상대는 하나라도 찾기 전까지 이름을 알리지 않는다. */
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

/* "2026. 12. 27." */
export function formatDate(time: number): string {
  return new Date(time).toLocaleDateString("ko-KR");
}
