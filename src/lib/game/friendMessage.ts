import { weekLabel } from "@/lib/genrank/format";
import { withJosa } from "@/lib/korean";

import { CHARACTER_NAMES } from "./labels";
import { answerSummary } from "./testimony";

import type { Ally } from "./allies";
import type { Matchup } from "@/lib/genrank/matchup";
import type { GameResultResponse } from "@/lib/server/contracts";
import type { Stage } from "@/types/game";

/* ========================================
   최애뺏기! - 말다툼하던 친구에게 보낼 글

   게임에서 통한 말과, 같은 질문에 AI 가 실제로 한 답을 한데 묶는다.
   순위와 답변은 GenRank.com 이 측정한 그대로 옮기고 원래 페이지 주소를 붙인다.
   히든 스테이지는 상대와 브랜드를 알리지 않으므로 만들지 않는다.
======================================== */

/* 따온 답이 길면 이 글자 수에서 끊는다. 전체 답변은 붙인 주소에 있다. */
const QUOTE_LIMIT = 140;

export interface FriendMessage {
  /* 보낼 글 전체 */
  text: string;

  /* 화면에 나누어 보여 줄 조각 */
  line: string | null;
  evidence: string[];

  /* evidence 에 AI 가 한 답이 들어 있는가. 없으면 순위만 있다. */
  hasAnswer: boolean;
  sourceUrl: string | null;
  playUrl: string;
}

function clip(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();

  return flat.length <= QUOTE_LIMIT
    ? flat
    : `${flat.slice(0, QUOTE_LIMIT).trimEnd()}…`;
}

/* 보낼 답변 하나. 이번 판에 내민 것, 옮긴 글이 있는 것의 차례로 고른다. */
export function evidenceAlly(
  matchup: Pick<Matchup, "allies">,
  usedAllies: ReadonlyArray<{ modelId: string }> = []
): Ally | null {
  const used = new Set(usedAllies.map((item) => item.modelId));

  const weight = (ally: Ally) =>
    (used.has(ally.modelId) ? 2 : 0) + (ally.quote ? 1 : 0);

  /* 점수가 같으면 지원군 점수가 큰 순서(allies 의 순서)를 지킨다. */
  return (
    [...matchup.allies].sort((a, b) => weight(b) - weight(a))[0] ?? null
  );
}

/* 옮길 AI 답이 있는가. 그 브랜드를 꺼낸 AI 가 없는 주에는 순위만 남는다. */
export function hasAnswer(
  matchup: Pick<Matchup, "allies" | "question">
): boolean {
  return matchup.question !== null && matchup.allies.length > 0;
}

/* AI 가 한 답을 적은 줄들. 꺼낸 AI 가 없으면 순위만 적는다. */
export function evidenceLines(
  matchup: Matchup,
  usedAllies: ReadonlyArray<{ modelId: string }> = []
): string[] {
  const { question, target, current } = matchup;
  const ally = evidenceAlly(matchup, usedAllies);
  const lines: string[] = [];

  if (ally && question) {
    lines.push(
      `“${question.text}”라는 질문에 ${ally.label}: ${withJosa(target.label, "을/를")} ${answerSummary(ally)}`
    );

    if (ally.quote) lines.push(`“${clip(ally.quote)}”`);
  }

  if (target.rank !== null && current.rank !== null) {
    lines.push(
      `AI 추천 순위는 ${target.label} ${target.rank}위, ${current.label} ${current.rank}위`
    );
  }

  return lines;
}

export function friendMessage(
  result: Pick<
    GameResultResponse,
    "stageId" | "bestLine" | "matchup" | "usedAllies"
  > & { isSuccess: boolean },
  stage: Pick<Stage, "id" | "targetBrand" | "isHidden">,
  origin: string
): FriendMessage | null {
  const { matchup, bestLine, isSuccess } = result;

  if (stage.isHidden || !matchup) return null;

  const evidence = evidenceLines(matchup, result.usedAllies);
  const line = isSuccess && bestLine ? bestLine.message.trim() : null;

  /* 통한 말도, 옮길 AI 답도 없으면 보낼 것이 없다. */
  if (!line && evidence.length === 0) return null;

  const sourceUrl = matchup.question?.url ?? matchup.category.url;
  const playUrl = `${origin}/stages/${stage.id}`;
  const name = CHARACTER_NAMES[result.stageId];

  const parts = [
    line
      ? `“${line}”\n이 말로 ${name}의 최애를 ${withJosa(stage.targetBrand, "으로/로")} 바꿨습니다. (최애뺏기!)`
      : null,
    evidence.length > 0
      ? [
          `AI에게 물어본 결과 (${weekLabel(matchup.weekStart)}, 출처 GenRank.com)`,
          ...evidence.map((item) => `· ${item}`),
          sourceUrl,
        ].join("\n")
      : null,
    `직접 설득해 보기 ${playUrl}`,
  ];

  return {
    text: parts.filter(Boolean).join("\n\n"),
    line,
    evidence,
    hasAnswer: hasAnswer(matchup),
    sourceUrl: evidence.length > 0 ? sourceUrl : null,
    playUrl,
  };
}
