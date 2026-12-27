"use client";

import { useState } from "react";
import { Award, LockKeyhole } from "lucide-react";

import GameDialog from "@/components/common/GameDialog";
import { EndingTypeTag } from "@/components/common/Tags";
import { useApi } from "@/lib/client/api";
import {
  cardNumber,
  CHARACTER_NAMES,
  ENDING_TYPE_LABELS,
} from "@/lib/game/labels";

import { formatDate, groupByStage, Progress } from "./CollectionParts";

import type {
  EndingCollectionItem,
  EndingCollectionResponse,
} from "@/lib/server/contracts";
import type { EndingType } from "@/types/taboo";

/* ========================================
   최애뺏기! - 엔딩 도감
======================================== */

/* 아직 보지 못한 엔딩을 여는 방법 */
const HOW_TO_OPEN: Record<EndingType, string> = {
  success: "설득하면 열림",
  failure: "설득에 실패하면 열림",
  special: "즉사 역린을 밟으면 열림",
};

const CARD =
  "relative aspect-[2/3] w-full overflow-hidden rounded-xl border-4 border-game-black";

function LockedCard({ item }: { item: EndingCollectionItem }) {
  return (
    <div
      className={`${CARD} flex flex-col items-center justify-between bg-game-navy px-1.5 pb-3 pt-2 text-center text-white`}
    >
      <EndingTypeTag type={item.type} />

      <LockKeyhole aria-hidden="true" size={32} strokeWidth={2.5} />

      <p className="text-[13px] font-black leading-tight">
        {HOW_TO_OPEN[item.type]}
      </p>
    </div>
  );
}

function OpenedCard({
  item,
  onOpen,
}: {
  item: EndingCollectionItem;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`${item.title} 자세히 보기`}
      onClick={onOpen}
      className={`game-button block ${CARD}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.imagePath ?? ""}
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
      />

      <span className="absolute left-1.5 top-1.5">
        <EndingTypeTag type={item.type} />
      </span>

      <span className="absolute inset-x-0 bottom-0 flex min-h-[28%] items-center justify-center border-t-[3px] border-game-black bg-white px-1.5 py-1 text-center text-[13px] font-black leading-tight text-game-black">
        {item.title}
      </span>
    </button>
  );
}

function EndingDialog({
  item,
  onClose,
}: {
  item: EndingCollectionItem;
  onClose: () => void;
}) {
  return (
    <GameDialog title={item.title ?? ""} onClose={onClose}>
      <div className="mt-3 aspect-[4/5] overflow-hidden rounded-2xl border-4 border-game-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.imagePath ?? ""}
          alt={`${CHARACTER_NAMES[item.stageId]}의 ${ENDING_TYPE_LABELS[item.type]} 그림`}
          className="h-full w-full object-cover object-[50%_40%]"
        />
      </div>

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
    </GameDialog>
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

  const { items, total, unlockedCount } = data ?? initial;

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

      {groupByStage(items, (item) => item.unlocked).map((group) => (
        <section key={group.stageId} className="mt-8">
          <h2 className="flex items-baseline justify-between gap-3 px-1 text-xl font-black">
            {group.title}
            <span className="shrink-0 text-base tabular-nums">
              {group.foundCount}/{group.items.length}
            </span>
          </h2>

          <ul className="mt-2 grid grid-cols-3 gap-2 sm:gap-4">
            {group.items.map((item) => (
              <li key={item.id}>
                {item.unlocked ? (
                  <OpenedCard item={item} onOpen={() => setOpened(item)} />
                ) : (
                  <LockedCard item={item} />
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {opened && (
        <EndingDialog item={opened} onClose={() => setOpened(null)} />
      )}
    </div>
  );
}
