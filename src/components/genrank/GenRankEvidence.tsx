import { ChevronDown, ExternalLink, Quote } from "lucide-react";

import type {
  GenRankBrandView,
  GenRankDetail,
  StageGenRankResponse,
} from "@/lib/server/contracts";

/* ========================================
   최애뺏기! - AI별 추천 근거와 출처

   GenRank.com 이 발표한 값을 그대로 보여 준다.
   답변은 일부만 발췌하므로 발췌라고 적고 전체 답변으로 가는 링크를 함께 둔다.

   서버에서 만드는 스테이지 소개 페이지와 브리핑 팝업이 함께 쓴다.
======================================== */

function mentionText(answer: GenRankBrandView["answers"][number] | undefined) {
  if (!answer) return { count: "-", order: null };
  if (answer.mentions === 0) return { count: "언급 없음", order: null };

  return {
    count: `${answer.trials}회 중 ${answer.mentions}회`,
    order:
      answer.meanRank === null
        ? null
        : `평균 ${Number.isInteger(answer.meanRank) ? answer.meanRank : answer.meanRank.toFixed(1)}번째`,
  };
}

function Mention({
  answer,
  tone,
}: {
  answer: GenRankBrandView["answers"][number] | undefined;
  tone: string;
}) {
  const { count, order } = mentionText(answer);
  const share = answer && answer.trials > 0 ? answer.mentions / answer.trials : 0;

  return (
    <td className="border-l border-white/20 px-1.5 py-2 align-top">
      <span className="block font-black">{count}</span>

      {order && <span className="block text-xs text-white/75">{order}</span>}

      <span
        aria-hidden="true"
        className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white/15"
      >
        <span
          className="block h-full rounded-full"
          style={{ width: `${share * 100}%`, backgroundColor: tone }}
        />
      </span>
    </td>
  );
}

function AnswerQuote({ brand, text, tone }: { brand: string; text: string; tone: string }) {
  return (
    <figure className="border-l-4 pl-3" style={{ borderColor: tone }}>
      <figcaption className="flex items-center gap-1 text-xs font-black text-white/75">
        <Quote size={12} strokeWidth={3} />
        {brand} · AI 답변 발췌
      </figcaption>

      <blockquote className="mt-0.5 break-words text-sm font-bold leading-relaxed text-white">
        {text}
      </blockquote>
    </figure>
  );
}

const CURRENT_TONE = "#5BA3FF";
const TARGET_TONE = "#A8FF00";

export default function GenRankEvidence({
  detail,
  attribution,
}: {
  detail: GenRankDetail;
  attribution: StageGenRankResponse["attribution"];
}) {
  const { question, current, target } = detail;

  if (!question) {
    return (
      <p className="text-center text-sm font-bold text-white/75">
        이번 주에는 AI별 답변 데이터가 없습니다.
      </p>
    );
  }

  const evidence = detail.evidence.filter(
    (item) => item.currentQuote || item.targetQuote || item.sources.length > 0
  );

  return (
    <div className="space-y-4 text-left text-white">
      {/* 질문 */}

      <div>
        <p className="text-xs font-black text-[#67FFBB]">
          AI 서비스들에 던진 질문
        </p>

        <p className="mt-0.5 text-base font-black leading-snug">
          “{question.text}”
        </p>

        <p className="mt-1 text-xs text-white/70">
          {question.fromWeek} 주부터 {question.toWeek} 주까지 집계
        </p>
      </div>

      {/* AI별 언급 횟수 */}

      <div className="overflow-hidden rounded-lg border border-white/30">
        <table className="w-full table-fixed border-collapse text-sm">
          <caption className="sr-only">AI 서비스별 브랜드 언급 횟수</caption>

          <thead>
            <tr className="bg-black/40 text-xs">
              <th scope="col" className="w-[32%] px-1.5 py-2 text-left font-black">
                AI 서비스
              </th>

              <th
                scope="col"
                className="border-l border-white/20 px-1.5 py-2 text-left font-black"
                style={{ color: CURRENT_TONE }}
              >
                {current.brand}
              </th>

              <th
                scope="col"
                className="border-l border-white/20 px-1.5 py-2 text-left font-black"
                style={{ color: TARGET_TONE }}
              >
                {target.brand}
              </th>
            </tr>
          </thead>

          <tbody>
            {current.answers.map((answer) => (
              <tr key={answer.modelId} className="border-t border-white/20">
                <th
                  scope="row"
                  className="break-words px-1.5 py-2 text-left align-top text-[11px] font-bold leading-snug"
                >
                  {answer.name}
                </th>

                <Mention answer={answer} tone={CURRENT_TONE} />

                <Mention
                  answer={target.answers.find(
                    (item) => item.modelId === answer.modelId
                  )}
                  tone={TARGET_TONE}
                />
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 답변 발췌와 출처 */}

      {evidence.length > 0 && (
        <div>
          <p className="text-xs font-black text-[#67FFBB]">
            {detail.weekStart} 주의 답변 발췌와 인용 출처
          </p>

          <div className="mt-2 space-y-2">
            {evidence.map((item) => (
              <details
                key={item.modelId}
                className="group/answer rounded-lg border border-white/30 bg-black/25"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-sm font-black [&::-webkit-details-marker]:hidden">
                  {item.name}

                  <span className="flex shrink-0 items-center gap-1 text-xs text-white/70">
                    출처 {item.sourceCount}건
                    <ChevronDown
                      size={16}
                      strokeWidth={3}
                      className="transition-transform group-open/answer:rotate-180"
                    />
                  </span>
                </summary>

                <div className="space-y-3 px-3 pb-3">
                  {item.currentQuote && (
                    <AnswerQuote
                      brand={current.brand}
                      text={item.currentQuote}
                      tone={CURRENT_TONE}
                    />
                  )}

                  {item.targetQuote && (
                    <AnswerQuote
                      brand={target.brand}
                      text={item.targetQuote}
                      tone={TARGET_TONE}
                    />
                  )}

                  {!item.currentQuote && !item.targetQuote && (
                    <p className="text-sm text-white/75">
                      이 답변에는 두 브랜드가 모두 나오지 않았습니다.
                    </p>
                  )}

                  {item.sources.length > 0 && (
                    <ul className="space-y-1.5">
                      {item.sources.map((source) => (
                        <li key={source.url}>
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="flex items-start gap-1.5 text-xs text-cyan-200"
                          >
                            <ExternalLink size={13} className="mt-0.5 shrink-0" />

                            <span className="min-w-0 break-words">
                              <span className="underline">{source.title}</span>{" "}
                              <span className="text-white/60">
                                {source.domain}
                              </span>
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </details>
            ))}
          </div>
        </div>
      )}

      {/* 출처 */}

      <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-white/80">
        <a
          href={question.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 underline"
        >
          전체 답변 보기
          <ExternalLink size={12} />
        </a>

        <a
          href={attribution.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 underline"
        >
          {attribution.text}
          <ExternalLink size={12} />
        </a>
      </p>
    </div>
  );
}
