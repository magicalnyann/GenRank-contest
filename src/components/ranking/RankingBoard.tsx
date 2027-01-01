"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import { getStageById, stages } from "@/data/stages";
import { useApi } from "@/lib/client/api";
import { CHARACTER_NAMES, formatDuration } from "@/lib/game/labels";
import { withJosa } from "@/lib/korean";

import type { RankingEntry, RankingResponse } from "@/lib/server/contracts";
import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 랭킹 표

   처음에는 서버가 담아 준 전체 랭킹을 보여 주고,
   화면이 열리면 새로 받아 내 기록을 표시한다.
   /ranking?stage=5 로 열면 그 상대의 표가 먼저 나온다.
======================================== */

/* 전체 랭킹은 0 */
type Tab = 0 | StageId;

const TABS: Tab[] = [0, ...stages.map((stage) => stage.id)];

const noSubscription = () => () => {};

function tabFromAddress(): Tab {
  const value = new URLSearchParams(window.location.search).get("stage");

  return getStageById(Number(value))?.id ?? 0;
}

/* 이름을 미리 알려 주지 않는 상대가 있다. */
function tabLabel(tab: Tab): string {
  if (tab === 0) return "전체";

  return getStageById(tab)?.isHidden ? "숨은 상대" : CHARACTER_NAMES[tab];
}

/* 이름 아래에 적는 기록 */
function recordOf(entry: RankingEntry, tab: Tab): string {
  if (tab !== 0) {
    return `대화 ${entry.turnsUsed}번, ${formatDuration(entry.durationMs)}`;
  }

  const count = `${entry.clearedCount}명을 이김`;

  return entry.title ? `${entry.title}, ${count}` : count;
}

function Row({ entry, tab }: { entry: RankingEntry; tab: Tab }) {
  return (
    <li
      className={`
        flex items-center gap-3 border-b-[3px] border-game-black px-3 py-2.5
        ${entry.isMe ? "bg-game-mint" : entry.rank === 1 ? "bg-game-yellow" : ""}
      `}
    >
      <span
        className={`w-12 shrink-0 whitespace-nowrap text-center font-black leading-none tabular-nums ${entry.rank <= 3 ? "text-[32px]" : "text-xl"}`}
      >
        {entry.rank}
        <small className="text-[13px]">위</small>
      </span>

      <div className="min-w-0 flex-1">
        <p className="break-words text-base font-black leading-snug">
          {entry.name}
          {entry.isMe && " (나)"}
        </p>

        <p className="text-[13px] font-bold leading-snug">
          {recordOf(entry, tab)}
        </p>
      </div>

      <span className="shrink-0 text-lg font-black tabular-nums">
        {entry.score.toLocaleString("ko-KR")}점
      </span>
    </li>
  );
}

export default function RankingBoard({
  initial,
}: {
  /* 서버가 담아 준 전체 랭킹. 읽지 못했으면 null */
  initial: RankingResponse | null;
}) {
  /* 서버는 주소의 ?stage= 를 모른 채 전체 랭킹을 그린다. */
  const addressed = useSyncExternalStore(
    noSubscription,
    tabFromAddress,
    () => 0 as Tab
  );

  const [picked, setPicked] = useState<Tab | null>(null);
  const tab = picked ?? addressed;

  const { data, error, reload } = useApi<RankingResponse>(
    tab === 0
      ? "/api/ranking?limit=100"
      : `/api/ranking?stageId=${tab}&limit=100`
  );

  const shown = data ?? (tab === 0 ? initial : null);

  const tabRef = useRef<HTMLButtonElement>(null);

  /* 고른 탭이 가려져 있으면 보이는 곳으로 옮긴다. */
  useEffect(() => {
    tabRef.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [tab]);

  /* 새로고침하거나 주소를 복사해도 같은 탭이 열린다. */
  const handleSelect = (next: Tab) => {
    setPicked(next);

    window.history.replaceState(
      null,
      "",
      next === 0 ? "/ranking" : `/ranking?stage=${next}`
    );
  };

  const opponent = tab === 0 ? null : tabLabel(tab);

  /* 숨은 상대는 여는 방법이 따로 있으므로 고르는 화면으로 보낸다. */
  const challenge =
    tab !== 0 && !getStageById(tab)?.isHidden ? `/play/${tab}` : "/stages";

  return (
    <div className="mx-auto max-w-3xl px-3 pt-5">
      <div
        role="group"
        aria-label="랭킹 종류"
        className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-3 [scrollbar-width:none]"
      >
        {TABS.map((id) => (
          <button
            key={id}
            ref={id === tab ? tabRef : undefined}
            type="button"
            aria-pressed={id === tab}
            onClick={() => handleSelect(id)}
            className={`${buttonStyle("white", "small")}
                      pixel-nav-button
                      shrink-0 whitespace-nowrap
                      ${id === tab ? "is-active" : ""}
                      `}
          >
            {tabLabel(id)}
          </button>
        ))}
      </div>

      {/* 내 기록 */}

      {data && data.entries.length > 0 && (
        <p className="mt-2 rounded-xl border-4 border-game-black bg-game-mint px-4 py-3 text-base font-black leading-snug">
          {data.me
            ? `내 기록은 ${data.totalPlayers.toLocaleString("ko-KR")}명 가운데 ${data.me.rank}위, ${data.me.score.toLocaleString("ko-KR")}점입니다.`
            : opponent
              ? `아직 ${withJosa(opponent, "을/를")} 이긴 기록이 없습니다. 이기면 여기에 오릅니다.`
              : "아직 이긴 기록이 없습니다. 한 명만 이겨도 여기에 오릅니다."}
        </p>
      )}

      {/* 순위 */}

      {shown && shown.entries.length > 0 ? (
        <ol className="mt-4 border-t-4 border-game-black">
          {shown.entries.map((entry) => (
            <Row key={entry.rank} entry={entry} tab={tab} />
          ))}
        </ol>
      ) : shown ? (
        <p className="mt-6 px-1 text-lg font-black leading-snug">
          {opponent
            ? `${withJosa(opponent, "을/를")} 이긴 사람이 아직 없습니다. 첫 자리가 비어 있습니다.`
            : "아직 이긴 사람이 없습니다. 첫 자리가 비어 있습니다."}
        </p>
      ) : error ? (
        <div className="mt-6 px-1">
          <p className="text-lg font-black leading-snug">
            순위를 불러오지 못했습니다
          </p>

          <p className="mt-1 text-base font-bold">{error.message}</p>

          <button
            type="button"
            onClick={reload}
            className={`${buttonStyle("white")} mt-3`}
          >
            다시 불러오기
          </button>
        </div>
      ) : (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 px-1 text-lg font-black"
        >
          <LoaderCircle
            aria-hidden="true"
            size={22}
            strokeWidth={3}
            className="animate-spin"
          />
          순위를 불러오는 중입니다
        </p>
      )}

      <Link
        href={challenge}
        prefetch={false}
        className={`${buttonStyle("yellow", "large")} pixel-nav-button is-active mt-6 w-full`}
      >
        {challenge === "/stages" ? "스테이지 선택" : `${opponent}에게 도전`}
      </Link>
    </div>
  );
}
