"use client";

import GameDialog from "@/components/common/GameDialog";
import { buttonStyle } from "@/components/common/buttonStyle";
import AllyAnswer from "@/components/duel/AllyAnswer";
import { QuestionSource, RuleNote } from "@/components/duel/SourceLine";
import { countOf, nthOf, withJosa } from "@/lib/korean";

import type { Matchup } from "@/lib/genrank/matchup";
import type { UsedAlly } from "@/store/gameStore";

/* ========================================
   최애뺏기! - AI 지원군 한 곳의 답변
======================================== */

export default function AllySheet({
  matchup,
  modelId,
  used,
  onClose,
  onAttach,
}: {
  matchup: Matchup;
  modelId: string;
  used: UsedAlly[];
  onClose: () => void;
  onAttach: (modelId: string) => void;
}) {
  const ally = matchup.allies.find((item) => item.modelId === modelId);

  if (!ally) return null;

  const usedAt = used.find((item) => item.modelId === modelId);
  const isFull = used.length >= matchup.maxCalls;

  return (
    <GameDialog title={`${ally.label}의 실제 답변`} onClose={onClose}>
      <QuestionSource matchup={matchup} className="mt-3 text-white/85" />

      <AllyAnswer
        ally={ally}
        className="mt-3"
      />

      <p className="mt-5 text-[15px] font-bold leading-snug text-white">
        {usedAt
          ? `${nthOf(usedAt.turn)} 대화에서 이 답변을 내밀었습니다.`
          : isFull
            ? `이번 판의 지원군 ${countOf(matchup.maxCalls, "곳")}을 모두 불렀습니다.`
            : `내 말에 이 답변을 붙이면 설득력이 ${ally.points} 더 오릅니다. 한 판에 ${countOf(matchup.maxCalls, "곳")}까지 부를 수 있습니다.`}
      </p>

      {!usedAt && !isFull && (
        <button
          type="button"
          onClick={() => onAttach(ally.modelId)}
          className={`${buttonStyle("mint", "large")} mt-3 w-full`}
        >
          {withJosa(ally.label, "을/를")} 지원군으로
        </button>
      )}

      <RuleNote className="mt-3 text-white/75" />
    </GameDialog>
  );
}
