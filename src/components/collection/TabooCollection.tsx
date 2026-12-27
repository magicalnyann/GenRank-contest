"use client";

import { useState } from "react";

import { TabooLevelTag } from "@/components/common/Tags";
import { useApi } from "@/lib/client/api";
import { lockedTabooArt, tabooImagePath } from "@/lib/game/collectionArt";
import { cardNumber, CHARACTER_NAMES } from "@/lib/game/labels";

import {
  CardDialog,
  formatDate,
  FoundCard,
  groupByStage,
  GroupTitle,
  LockedCard,
  Progress,
} from "./CollectionParts";

import type {
  TabooCollectionItem,
  TabooCollectionResponse,
} from "@/lib/server/contracts";

/* ========================================
   최애뺏기! - 역린 도감
======================================== */

function TabooDialog({
  item,
  onClose,
}: {
  item: TabooCollectionItem;
  onClose: () => void;
}) {
  return (
    <CardDialog
      title={item.title ?? ""}
      imagePath={tabooImagePath(item.id)}
      alt={`${CHARACTER_NAMES[item.stageId]}의 역린 그림`}
      onClose={onClose}
    >
      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-black">
        {item.level && <TabooLevelTag level={item.level} />}
        {cardNumber(item.collectionNumber)} · {CHARACTER_NAMES[item.stageId]}
      </p>

      <p className="mt-2 text-base font-bold leading-relaxed">
        {item.description}
      </p>

      <p className="mt-4 border-t-2 border-white/20 pt-3 text-sm font-bold text-white/85">
        {item.discoveredAt !== null &&
          `${formatDate(item.discoveredAt)} 처음 밟음, `}
        모두 {item.triggerCount}번 밟음
      </p>
    </CardDialog>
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

  const [opened, setOpened] = useState<TabooCollectionItem | null>(null);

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

      {groupByStage(items, (item) => item.discovered).map((group) => (
        <section key={group.stageId} className="mt-8">
          <GroupTitle group={group} />

          <ul className="mt-2 grid grid-cols-3 gap-2 md:grid-cols-6">
            {group.items.map((item) => (
              <li key={item.id}>
                {item.discovered ? (
                  <FoundCard
                    imagePath={tabooImagePath(item.id)}
                    title={item.title ?? ""}
                    tag={item.level && <TabooLevelTag level={item.level} />}
                    onOpen={() => setOpened(item)}
                  />
                ) : (
                  <LockedCard mosaic={lockedTabooArt(item.id, item.stageId)}>
                    {cardNumber(item.collectionNumber)}
                  </LockedCard>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {opened && <TabooDialog item={opened} onClose={() => setOpened(null)} />}
    </div>
  );
}
