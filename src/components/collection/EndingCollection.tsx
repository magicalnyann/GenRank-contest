"use client";

import { useState } from "react";
import { Award } from "lucide-react";

import { EndingTypeTag, PlayerEndingTag } from "@/components/common/Tags";
import { useApi } from "@/lib/client/api";
import { lockedEndingArt, lockedSecretArt } from "@/lib/game/collectionArt";
import {
  cardNumber,
  CHARACTER_NAMES,
  ENDING_TYPE_LABELS,
} from "@/lib/game/labels";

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
  EndingCollectionItem,
  EndingCollectionResponse,
  PlayerEndingCollectionItem,
} from "@/lib/server/contracts";
import type { EndingType } from "@/types/taboo";

/* ========================================
   최애뺏기! - 엔딩 도감
======================================== */

/* 아직 보지 못한 엔딩을 여는 방법. 숨은 엔딩은 알리지 않는다. */
const UNKNOWN = "???";

const HOW_TO_OPEN: Record<EndingType, string> = {
  success: "설득하면 열림",
  failure: "설득에 실패하면 열림",
  special: "정해진 즉사 역린을 밟으면 열림",
  hidden: UNKNOWN,
};

function EndingDialog({
  item,
  onClose,
}: {
  item: EndingCollectionItem | PlayerEndingCollectionItem;
  onClose: () => void;
}) {
  /* 상대가 있으면 캐릭터 엔딩, 없으면 주인공 엔딩이다. */
  const { owner, typeLabel, tag, record } =
    "stageId" in item
      ? {
          owner: CHARACTER_NAMES[item.stageId],
          typeLabel: ENDING_TYPE_LABELS[item.type],
          tag: <EndingTypeTag type={item.type} />,
          record: `처음 봄, 모두 ${item.unlockCount}번 봄`,
        }
      : {
          owner: "주인공",
          typeLabel: item.type,
          tag: <PlayerEndingTag>{item.type}</PlayerEndingTag>,
          record: "열림",
        };

  return (
    <CardDialog
      title={item.title ?? ""}
      imagePath={item.imagePath ?? ""}
      alt={`${owner}의 ${typeLabel} 그림`}
      onClose={onClose}
    >
      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-black">
        {tag}
        {cardNumber(item.collectionNumber)} · {owner}
      </p>

      <p className="mt-2 whitespace-pre-line text-base font-bold leading-relaxed">
        {item.description}
      </p>

      {item.achievementTitle && (
        <p className="mt-2 flex items-center gap-1.5 text-[15px] font-black text-game-yellow">
          <Award
            aria-hidden="true"
            size={19}
            strokeWidth={3}
            className="shrink-0"
          />
          칭호 「{item.achievementTitle}」
        </p>
      )}

      {item.unlockedAt !== null && (
        <p className="mt-4 border-t-2 border-white/20 pt-3 text-sm font-bold text-white/85">
          {formatDate(item.unlockedAt)} {record}
        </p>
      )}
    </CardDialog>
  );
}

export default function EndingCollection({
  initial,
}: {
  /* 아무것도 보지 못한 상태의 도감 */
  initial: EndingCollectionResponse;
}) {
  const { data, error, isLoading, reload } = useApi<EndingCollectionResponse>(
    "/api/collection/endings"
  );

  const [opened, setOpened] = useState<
    EndingCollectionItem | PlayerEndingCollectionItem | null
  >(null);

  const { items, playerItems, total, unlockedCount } = data ?? initial;

  return (
    <div className="mx-auto max-w-3xl px-3 pt-6">
      <Progress
        label="엔딩을 봤습니다"
        found={unlockedCount}
        total={total}
        isLoading={isLoading}
        error={error}
        onRetry={reload}
      />

      <div className="mt-8 grid gap-8">
        {groupByStage(items, (item) => item.unlocked).map((group) => (
          <section key={group.stageId}>
            <GroupTitle group={group} isKnown={data !== null} />

            <ul className="mt-2 grid grid-cols-2 gap-2 min-[440px]:grid-cols-4">
              {group.items.map((item) => (
                <li key={item.id}>
                  {item.unlocked ? (
                    <FoundCard
                      imagePath={item.imagePath ?? ""}
                      title={item.title ?? ""}
                      tag={<EndingTypeTag type={item.type} />}
                      onOpen={() => setOpened(item)}
                    />
                  ) : (
                    <LockedCard
                      mosaic={lockedEndingArt(item.stageId, item.type)}
                      tag={<EndingTypeTag type={item.type} />}
                    >
                      {HOW_TO_OPEN[item.type]}
                    </LockedCard>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}

        {/* 여러 상대의 기록을 모아야 열리는 엔딩 */}
        <section>
          <GroupTitle
            group={{
              title: "주인공",
              items: playerItems,
              foundCount: playerItems.filter((item) => item.unlocked).length,
            }}
            isKnown={data !== null}
          />

          <ul className="mt-2 grid grid-cols-3 gap-2 md:grid-cols-6">
            {playerItems.map((item) => {
              const tag = <PlayerEndingTag>{item.type}</PlayerEndingTag>;

              return (
                <li key={item.id}>
                  {item.unlocked ? (
                    <FoundCard
                      imagePath={item.imagePath ?? ""}
                      title={item.title ?? ""}
                      tag={tag}
                      onOpen={() => setOpened(item)}
                    />
                  ) : (
                    <LockedCard mosaic={lockedSecretArt()} tag={tag}>
                      {UNKNOWN}
                    </LockedCard>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {opened && (
        <EndingDialog item={opened} onClose={() => setOpened(null)} />
      )}
    </div>
  );
}
