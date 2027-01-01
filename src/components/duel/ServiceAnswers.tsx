import { ChevronDown, ExternalLink } from "lucide-react";

import { answerSummary, missingQuoteText } from "@/lib/game/testimony";

import SpeechBubble from "./SpeechBubble";

import type { ReactNode } from "react";
import type { AnswerTally, ServiceAnswer } from "@/lib/genrank/answers";

/* ========================================
   최애뺏기! - AI 서비스 한 곳의 답변

   이름표 색으로 누구 편인지 구분한다.
   민트는 내가 권하는 브랜드를 꺼낸 AI, 분홍은 상대의 최애만 꺼낸 AI 다.
======================================== */

const TONES = {
  target: "bg-game-mint text-game-black",
  current: "bg-game-rose text-white",
} as const;

function BrandAnswer({
  side,
  label,
  tally,
  quote,
}: {
  side: keyof typeof TONES;
  label: string;
  tally: AnswerTally;
  quote: string | null;
}) {
  return (
    <div>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-bold">
        <span
          className={`rounded-md border-2 border-game-black px-1.5 text-[13px] font-black ${TONES[side]}`}
        >
          {label}
        </span>
        {answerSummary(tally)}
      </p>

      {quote ? (
        <blockquote className="mt-1 break-words text-[15px] font-bold leading-relaxed">
          “{quote}”
        </blockquote>
      ) : (
        tally.mentions > 0 && (
          <p className="mt-1 text-[13px] font-bold text-game-black/75">
            {missingQuoteText(tally.latestRank !== null)}
          </p>
        )
      )}
    </div>
  );
}

function CitedPages({ answer }: { answer: ServiceAnswer }) {
  if (answer.sources.length === 0) return null;

  return (
    <details className="group mt-3 border-t-2 border-game-black/15 pt-2">
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-1 text-[13px] font-black [&::-webkit-details-marker]:hidden">
        이 답변이 인용한 글 {answer.sourceCount}건
        <ChevronDown
          aria-hidden="true"
          size={16}
          strokeWidth={3.5}
          className="transition-transform group-open:rotate-180"
        />
      </summary>

      {/* 글 하나가 한 줄을 통째로 차지하고, 줄 어디를 눌러도 열린다. (높이 40px 이상) */}
      <ul className="mt-1">
        {answer.sources.map((source) => (
          <li key={source.url} className="text-[13px] font-bold leading-snug">
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="block min-h-10 break-words py-2.5"
            >
              <span className="underline underline-offset-2">
                {source.title}
              </span>
              <ExternalLink
                aria-hidden="true"
                size={11}
                strokeWidth={3}
                className="ml-0.5 inline align-[-1px]"
              />{" "}
              <span className="text-game-black/70">{source.domain}</span>
            </a>
          </li>
        ))}
      </ul>

      {answer.sourceCount > answer.sources.length && (
        <p className="mt-1.5 text-[13px] font-bold text-game-black/70">
          나머지는 GenRank.com의 전체 답변에 있습니다.
        </p>
      )}
    </details>
  );
}

export default function ServiceAnswerCard({
  answer,
  labels,
  show = "both",
  aside,
}: {
  answer: ServiceAnswer;

  /* 두 브랜드를 부르는 이름 */
  labels: { current: string; target: string };

  /* 한 브랜드의 화면에서는 그 브랜드의 답변만 보여 준다. */
  show?: "both" | "current" | "target";

  aside?: ReactNode;
}) {
  return (
    <SpeechBubble speaker={answer.side} name={answer.label} aside={aside}>
      <div className="space-y-3">
        {show !== "current" && (
          <BrandAnswer
            side="target"
            label={labels.target}
            tally={answer.target}
            quote={answer.targetQuote}
          />
        )}

        {show !== "target" && (
          <BrandAnswer
            side="current"
            label={labels.current}
            tally={answer.current}
            quote={answer.currentQuote}
          />
        )}
      </div>

      <CitedPages answer={answer} />
    </SpeechBubble>
  );
}
