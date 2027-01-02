"use client";

import { useState } from "react";

import { TabooLevelTag } from "@/components/common/Tags";
import { useApi } from "@/lib/client/api";
import { recordSecretAction } from "@/lib/client/secretAction";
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
import SocialReport from "./SocialReport";

import type {
  TabooCollectionItem,
  TabooCollectionResponse,
} from "@/lib/server/contracts";

/* ========================================
   최애뺏기! - 역린 도감
======================================== */

/* STAGE 05 의 「내 사랑 뚱냥이」 */
const CAT_CARD_ID = "S05_T07";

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

  const open = (item: TabooCollectionItem) => {
    setOpened(item);

    /* 고양이 카드는 열어 본 횟수를 센다. (src/lib/server/secretEndings.ts) */
    if (item.id === CAT_CARD_ID) recordSecretAction({ action: "catView" });
  };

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
          <GroupTitle group={group} isKnown={data !== null} />

          <ul className="mt-2 grid grid-cols-3 gap-2 md:grid-cols-6">
            {group.items.map((item) => (
              <li key={item.id}>
                {item.discovered ? (
                  <FoundCard
                    imagePath={tabooImagePath(item.id)}
                    title={item.title ?? ""}
                    tag={item.level && <TabooLevelTag level={item.level} />}
                    onOpen={() => open(item)}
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

      <SocialReport
        counts={
          data && {
            discovered: discoveredCount,
            triggered: items.reduce((sum, item) => sum + item.triggerCount, 0),
          }
        }
      />

      {opened && <TabooDialog item={opened} onClose={() => setOpened(null)} />}
    </div>
  );
}
