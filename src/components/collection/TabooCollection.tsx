"use client";

import { useState } from "react";
import { SOCIAL_ACHIEVEMENTS } from "@/data/taboos/player";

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
    /* 사회생활 성적표 */

  const totalTriggerCount = items.reduce(
    (sum, item) => sum + (item.triggerCount ?? 0),
    0
  );

  const achievementCount = SOCIAL_ACHIEVEMENTS.filter(
    (achievement) =>
      (achievement.category === "trigger"
        ? totalTriggerCount
        : discoveredCount) >= achievement.target
  ).length;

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
                    onOpen={() => {
                      setOpened(item);

                      /* STAGE 05 — 내 사랑 뚱냥이 열람 기록 */

                      if (item.id === "S05_T07") {
                        void fetch("/api/collection/taboos", {
                          method: "POST",
                          headers: {
                            "Content-Type": "application/json",
                          },
                          body: JSON.stringify({
                            action: "catView",
                          }),
                          keepalive: true,
                        })
                          .then((response) => {
                            if (!response.ok) {
                              console.warn(
                                "뚱냥이 열람 기록 실패",
                                response.status
                              );
                            }
                          })
                          .catch(() => {
                            console.warn("뚱냥이 열람 기록 실패");
                          });
                      }
                    }}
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
            {/* ========================================
          사회생활 성적표
      ======================================== */}

      <section className="mt-12 pb-10">
        <h2 className="mb-2 flex items-baseline justify-between gap-3 px-1 text-xl font-black">
          사회생활 성적표

          <span className="shrink-0 text-base tabular-nums">
            {achievementCount}/{SOCIAL_ACHIEVEMENTS.length}
          </span>
        </h2>

        <div className="space-y-3">
          {SOCIAL_ACHIEVEMENTS.map((achievement) => {
            const special =
              achievement.category === "trigger";

            const current = special
              ? totalTriggerCount
              : discoveredCount;

            const unlocked =
              current >= achievement.target;

            const percentage = Math.min(
              100,
              (current / achievement.target) * 100
            );

            return (
              <div
                key={achievement.id}
                className="relative overflow-hidden rounded-2xl border-[3px] p-4 transition-transform duration-150 active:scale-[0.97]"
                style={{
                  background: special
                    ? "linear-gradient(135deg,#391438,#17112E)"
                    : "linear-gradient(135deg,#252044,#151126)",

                  borderColor: unlocked
                    ? achievement.color
                    : "#100D24",

                  boxShadow: unlocked
                    ? `0 5px 0 #100D24, 0 0 14px ${achievement.color}55`
                    : "0 5px 0 #100D24",
                }}
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-[0.06]"
                  style={{
                    backgroundImage:
                      "radial-gradient(white 1px, transparent 1px)",
                    backgroundSize: "7px 7px",
                  }}
                />

                <div className="relative flex items-center gap-3">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-black/30 text-3xl"
                    style={{
                      filter: unlocked
                        ? "none"
                        : "grayscale(100%)",
                    }}
                  >
                    {achievement.icon}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <h3
                        className="text-base font-black"
                        style={{
                          color: unlocked
                            ? achievement.color
                            : "#FFFFFF",
                        }}
                      >
                        {achievement.title}
                      </h3>

                      <span className="shrink-0 text-xs font-black text-yellow-300">
                        {unlocked ? "달성!" : "🔒"}
                      </span>
                    </div>

                    <p className="mt-1 text-xs font-bold text-white/70">
                      {achievement.description}
                    </p>

                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-3 flex-1 overflow-hidden rounded-full border-2 border-black bg-[#403957]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${percentage}%`,
                            backgroundColor:
                              achievement.color,
                          }}
                        />
                      </div>

                      <span className="shrink-0 text-xs font-black text-white">
                        {Math.min(
                          current,
                          achievement.target
                        )}
                        /{achievement.target}
                      </span>
                    </div>
                  </div>
                </div>

                {special && (
                  <div className="relative mt-3 border-t border-white/20 pt-3 text-center text-sm font-black text-yellow-300">
                    {unlocked
                      ? "👑 업적 달성!"
                      : "🔒 비밀 엔딩 해금 조건"}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
      
      {opened && <TabooDialog item={opened} onClose={() => setOpened(null)} />}
        
        
    </div>
  );
}
