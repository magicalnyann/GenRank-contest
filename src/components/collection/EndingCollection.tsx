"use client";

import { useState } from "react";
import { Award, Clapperboard } from "lucide-react";

import CollectionScreen, {
  FoundCard,
  formatDate,
  type CollectionTheme,
} from "@/components/collection/CollectionScreen";
import GameDialog from "@/components/common/GameDialog";
import { totalEndings } from "@/data/stages";
import { useApi } from "@/lib/client/api";
import {
  cardNumber,
  CHARACTER_NAMES,
  ENDING_TYPE_LABELS,
} from "@/lib/game/labels";

import type {
  EndingCollectionItem,
  EndingCollectionResponse,
} from "@/lib/server/contracts";
import type { EndingType } from "@/types/taboo";

/* ========================================
   최애뺏기! - 엔딩 도감
======================================== */

const THEME: CollectionTheme = {
  title: "엔딩 도감",
  subtitle: "ENDING COLLECTION",
  countLabel: "엔딩 수집",
  Icon: Clapperboard,
  iconColor: "#FFD700",
  barColor: "linear-gradient(90deg, #FF9800, #FFEA00)",
  background:
    "linear-gradient(180deg, #A240FF 0%, #7600DB 35%, #480093 70%, #21003D 100%)",
  cardBackground:
    "linear-gradient(145deg, #462867 0%, #2B1746 50%, #160D29 100%)",
  cardBorder: "#E8BA48",
  cardText: "#FFD76A",
};

const TYPE_COLORS: Record<EndingType, string> = {
  success: "#FFDF00",
  failure: "#A9BCF5",
  special: "#FF7AB8",
};

export default function EndingCollection() {
  const { data, error, reload } = useApi<EndingCollectionResponse>(
    "/api/collection/endings"
  );

  const [opened, setOpened] = useState<EndingCollectionItem | null>(null);

  return (
    <>
      <CollectionScreen
        theme={THEME}
        total={data?.total ?? totalEndings}
        foundCount={data?.unlockedCount ?? 0}
        items={data?.items ?? null}
        error={error}
        onRetry={reload}
        isFound={(item) => item.unlocked}
        renderCard={(item) => (
          <FoundCard
            key={item.id}
            label={item.title ?? ""}
            background="#160D29"
            onOpen={() => setOpened(item)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imagePath ?? ""}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />

            <span
              className="
                absolute left-2 top-2 rounded-md
                border-2 border-game-black
                px-1 text-[10px] font-black
                text-game-black
              "
              style={{ backgroundColor: TYPE_COLORS[item.type] }}
            >
              {ENDING_TYPE_LABELS[item.type]}
            </span>

            <span
              className="
                absolute inset-x-0 bottom-0
                flex min-h-[30%] items-center
                justify-center bg-[#100B25]/90
                px-2 pb-1.5 text-center text-[12px]
                font-black leading-tight text-white
              "
            >
              {item.title}
            </span>
          </FoundCard>
        )}
      />

      {opened && (
        <GameDialog
          title={opened.title ?? ""}
          onClose={() => setOpened(null)}
        >
          <div className="mt-3 aspect-[4/5] overflow-hidden rounded-2xl border-4 border-game-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={opened.imagePath ?? ""}
              alt={`${CHARACTER_NAMES[opened.stageId]}의 ${ENDING_TYPE_LABELS[opened.type]} 일러스트`}
              className="h-full w-full object-cover object-[50%_28%]"
            />
          </div>

          <p
            className="mt-3 text-sm font-black"
            style={{ color: TYPE_COLORS[opened.type] }}
          >
            {cardNumber(opened.collectionNumber)} ·{" "}
            {CHARACTER_NAMES[opened.stageId]} ·{" "}
            {ENDING_TYPE_LABELS[opened.type]}
          </p>

          <p className="mt-1.5 text-base font-bold leading-relaxed text-white/90">
            {opened.description}
          </p>

          {opened.achievementTitle && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg border-[3px] border-game-black bg-game-yellow px-3 py-1.5 text-sm font-black text-game-black">
              <Award size={18} strokeWidth={3} />
              칭호 「{opened.achievementTitle}」
            </p>
          )}

          <p className="mt-4 border-t border-white/20 pt-3 text-sm font-bold text-white/70">
            {opened.unlockedAt !== null &&
              `${formatDate(opened.unlockedAt)} 처음 봄 · `}
            모두 {opened.unlockCount}번 봄
          </p>
        </GameDialog>
      )}
    </>
  );
}
