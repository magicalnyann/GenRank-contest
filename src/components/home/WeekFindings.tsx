import Link from "next/link";
import { ChevronDown, ExternalLink } from "lucide-react";

import { dayLabel, weekLabel } from "@/lib/genrank/format";
import { countOf } from "@/lib/korean";

import PageDirectory from "./PageDirectory";

import type { WeekFindings as Findings } from "@/lib/genrank/findings";

/* ========================================
   최애뺏기! - 이번 주 AI 답을 모두 세어 본 것

   순위표 한 줄에는 없고, AI 서비스마다의 답을 하나씩 세어야 보이는 사실.
   숫자마다 GenRank.com 의 그 질문 페이지를 붙인다.
======================================== */

const TILES = {
  all: "bg-white",
  current: "bg-game-rose text-white",
  target: "bg-game-mint",
} as const;

function Tile({
  color,
  count,
  label,
}: {
  color: keyof typeof TILES;
  count: number;
  label: string;
}) {
  return (
    <div
      className={`flex flex-col border-game-black px-2.5 py-2.5 [&:not(:last-child)]:border-r-[3px] ${TILES[color]}`}
    >
      {/* 읽는 순서는 이름 → 숫자, 보이는 순서는 숫자 → 이름 */}
      <dt className="order-2 mt-1 text-[13px] font-bold leading-tight">
        {label}
      </dt>
      <dd className="order-1 text-[28px] font-black leading-none tabular-nums">
        {count.toLocaleString("ko-KR")}
        <span className="text-base">건</span>
      </dd>
    </div>
  );
}

/* 먼저 펼쳐 두는 사실의 수. 나머지는 접어 둔다. */
const OPEN_COUNT = 3;

function Item({ item }: { item: Findings["items"][number] }) {
  /* 줄이 바뀌어도 화살표 그림이 마지막 낱말과 떨어지지 않게 묶는다. */
  const label = item.source?.label ?? "";
  const cut = label.lastIndexOf(" ") + 1;

  return (
    <li className="border-b-[3px] border-game-black py-3">
      <p className="text-base font-bold leading-relaxed">{item.text}</p>

      {/* 글자 줄 20px 에 위아래 10px 씩, 누르는 칸 높이가 40px 이다. */}
      {(item.source || item.stageId !== null) && (
        <p className="mt-1 flex flex-wrap gap-x-4 text-[13px] font-black leading-5">
          {item.source && (
            <a
              href={item.source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 underline underline-offset-4"
            >
              {label.slice(0, cut)}
              <span className="whitespace-nowrap">
                {label.slice(cut)}
                <ExternalLink
                  aria-hidden="true"
                  size={12}
                  strokeWidth={3}
                  className="ml-0.5 inline align-[-1px]"
                />
              </span>
            </a>
          )}

          {item.stageId !== null && (
            <Link
              href={`/stages/${item.stageId}`}
              prefetch={false}
              className="py-2.5 underline underline-offset-4"
            >
              이 대결의 답 모두 보기
            </Link>
          )}
        </p>
      )}
    </li>
  );
}

export default function WeekFindings({
  findings,
  titleClass,
}: {
  findings: Findings;
  titleClass: string;
}) {
  const counted = `이번 주 AI 답 ${findings.answers.toLocaleString("ko-KR")}건을 세어 봤습니다`;

  const shown = findings.items.slice(0, OPEN_COUNT);
  const folded = findings.items.slice(OPEN_COUNT);

  return (
    <section className="border-b-4 border-game-black bg-white px-4 py-10 text-game-black">
      <div className="mx-auto max-w-3xl">
        {/* 순위표와 가장 어긋난 답을 제목으로 올린다. 그런 답이 없는 주에는 센 수가 제목이다.
            글이 조각나지 않게 한 문장을 한 덩어리로 넣는다. */}
        <h2 className={titleClass}>{findings.headline ?? counted}</h2>

        <p className="mt-2 text-[15px] font-bold leading-relaxed">
          {`${findings.headline ? `${counted}. ` : ""}AI ${findings.services}곳이 질문 ${findings.duels}개에 ${dayLabel(findings.fromWeek)} 주부터 ${dayLabel(findings.toWeek)} 주까지 내놓은 답입니다. 순위표 한 줄에는 없고, 답을 하나씩 세어야 보이는 것들입니다.`}
        </p>

        <dl className="mt-5 grid grid-cols-3 overflow-hidden rounded-2xl border-4 border-game-black shadow-[0_5px_0_#100b19]">
          <Tile color="all" count={findings.answers} label="AI가 한 답" />
          <Tile
            color="current"
            count={findings.currentMentions}
            label="상대의 최애가 나온 답"
          />
          <Tile
            color="target"
            count={findings.targetMentions}
            label="내가 권할 브랜드가 나온 답"
          />
        </dl>

        <ol className="mt-6 border-t-4 border-game-black">
          {shown.map((item) => (
            <Item key={item.key} item={item} />
          ))}
        </ol>

        {folded.length > 0 && (
          <details className="group border-b-[3px] border-game-black">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-base font-black [&::-webkit-details-marker]:hidden">
              찾은 것 {countOf(folded.length, "가지")} 더 보기
              <ChevronDown
                aria-hidden="true"
                size={22}
                strokeWidth={3.5}
                className="shrink-0 transition-transform group-open:rotate-180"
              />
            </summary>

            <ol className="border-t-[3px] border-game-black [&>li:last-child]:border-b-0">
              {folded.map((item) => (
                <Item key={item.key} item={item} />
              ))}
            </ol>
          </details>
        )}

        <p className="mt-3 text-[13px] font-bold leading-snug">
          {`${weekLabel(findings.weekStart)} · 출처 GenRank.com. 횟수와 순서는 GenRank.com이 집계한 그대로이고, 까닭은 짐작해 적지 않았습니다.`}
        </p>

        <PageDirectory />
      </div>
    </section>
  );
}
