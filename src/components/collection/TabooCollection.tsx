"use client";

import { useState } from "react";
import { Bomb } from "lucide-react";

import CollectionScreen, {
  FoundCard,
  formatDate,
  type CollectionTheme,
} from "@/components/collection/CollectionScreen";
import GameDialog from "@/components/common/GameDialog";
import { getStageById, totalTaboos } from "@/data/stages";
import { useApi } from "@/lib/client/api";
import {
  cardNumber,
  CHARACTER_NAMES,
  TABOO_LEVEL_COLORS,
  TABOO_LEVEL_LABELS,
} from "@/lib/game/labels";

import type {
  TabooCollectionItem,
  TabooCollectionResponse,
} from "@/lib/server/contracts";

/* ========================================
   최애뺏기! - 역린 도감
======================================== */

const THEME: CollectionTheme = {
  title: "역린 도감",
  subtitle: "TABOO COLLECTION",
  countLabel: "역린 발견",
  Icon: Bomb,
  iconColor: "#FF427F",
  barColor: "linear-gradient(90deg, #FF006E, #FFB800)",
  background:
    "linear-gradient(180deg, #FF245F 0%, #E00057 35%, #92003F 70%, #390020 100%)",
  cardBackground:
    "linear-gradient(145deg, #303054 0%, #17172F 50%, #101023 100%)",
  cardBorder: "#FF3978",
  cardText: "#FF83AC",
};

function Level({ item }: { item: TabooCollectionItem }) {
  if (!item.level) return null;

  return (
    <span
      className="rounded-md border-2 border-game-black px-1.5 text-[11px] font-black text-game-black"
      style={{ backgroundColor: TABOO_LEVEL_COLORS[item.level] }}
    >
      {TABOO_LEVEL_LABELS[item.level]}
    </span>
  );
}

export default function TabooCollection() {
  const { data, error, reload } = useApi<TabooCollectionResponse>(
    "/api/collection/taboos"
  );

  const [opened, setOpened] = useState<TabooCollectionItem | null>(null);

  return (
    <>
      <CollectionScreen
        theme={THEME}
        total={data?.total ?? totalTaboos}
        foundCount={data?.discoveredCount ?? 0}
        items={data?.items ?? null}
        error={error}
        onRetry={reload}
        isFound={(item) => item.discovered}
        renderCard={(item) => {
          const stage = getStageById(item.stageId)!;

          return (
            <FoundCard
              key={item.id}
              label={item.title ?? ""}
              background={`linear-gradient(160deg, #FFFFFF 0%, ${stage.themeColor} 45%, #100B25 100%)`}
              onOpen={() => setOpened(item)}
            >
              <span className="flex w-full items-center justify-between px-3 pt-2.5 font-mono text-[11px] font-black text-game-black">
                {cardNumber(item.collectionNumber)}
                <Level item={item} />
              </span>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={stage.chibiImage}
                alt=""
                loading="lazy"
                className="w-[72%]"
              />

              <span
                className="
                  flex min-h-[34%] w-full
                  items-center justify-center
                  bg-[#100B25]/90 px-2 pb-1.5
                  text-center text-[13px]
                  font-black leading-tight text-white
                "
              >
                {item.title}
              </span>
            </FoundCard>
          );
        }}
      />

      {opened && (
        <GameDialog
          title={opened.title ?? ""}
          onClose={() => setOpened(null)}
        >
          <div className="mt-3 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getStageById(opened.stageId)!.chibiImage}
              alt=""
              className="h-20 w-20 shrink-0"
            />

            <div className="min-w-0 font-black">
              <p className="flex items-center gap-2 text-sm text-[#FF83AC]">
                {cardNumber(opened.collectionNumber)}
                <Level item={opened} />
              </p>

              <p className="mt-1 text-base">
                {CHARACTER_NAMES[opened.stageId]}의 역린
              </p>
            </div>
          </div>

          <p className="mt-3 text-base font-bold leading-relaxed text-white/90">
            {opened.description}
          </p>

          <p className="mt-4 border-t border-white/20 pt-3 text-sm font-bold text-white/70">
            {opened.discoveredAt !== null &&
              `${formatDate(opened.discoveredAt)} 처음 발견 · `}
            모두 {opened.triggerCount}번 건드림
          </p>
        </GameDialog>
      )}
    </>
  );
}
