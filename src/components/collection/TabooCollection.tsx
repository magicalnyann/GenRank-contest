"use client";

import { LockKeyhole } from "lucide-react";

import { TabooLevelTag } from "@/components/common/Tags";
import { useApi } from "@/lib/client/api";
import { cardNumber } from "@/lib/game/labels";

import { formatDate, groupByStage, Progress } from "./CollectionParts";

import type {
  TabooCollectionItem,
  TabooCollectionResponse,
} from "@/lib/server/contracts";

/* ========================================
   최애뺏기! - 역린 도감
======================================== */

function FoundTaboo({ item }: { item: TabooCollectionItem }) {
  return (
    <li className="border-b-[3px] border-game-black py-3">
      <p className="flex items-center gap-1.5 text-[13px] font-black">
        {item.level && <TabooLevelTag level={item.level} />}
        {cardNumber(item.collectionNumber)}
      </p>

      <p className="mt-1 text-lg font-black leading-snug">{item.title}</p>

      <p className="mt-0.5 text-[15px] font-bold leading-relaxed">
        {item.description}
      </p>

      <p className="mt-1 text-[13px] font-bold text-game-black/75">
        {item.discoveredAt !== null &&
          `${formatDate(item.discoveredAt)} 처음 밟음, `}
        모두 {item.triggerCount}번 밟음
      </p>
    </li>
  );
}

export default function TabooCollection({
  initial,
}: {
  /* 아무것도 밟지 않은 상태의 도감 */
  initial: TabooCollectionResponse;
}) {
  const { data, error, isLoading, reload } = useApi<TabooCollectionResponse>(
    "/api/collection/taboos"
  );

  const { items, total, discoveredCount } = data ?? initial;

  return (
    <div className="mx-auto max-w-3xl px-3 pt-6">
      <Progress
        label="역린을 밟았습니다"
        found={discoveredCount}
        total={total}
        isLoading={isLoading}
        error={error}
        onRetry={reload}
      />

      {groupByStage(items, (item) => item.discovered).map((group) => {
        const found = group.items.filter((item) => item.discovered);
        const hidden = group.items.filter((item) => !item.discovered);

        return (
          <section key={group.stageId} className="mt-8 px-1">
            <h2 className="flex items-baseline justify-between gap-3 border-b-4 border-game-black pb-2 text-xl font-black">
              {group.title}
              <span className="shrink-0 text-base tabular-nums">
                {group.foundCount}/{group.items.length}
              </span>
            </h2>

            {found.length > 0 && (
              <ul>
                {found.map((item) => (
                  <FoundTaboo key={item.id} item={item} />
                ))}
              </ul>
            )}

            {hidden.length > 0 && (
              <ul
                aria-label="아직 밟지 않은 역린"
                className="flex flex-wrap gap-2 pt-3"
              >
                {hidden.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-1 rounded-lg border-[3px] border-game-black bg-game-navy px-2 py-1 text-[13px] font-black tabular-nums text-white"
                  >
                    <LockKeyhole aria-hidden="true" size={14} strokeWidth={3} />
                    {cardNumber(item.collectionNumber)}
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
