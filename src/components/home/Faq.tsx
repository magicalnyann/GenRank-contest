import { ChevronDown } from "lucide-react";

import JsonLd from "@/components/common/JsonLd";
import {
  CROWDED_MESSAGE,
  NO_WEEK_NOTICE,
  OFFLINE_MESSAGE,
  OLD_WEEK_NOTICE,
  SLOW_AFTER_MS,
  SLOW_NOTICE,
  TIMEOUT_AFTER_MS,
  TIMEOUT_MESSAGE,
} from "@/lib/notices";

/* ========================================
   최애뺏기! - 하기 전에 묻는 것

   느릴 때, 비었을 때, 실패했을 때 화면이 뭐라고 알리는지도 여기에 적는다.
   따옴표 안의 글은 게임 화면이 쓰는 것과 같은 값이다. (src/lib/notices.ts)
======================================== */

export interface FaqItem {
  question: string;
  answer: string;
}

export function faqItems({
  endingCount,
  tabooCount,
}: {
  endingCount: number;
  tabooCount: number;
}): FaqItem[] {
  return [
    {
      question: "설치나 로그인이 필요한가요?",
      answer:
        "필요 없습니다. 주소를 열면 바로 말을 걸 수 있고, 이름이나 이메일을 받지 않습니다. 이긴 기록과 도감은 같은 브라우저로 다시 오면 이어집니다.",
    },
    {
      question: "순위와 AI 답변은 어디서 오나요?",
      answer:
        "GenRank.com이 매주 AI 서비스 6곳에 같은 질문을 해서 집계한 값입니다. 순위와 횟수 옆의 링크를 누르면 GenRank.com의 그 페이지가 열립니다. 설득력 점수는 이 게임의 규칙이고 GenRank.com의 평가가 아닙니다.",
    },
    {
      question: "다음 주에 또 오면 뭐가 달라지나요?",
      answer: `GenRank.com의 새 순위는 일요일마다 나옵니다. 새 순위를 받으면 상대의 첫마디, 시작 설득력, 부를 수 있는 AI가 함께 바뀌어 같은 상대도 다른 판이 됩니다. 엔딩 ${endingCount}개와 역린 ${tabooCount}가지는 올 때마다 도감에 쌓입니다.`,
    },
    {
      question: "상대의 대답이 늦으면 어떻게 되나요?",
      answer: `${SLOW_AFTER_MS / 1000}초가 지나면 “${SLOW_NOTICE}”라고 알립니다. ${TIMEOUT_AFTER_MS / 1000}초가 지나도 오지 않으면 “${TIMEOUT_MESSAGE}”라는 알림과 [다시 보내기] 단추가 나옵니다. 다시 보내도 대화 횟수는 한 번만 줄어듭니다.`,
    },
    {
      question: "인터넷이 끊기거나 서버에 문제가 생기면요?",
      answer: `“${OFFLINE_MESSAGE}”, “${CROWDED_MESSAGE}”처럼 까닭과 할 일을 화면 위에 알립니다. 하던 판은 60분 동안 남아 있어 다시 열면 이어지고, 5분이 남으면 미리 알려 줍니다.`,
    },
    {
      question: "GenRank.com에서 순위를 받지 못하면요?",
      answer: `새 순위를 받지 못하면 “${OLD_WEEK_NOTICE}”라고 알리고, 어느 주의 값인지 함께 적습니다. 받아 둔 순위가 하나도 없으면 순위 자리에 “?위”를 놓고 “${NO_WEEK_NOTICE}”라고 알립니다. 그때는 AI 지원군 없이 말로만 겨룹니다.`,
    },
  ];
}

export default function Faq({
  items,
  titleClass,
}: {
  items: FaqItem[];
  titleClass: string;
}) {
  return (
    <section className="border-b-4 border-game-black bg-white px-4 py-10 text-game-black">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: { "@type": "Answer", text: item.answer },
          })),
        }}
      />

      <div className="mx-auto max-w-3xl">
        <h2 className={titleClass}>하기 전에 묻는 것</h2>

        <div className="mt-4 border-t-4 border-game-black">
          {items.map((item) => (
            <details
              key={item.question}
              className="group border-b-[3px] border-game-black"
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-1 py-2 text-base font-black leading-snug [&::-webkit-details-marker]:hidden">
                {item.question}
                <ChevronDown
                  aria-hidden="true"
                  size={22}
                  strokeWidth={3.5}
                  className="shrink-0 transition-transform group-open:rotate-180"
                />
              </summary>

              <p className="px-1 pb-4 text-[15px] font-bold leading-relaxed">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
