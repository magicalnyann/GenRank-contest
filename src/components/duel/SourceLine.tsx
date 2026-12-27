import { ExternalLink } from "lucide-react";

import { weekLabel } from "@/lib/genrank/format";

import type { Matchup } from "@/lib/genrank/matchup";

/* ========================================
   최애뺏기! - 숫자 옆에 붙이는 출처

   무엇을 언제 측정한 값인지와 GenRank.com 의 원래 페이지
======================================== */

const LINK = "inline underline underline-offset-2";

/* 카테고리 순위 */
export function RankSource({
  matchup,
  className = "",
}: {
  matchup: Pick<Matchup, "category" | "weekStart">;
  className?: string;
}) {
  const { category } = matchup;

  return (
    <p className={`text-xs font-bold leading-snug ${className}`}>
      AI 추천 순위, {category.name} {category.total.toLocaleString("ko-KR")}개
      중 · {weekLabel(matchup.weekStart)} ·{" "}
      <a
        href={category.url}
        target="_blank"
        rel="noopener noreferrer"
        className={LINK}
      >
        출처 GenRank.com
        <ExternalLink
          aria-hidden="true"
          size={11}
          strokeWidth={3}
          className="ml-0.5 inline align-[-1px]"
        />
      </a>
    </p>
  );
}

/* AI 들이 받은 질문 */
export function QuestionSource({
  matchup,
  className = "",
}: {
  matchup: Pick<Matchup, "question" | "weekStart">;
  className?: string;
}) {
  const { question } = matchup;

  if (!question) return null;

  return (
    <p className={`text-xs font-bold leading-snug ${className}`}>
      질문{" "}
      <a
        href={question.url}
        target="_blank"
        rel="noopener noreferrer"
        className={LINK}
      >
        “{question.text}”
        <ExternalLink
          aria-hidden="true"
          size={11}
          strokeWidth={3}
          className="ml-0.5 inline align-[-1px]"
        />
      </a>{" "}
      · {weekLabel(matchup.weekStart)} · 출처 GenRank.com
    </p>
  );
}

/* 게임이 매긴 점수를 GenRank 의 평가로 읽지 않게 한다. */
export function RuleNote({ className = "" }: { className?: string }) {
  return (
    <p className={`text-xs font-bold leading-snug ${className}`}>
      설득력 점수는 이 게임의 규칙이며 GenRank.com의 평가가 아닙니다.
    </p>
  );
}
