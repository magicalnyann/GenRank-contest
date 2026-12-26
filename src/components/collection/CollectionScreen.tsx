"use client";

import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { LoaderCircle, LockKeyhole, type LucideIcon } from "lucide-react";

import { BackLink, SoundButton } from "@/components/common/IconButtons";
import { getStageById } from "@/data/stages";
import { cardNumber, stageLabel } from "@/lib/game/labels";

import type { ApiError } from "@/lib/client/api";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 도감 공통 화면

   역린 도감과 엔딩 도감이 함께 쓴다.
======================================== */

export interface CollectionTheme {
  title: string;
  subtitle: string;

  /* 진행률 상자 */
  countLabel: string;
  Icon: LucideIcon;
  iconColor: string;
  barColor: string;

  background: string;

  /* 잠긴 카드 */
  cardBackground: string;
  cardBorder: string;
  cardText: string;
}

interface CollectionItem {
  id: string;
  collectionNumber: number;
  stageId: StageId;
}

export default function CollectionScreen<Item extends CollectionItem>({
  theme,
  total,
  foundCount,
  items,
  error,
  onRetry,
  isFound,
  renderCard,
}: {
  theme: CollectionTheme;
  total: number;
  foundCount: number;

  /* 불러오는 중이면 null */
  items: Item[] | null;

  error: ApiError | null;
  onRetry: () => void;

  isFound: (item: Item) => boolean;

  /* 찾은 카드 */
  renderCard: (item: Item) => ReactNode;
}) {
  const progress = total > 0 ? (foundCount / total) * 100 : 0;

  const stageIds = [...new Set((items ?? []).map((item) => item.stageId))].sort(
    (a, b) => a - b
  );

  return (
    <main
      className="
        game-safe-area relative mx-auto
        flex h-dvh w-full max-w-[480px]
        flex-col overflow-hidden
      "
      style={{ background: theme.background }}
    >
      {/* 방사형 배경 */}

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "repeating-conic-gradient(from 0deg at 50% 20%, #ffffff14 0deg 5deg, transparent 5deg 15deg)",
        }}
      />

      {/* 도트 패턴 */}

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(#ffffff30 1.5px, transparent 1.5px)",
          backgroundSize: "14px 14px",
        }}
      />

      {/* ====================================
          상단 고정 헤더
      ==================================== */}

      <header className="relative z-20 shrink-0 px-4 pb-3 pt-4">
        <div className="flex items-center justify-between">
          <BackLink href="/stages" label="스테이지 선택으로 돌아가기" />

          <div className="flex flex-col items-center">
            <h1
              className="
                text-[clamp(24px,7vw,34px)]
                font-black tracking-tight text-white
              "
              style={{
                textShadow:
                  "3px 3px 0 #100b19, -2px -2px 0 #100b19, 2px -2px 0 #100b19, -2px 2px 0 #100b19",
              }}
            >
              {theme.title}
            </h1>

            <span
              className="
                text-[11px] font-black italic
                tracking-widest text-yellow-300
              "
              style={{ textShadow: "2px 2px 0 #100b19" }}
            >
              {theme.subtitle}
            </span>
          </div>

          <SoundButton />
        </div>

        {/* 수집 진행도 */}

        <div
          className="
            mt-5 rounded-xl border-4
            border-[#100b19] bg-[#16102D]
            p-3 shadow-[0_5px_0_#100b19]
          "
        >
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <theme.Icon
                size={23}
                color={theme.iconColor}
                strokeWidth={2.5}
              />

              <span className="text-base font-black text-white">
                {theme.countLabel}
              </span>
            </div>

            <p className="font-black text-white">
              <span className="text-xl text-yellow-300">{foundCount}</span> /{" "}
              {total}
            </p>
          </div>

          <div
            role="progressbar"
            aria-label={`${theme.title} 수집 진행률`}
            aria-valuenow={foundCount}
            aria-valuemin={0}
            aria-valuemax={total}
            className="
              h-4 overflow-hidden rounded-sm
              border-2 border-black bg-[#3A3356]
            "
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5 }}
              className="h-full"
              style={{ background: theme.barColor }}
            />
          </div>
        </div>
      </header>

      {/* ====================================
          스테이지별 카드 목록
      ==================================== */}

      <div
        className="
          relative z-10 min-h-0 flex-1
          overflow-y-auto overscroll-contain
          px-4 pb-8 pt-2
        "
      >
        {error ? (
          <div className="mt-10 flex flex-col items-center gap-4 text-center">
            <p className="font-black text-white">{error.message}</p>

            <button
              type="button"
              onClick={onRetry}
              className="
                game-button rounded-xl border-4
                border-game-black bg-[#00E5FF]
                px-5 py-3 font-black text-game-black
              "
            >
              다시 불러오기
            </button>
          </div>
        ) : items === null ? (
          <LoaderCircle
            size={40}
            role="status"
            aria-label="도감 불러오는 중"
            className="mx-auto mt-14 animate-spin text-white"
          />
        ) : (
          stageIds.map((stageId) => {
            const stage = getStageById(stageId);

            const cards = items
              .filter((item) => item.stageId === stageId)
              .sort((a, b) => a.collectionNumber - b.collectionNumber);

            const found = cards.filter(isFound).length;

            /* 히든 스테이지는 카드를 하나라도 찾기 전까지 이름을 숨긴다. */
            const isSecret = stage?.isHidden && found === 0;

            return (
              <section key={stageId} className="mt-4 first:mt-0">
                <h2
                  className="
                    mb-2 flex items-baseline
                    justify-between gap-2
                    font-black text-white
                  "
                  style={{ textShadow: "1px 2px 0 #100b19" }}
                >
                  <span className="min-w-0 truncate text-base">
                    <span className="mr-1.5 text-sm italic text-yellow-300">
                      {stage?.isHidden ? "HIDDEN" : stageLabel(stageId)}
                    </span>
                    {isSecret ? "???" : stage?.title}
                  </span>

                  <span className="shrink-0 text-sm">
                    {found}/{cards.length}
                  </span>
                </h2>

                <div className="grid grid-cols-3 gap-3">
                  {cards.map((item) =>
                    isFound(item) ? (
                      renderCard(item)
                    ) : (
                      <LockedCard
                        key={item.id}
                        number={item.collectionNumber}
                        theme={theme}
                      />
                    )
                  )}
                </div>
              </section>
            );
          })
        )}
      </div>
    </main>
  );
}

/* ========================================
   잠긴 카드. 누르면 흔들린다.
======================================== */

function LockedCard({
  number,
  theme,
}: {
  number: number;
  theme: CollectionTheme;
}) {
  const [shaking, setShaking] = useState(false);

  return (
    <motion.button
      type="button"
      aria-label={`아직 찾지 못한 카드 ${number}번`}
      onClick={() => setShaking(true)}
      animate={{ x: shaking ? [0, -5, 5, -4, 4, 0] : 0 }}
      transition={{ duration: 0.3 }}
      onAnimationComplete={() => setShaking(false)}
      className="
        relative flex aspect-[2/3] w-full
        flex-col items-center justify-between
        overflow-hidden rounded-xl
        border-[3px] border-[#100b19]
        px-2 py-3
        shadow-[0_5px_0_#100b19]
      "
      style={{ background: theme.cardBackground }}
    >
      {/* 내부 테두리 */}

      <span
        className="pointer-events-none absolute inset-1 rounded-lg border-2"
        style={{ borderColor: theme.cardBorder }}
      />

      {/* 카드 체크 패턴 */}

      <span
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "repeating-conic-gradient(#ffffff08 0% 25%, transparent 0% 50%)",
          backgroundSize: "16px 16px",
        }}
      />

      <span
        className="relative z-10 font-mono text-xs font-black"
        style={{ color: theme.cardText }}
      >
        {cardNumber(number)}
      </span>

      <LockKeyhole
        size={34}
        strokeWidth={2.5}
        className="relative z-10 text-[#AFA5CC] drop-shadow-[0_3px_0_#100b19]"
      />

      <span
        className="relative z-10 text-lg font-black tracking-widest text-white"
        style={{ textShadow: "2px 2px 0 #000000" }}
      >
        ???
      </span>
    </motion.button>
  );
}

/* ========================================
   찾은 카드의 틀
======================================== */

export function FoundCard({
  label,
  background,
  onOpen,
  children,
}: {
  label: string;
  background: string;
  onOpen: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={`${label} 자세히 보기`}
      onClick={onOpen}
      className="
        game-button relative flex aspect-[2/3] w-full
        flex-col items-center justify-between
        overflow-hidden rounded-xl
        border-[3px] border-[#100b19]
        shadow-[0_5px_0_#100b19]
        outline-2 -outline-offset-[7px] outline-white/90
      "
      style={{ background }}
    >
      {children}
    </button>
  );
}

/* 2026. 12. 26. */
export function formatDate(time: number): string {
  return new Date(time).toLocaleDateString("ko-KR");
}
