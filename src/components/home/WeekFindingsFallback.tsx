import Image from "next/image";
import { assetUrl } from "@/lib/assetUrl";

export default function WeekFindingsFallback() {
  return (
    <section className="border-b-4 border-game-black bg-white px-4 py-10 text-game-black">
      <div className="mx-auto max-w-3xl">
        <h2 className="text-[26px] font-black leading-tight lg:text-4xl">
          이번 주 AI의 대답은?
        </h2>

        <div
          role="status"
          className="
            mt-5 flex flex-col items-center justify-center
            gap-4 rounded-2xl border-4 border-game-black
            bg-game-navy px-5 py-6 text-center text-white
            shadow-[0_5px_0_#100b19]
            lg:flex-row lg:gap-8
          "
        >
          <Image
            src={assetUrl("/images/ui/genrank-error.png")}
            alt=""
            width={280}
            height={158}
            className="h-auto w-[180px] lg:w-[250px]"
          />

          <div>
            <p
              className="text-lg font-black lg:text-2xl"
              style={{ fontFamily: "Galmuri11, sans-serif" }}
            >
              AI의 대답을 가져오지 못했다냥…
            </p>

            <p className="mt-2 text-sm font-bold text-white/80">
              GenRank.com의 AI 답변을 불러오지 못했습니다.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}