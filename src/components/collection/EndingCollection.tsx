"use client";

import { useState } from "react";
import { Award } from "lucide-react";

import { EndingTypeTag } from "@/components/common/Tags";
import { useApi } from "@/lib/client/api";

import {
  lockedEndingArt,
  lockedHiddenArt,
} from "@/lib/game/collectionArt";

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

/* 아직 보지 못한 엔딩을 여는 방법 */
const HOW_TO_OPEN: Record<EndingType, string> = {
  success: "설득하면 열림",
  failure: "설득에 실패하면 열림",
  special: "정해진 즉사 역린을 밟으면 열림",
  hidden: "???",
};

function EndingDialog({
  item,
  onClose,
}: {
  item: EndingCollectionItem;
  onClose: () => void;
}) {
  return (
    <CardDialog
      title={item.title ?? ""}
      imagePath={item.imagePath ?? ""}
      alt={`${CHARACTER_NAMES[item.stageId]}의 ${ENDING_TYPE_LABELS[item.type]} 그림`}
      onClose={onClose}
    >
      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-black">
        <EndingTypeTag type={item.type} />
        {cardNumber(item.collectionNumber)} · {CHARACTER_NAMES[item.stageId]}
      </p>

      <p className="mt-2 text-base font-bold leading-relaxed">
        {item.description}
      </p>

      {item.achievementTitle && (
        <p className="mt-2 flex items-center gap-1.5 text-[15px] font-black text-game-yellow">
          <Award aria-hidden="true" size={19} strokeWidth={3} />
          칭호 「{item.achievementTitle}」
        </p>
      )}

      <p className="mt-4 border-t-2 border-white/20 pt-3 text-sm font-bold text-white/85">
        {item.unlockedAt !== null &&
          `${formatDate(item.unlockedAt)} 처음 봄, `}
        모두 {item.unlockCount}번 봄
      </p>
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

  const [opened, setOpened] = useState<EndingCollectionItem | null>(null);

   const [playerOpened, setPlayerOpened] =
    useState<PlayerEndingCollectionItem | null>(null);

  const {
    items,
    playerItems = [],
    total,
    unlockedCount,
  } = data ?? initial;

  const playerUnlockedCount = playerItems.filter(
    (item) => item.unlocked
  ).length;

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
            <GroupTitle group={group} />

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
      </div>
            {/* ========================================
          주인공 엔딩 6종
      ======================================== */}

      <section className="mt-10 pb-10">
        <GroupTitle
          group={{
            title: "주인공",
            items: playerItems,
            foundCount: playerUnlockedCount,
          }}
        />

        <ul className="mt-2 grid grid-cols-3 gap-2 md:grid-cols-6">
          {playerItems.map((item) => (
            <li key={item.id}>
              {item.unlocked ? (
                <FoundCard
                  imagePath={item.imagePath ?? ""}
                  title={item.title ?? ""}
                  tag={
                    <span className="rounded-md border-2 border-game-black bg-[#17112E] px-1.5 py-0.5 text-[11px] font-black text-game-yellow">
                      {item.type}
                    </span>
                  }
                  onOpen={() => setPlayerOpened(item)}
                />
              ) : (
                <LockedCard
                  mosaic={lockedHiddenArt()}
                  tag={
                    <span className="rounded-md border-2 border-game-black bg-[#17112E] px-1.5 py-0.5 text-[11px] font-black text-game-yellow">
                      {item.type}
                    </span>
                  }
                >
                  ???
                </LockedCard>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* 주인공 엔딩 상세 팝업 */}

      {playerOpened && (
        <CardDialog
          title={playerOpened.title ?? ""}
          imagePath={playerOpened.imagePath ?? ""}
          alt={`${playerOpened.title ?? "주인공 엔딩"} 그림`}
          onClose={() => setPlayerOpened(null)}
        >
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-black">
            <span className="rounded-md border-2 border-game-black bg-[#6422B8] px-2 py-1 text-white">
              {playerOpened.type}
            </span>

            {cardNumber(playerOpened.collectionNumber)}
            {" · "}주인공
          </p>

          <p className="mt-3 whitespace-pre-line text-base font-bold leading-relaxed">
            {playerOpened.description}
          </p>

          {playerOpened.achievementTitle && (
            <p className="mt-4 flex items-center gap-1.5 text-[15px] font-black text-game-yellow">
              <Award
                aria-hidden="true"
                size={19}
                strokeWidth={3}
              />

              칭호 「{playerOpened.achievementTitle}」
            </p>
          )}

          <p className="mt-4 border-t-2 border-white/20 pt-3 text-sm font-bold text-white/85">
            {playerOpened.unlockedAt !== null &&
              `${formatDate(playerOpened.unlockedAt)} 처음 봄, `}

            모두 {playerOpened.unlockCount}번 봄
          </p>
        </CardDialog>
      )}

      {opened && (
        <EndingDialog item={opened} onClose={() => setOpened(null)} />
      )}
    </div>
  );
}
