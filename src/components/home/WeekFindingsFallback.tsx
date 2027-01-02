import Image from "next/image";

import { assetUrl } from "@/lib/assetUrl";
import { NO_ANSWERS_NOTICE } from "@/lib/notices";

/* ========================================
   최애뺏기! - 이번 주 AI 답을 받지 못했을 때

   답을 센 것(WeekFindings)이 들어갈 자리를 비워 두지 않고 까닭을 적는다.
======================================== */

export default function WeekFindingsFallback({
  titleClass,
}: {
  titleClass: string;
}) {
  return (
    <section className="border-b-4 border-game-black bg-white px-4 py-10 text-game-black">
      <div className="mx-auto max-w-3xl">
        <h2 className={titleClass}>이번 주 AI의 대답은?</h2>

        <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl border-4 border-game-black bg-game-navy px-5 py-6 text-center text-white shadow-[0_5px_0_#100b19] [--focus:var(--game-mint)] lg:flex-row lg:gap-8 lg:text-left">
          <Image
            src={assetUrl("/images/ui/genrank-error.webp")}
            alt=""
            width={360}
            height={203}
            loading="lazy"
            /* 꼬리가 그림의 왼쪽 끝까지 이어져 있어 상자의 왼쪽 끝에 붙인다. */
            className="-ml-5 h-auto w-[200px] shrink-0 self-start lg:w-[240px] lg:self-center"
          />

          <div>
            <p className="font-pixel text-lg font-bold leading-snug lg:text-2xl">
              {NO_ANSWERS_NOTICE}
            </p>

            <p className="mt-2 text-[15px] font-bold leading-relaxed">
              이번 주 답을 받으면 여기에서 세어 보여 드립니다. 지금은{" "}
              <a
                href="https://www.genrank.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                GenRank.com
              </a>
              에서 바로 볼 수 있습니다.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
