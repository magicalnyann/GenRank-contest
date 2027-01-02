"use client";

import { CalendarPlus, ChevronRight } from "lucide-react";
import Link from "next/link";

import { buttonStyle } from "@/components/common/buttonStyle";
import { NewTag, TabooLevelTag } from "@/components/common/Tags";
import AllyAnswer from "@/components/duel/AllyAnswer";
import Caption from "@/components/duel/Caption";
import { Section } from "@/components/duel/PageParts";
import { QuestionSource, RuleNote } from "@/components/duel/SourceLine";
import SpeechBubble from "@/components/duel/SpeechBubble";
import { assetUrl } from "@/lib/assetUrl";
import { useApi } from "@/lib/client/api";
import { cardImagePath, tabooImagePath } from "@/lib/game/collectionArt";
import {
  CHARACTER_NAMES,
  formatDuration,
  formatRate,
  MIN_PLAYS_FOR_RATE,
  QUIZ_CATEGORY_LABELS,
} from "@/lib/game/labels";
import {
  answersToCompare,
  isWin,
  reasonsTitle,
  retryTips,
} from "@/lib/game/resultStory";
import { startBonusReasons } from "@/lib/game/weekStory";
import { nthOf, withJosa } from "@/lib/korean";

import type { ReactNode } from "react";
import type { GameResultResponse, StatsResponse } from "@/lib/server/contracts";
import type { Stage } from "@/types/game";

/* ========================================
   최애뺏기! - 끝난 판 돌아보기
======================================== */

interface Props {
  result: GameResultResponse;
  stage: Stage;
}

/* ========================================
   마지막 장면
======================================== */

export function LastScene({ result, stage }: Props) {
  return (
    <section
      aria-label="마지막 장면"
      className="border-b-4 border-game-black bg-game-navy px-4 py-7 [--focus:var(--game-mint)]"
    >
      <div className="mx-auto max-w-3xl space-y-4">
        <SpeechBubble speaker="opponent" name={CHARACTER_NAMES[stage.id]}>
          <p className="whitespace-pre-wrap break-words text-base font-bold leading-relaxed">
            {result.npcMessage}
          </p>
        </SpeechBubble>

        {result.narration.length > 0 && (
          <Caption className="mr-6 space-y-1.5 !font-bold leading-relaxed">
            {result.narration.map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </Caption>
        )}
      </div>
    </section>
  );
}

/* ========================================
   내 말과 AI 들의 이유
======================================== */

export function Reasons({ result, stage }: Props) {
  const { bestLine, verdict, matchup, usedAllies, endingType } = result;
  const sameService = verdict?.sameService ?? null;
  const answers = matchup
    ? answersToCompare(matchup, usedAllies, sameService)
    : [];
  const name = CHARACTER_NAMES[stage.id];

  return (
    <Section title={reasonsTitle(result)}>
      {bestLine && (
        <SpeechBubble
          speaker="me"
          name="나"
          className="ml-6"
          aside={
            <span className="rounded-lg border-[3px] border-game-black bg-game-mint px-2 py-0.5 text-sm font-black tabular-nums">
              설득력 +{bestLine.points}
            </span>
          }
        >
          <p className="break-words text-base font-bold leading-relaxed">
            {bestLine.message}
          </p>

          <p className="mt-2 border-t-2 border-game-black/15 pt-2 text-xs font-bold text-game-black/75">
            {nthOf(bestLine.turn)} 대화. 이번 판에서 설득력을 가장 많이 올린
            말입니다.
          </p>
        </SpeechBubble>
      )}

      {verdict && (
        <Caption className="mt-4">
          <p className="text-[13px] font-bold">
            {isWin(endingType)
              ? `${name}의 마음을 움직인 이유`
              : `${name}에게 가장 가까이 갔던 이유`}
          </p>

          <p className="mt-0.5 text-lg leading-snug">{verdict.turningPoint}</p>
        </Caption>
      )}

      {matchup && (
        <>
          <h3 className="mt-8 text-xl font-black leading-tight">
            같은 고민에 AI들은 이렇게 답했습니다
          </h3>

          {answers.length > 0 ? (
            <>
              {verdict && verdict.sameAsAI !== null && (
                <p className="mt-1.5 text-[15px] font-bold leading-relaxed">
                  {sameService
                    ? `${sameService}도 같은 이유를 들었습니다.`
                    : "내 이유는 아래 답변 어디에도 없습니다."}
                </p>
              )}

              <ul className="mt-4 space-y-5">
                {answers.map((ally) => (
                  <li key={ally.modelId}>
                    <AllyAnswer
                      ally={ally}
                      aside={
                        ally.label === sameService ? (
                          <NewTag>나와 같은 이유</NewTag>
                        ) : (
                          usedAllies.some(
                            (item) => item.modelId === ally.modelId
                          ) && <NewTag>이번 판에 내민 답변</NewTag>
                        )
                      }
                    />
                  </li>
                ))}
              </ul>

              <QuestionSource matchup={matchup} className="mt-4" />

              {verdict && verdict.sameAsAI !== null && (
                <p className="mt-1.5 text-xs font-bold leading-snug">
                  위에 옮긴 부분만 놓고 이 게임의 AI가 견준 결과입니다. 전체
                  답변은 질문 링크에서 볼 수 있습니다.
                </p>
              )}
            </>
          ) : (
            <>
              <p className="mt-1.5 text-[15px] font-bold leading-relaxed">
                {matchup.fact.headline ||
                  "이번 주에는 옮겨 올 답변이 없습니다."}
              </p>

              <QuestionSource matchup={matchup} className="mt-3" />
            </>
          )}
        </>
      )}
    </Section>
  );
}

/* ========================================
   설득력이 모인 과정
======================================== */

function Row({
  label,
  value,
  swatch,
  children,
}: {
  label: string;
  value: ReactNode;

  /* 막대에서 이 줄에 해당하는 색 */
  swatch?: string;

  children?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b-2 border-game-black/15 py-2.5">
      <dt className="min-w-0 text-base font-black leading-snug">
        {swatch && (
          <span
            aria-hidden="true"
            className={`mr-2 inline-block h-3.5 w-3.5 border-2 border-game-black align-[-1px] ${swatch}`}
          />
        )}
        {label}
        {children && (
          <span className="mt-0.5 block text-[13px] font-bold leading-snug text-game-black/75">
            {children}
          </span>
        )}
      </dt>

      <dd className="shrink-0 text-lg font-black leading-snug tabular-nums">
        {value}
      </dd>
    </div>
  );
}

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

const SWATCHES = {
  start: "bg-game-yellow",
  words: "bg-game-black",
  allies: "bg-game-mint",
} as const;

export function Breakdown({ result, stage }: Props) {
  const { breakdown, finalPersuasion, matchup, usedAllies } = result;

  /* 읽지 못하면 그 줄만 빠진다. */
  const { data: stats } = useApi<StatsResponse>("/api/stats");
  const record = stats?.stages.find((item) => item.stageId === stage.id);

  const reasons = matchup ? startBonusReasons(matchup) : [];

  /* 깎인 점수가 더 크면 부분을 쌓을 수 없으므로 합계만 칠한다. */
  const parts =
    breakdown.words >= 0
      ? (["start", "words", "allies"] as const).map((key) => ({
          key,
          size: breakdown[key],
        }))
      : [{ key: "words" as const, size: finalPersuasion }];

  return (
    <Section title={`설득력 ${finalPersuasion}%까지 온 길`}>
      <div
        aria-hidden="true"
        className="flex h-10 overflow-hidden rounded-lg border-[3px] border-game-black bg-[#E5E1EC]"
      >
        {parts.map(
          ({ key, size }) =>
            size > 0 && (
              <span
                key={key}
                className={`border-r-[3px] border-game-black ${SWATCHES[key]}`}
                style={{ width: `${size}%` }}
              />
            )
        )}
      </div>

      <dl className="mt-3">
        <Row
          label="시작할 때"
          value={signed(breakdown.start)}
          swatch={SWATCHES.start}
        >
          {reasons.length > 0
            ? reasons.map((item) => `${item.text} +${item.points}`).join(", ")
            : "이번 주 순위에서 받은 점수가 없습니다"}
        </Row>

        <Row
          label="내 말"
          value={signed(breakdown.words)}
          swatch={SWATCHES.words}
        >
          역린과 반박으로 깎인 점수까지 더한 값입니다
        </Row>

        <Row
          label="AI 지원군"
          value={signed(breakdown.allies)}
          swatch={SWATCHES.allies}
        >
          {usedAllies.length > 0
            ? usedAllies
                .map((item) => {
                  const ally = matchup?.allies.find(
                    (candidate) => candidate.modelId === item.modelId
                  );

                  return `${ally?.label ?? "AI"} +${item.points}`;
                })
                .join(", ")
            : "한 곳도 부르지 않았습니다"}
        </Row>

        <Row
          label="쓴 대화"
          value={`${result.turnsUsed}번 / ${result.maxTurns}번`}
        />

        <Row label="걸린 시간" value={formatDuration(result.durationMs)} />

        <Row
          label="랭킹 점수"
          value={
            result.score === null
              ? "기록 없음"
              : `${result.score.toLocaleString("ko-KR")}점`
          }
        >
          {result.score === null
            ? "이기면 남긴 대화만큼 점수를 받습니다"
            : "적게 말하고 이길수록 높습니다"}
        </Row>

        {record &&
          record.clearRate !== null &&
          record.plays >= MIN_PLAYS_FOR_RATE && (
            <Row label="이 상대의 성공률" value={formatRate(record.clearRate)}>
              지금까지 끝난 {record.plays.toLocaleString("ko-KR")}판에서
            </Row>
          )}
      </dl>

      <RuleNote className="mt-3" />
    </Section>
  );
}

/* ========================================
   다음 판에 해 볼 것
======================================== */

export function RetryTips({ result }: Pick<Props, "result">) {
  const tips = isWin(result.endingType) ? [] : retryTips(result);

  if (tips.length === 0) return null;

  return (
    <Section title="다음 판에는 이렇게">
      <ul className="space-y-3">
        {tips.map((tip) => (
          <li key={tip}>
            <Caption>{tip}</Caption>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/* ========================================
   이번 판에서 알아낸 것
======================================== */

export function Findings({ result }: Pick<Props, "result">) {
  const { clues, taboos, quiz } = result;

  if (clues.found.length === 0 && taboos.length === 0 && !quiz) return null;

  return (
    <Section title="이번 판에서 드러난 것">
      <ul className="border-t-4 border-game-black">
        {clues.found.map((clue) => (
          <li key={clue.id} className="border-b-[3px] border-game-black py-3">
            <p className="text-[13px] font-black">속사정</p>

            <p className="mt-0.5 text-lg font-black leading-snug">
              {clue.title}
            </p>

            <p className="mt-0.5 text-[15px] font-bold leading-relaxed">
              {clue.description}
            </p>
          </li>
        ))}

        {taboos.map((taboo) => (
          <li
            key={taboo.id}
            className="flex gap-3 border-b-[3px] border-game-black py-3"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetUrl(cardImagePath(tabooImagePath(taboo.id)))}
              alt=""
              width={400}
              height={600}
              loading="lazy"
              className="aspect-[2/3] w-24 shrink-0 self-start rounded-lg border-[3px] border-game-black object-cover"
            />

            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-1.5 text-[13px] font-black">
                역린 <TabooLevelTag level={taboo.level} />
                {taboo.isNew && <NewTag>처음 발견</NewTag>}
              </p>

              <p className="mt-1 text-lg font-black leading-snug">
                {taboo.title}
              </p>

              <p className="mt-0.5 text-[15px] font-bold leading-relaxed">
                {taboo.description}
              </p>
            </div>
          </li>
        ))}

        {quiz && (
          <li className="border-b-[3px] border-game-black py-3">
            <p className="text-[13px] font-black">역린 퀴즈</p>

            <p className="mt-0.5 text-lg font-black leading-snug">
              {QUIZ_CATEGORY_LABELS[quiz.category]} {quiz.totalCount}문제 중{" "}
              {quiz.correctCount}문제 정답
            </p>
          </li>
        )}
      </ul>
    </Section>
  );
}

/* ========================================
   다른 화면으로
======================================== */

export function MoreLinks({ result, stage }: Props) {
  const links: Array<[href: string, label: string]> = [
    ...(stage.isHidden
      ? []
      : ([
          [
            `/stages/${stage.id}`,
            `AI마다 ${withJosa(stage.targetBrand, "을/를")} 뭐라고 했나`,
          ],
        ] as Array<[string, string]>)),
    [`/ranking?stage=${stage.id}`, "이 상대를 이긴 사람들"],
    ["/collection/endings", "지금까지 본 엔딩"],
    ...(result.taboos.length > 0
      ? ([["/collection/taboos", "지금까지 밟은 역린"]] as Array<
          [string, string]
        >)
      : []),
    ["/stages", "다른 스테이지 선택"],
  ];

  return (
    <Section title="더 보기">
      {/* 새 순위가 나오면 같은 상대도 다른 판이 된다. 그날 다시 오게 한다.
          결과는 나중에 다시 열어 볼 수 있으므로 지나간 날짜가 될 수 있는 날짜는 적지 않는다. */}
      {result.matchup && !stage.isHidden && (
        <div className="mb-5 rounded-2xl border-4 border-game-black bg-game-mint p-3.5 shadow-[0_5px_0_#100b19]">
          <p className="text-base font-black leading-snug">
            일요일마다 새 순위가 나옵니다
          </p>

          <p className="mt-1 text-[15px] font-bold leading-relaxed">
            새 순위에 맞춰 {CHARACTER_NAMES[stage.id]}의 첫마디와 시작
            설득력, 부를 수 있는 AI가 다시 정해집니다.
          </p>

          <a
            href="/reminder.ics"
            className={`${buttonStyle("white", "small")} mt-3`}
          >
            <CalendarPlus aria-hidden="true" size={16} strokeWidth={3} />
            일요일 알림을 캘린더에 넣기
          </a>
        </div>
      )}

      <ul className="border-t-4 border-game-black">
        {links.map(([href, label]) => (
          <li key={href} className="border-b-[3px] border-game-black">
            <Link
              href={href}
              prefetch={false}
              className="flex min-h-14 items-center justify-between gap-3 px-1 text-base font-black"
            >
              {label}
              <ChevronRight
                aria-hidden="true"
                size={22}
                strokeWidth={3.5}
                className="shrink-0"
              />
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
