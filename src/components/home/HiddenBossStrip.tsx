import Image from "next/image";

import { RankCat } from "@/components/duel/NoRankCats";
import { assetUrl } from "@/lib/assetUrl";

import HiddenBossButton from "./HiddenBossButton";

/* ========================================
   최애뺏기! - 대결 목록 맨 끝의 숨은 상대

   누구의 어떤 최애인지는 감추고, 여는 방법은 버튼을 누르면 알린다.
   물음표는 소리로 읽히지 않으므로 화면 읽기 프로그램에는 말로 알린다.
   칸의 모양은 다른 대결(DuelStrip)과 같다.
======================================== */

function Plate({ label, className }: { label: string; className: string }) {
  return (
    <p
      className={`border-[3px] border-game-black px-3 py-2 font-black ${className}`}
    >
      <span className="block text-xs font-bold">{label}</span>

      <span aria-hidden="true">
        <span className="mt-0.5 block text-[15px] leading-tight">???</span>
        <span className="mt-1 block text-[28px] leading-none">??위</span>
      </span>

      <span className="sr-only">비밀</span>
    </p>
  );
}

export default function HiddenBossStrip() {
  return (
    <li
      className="
        overflow-hidden rounded-2xl border-4 border-game-black
        bg-white text-game-black [--focus:var(--game-black)]
        lg:grid lg:grid-cols-2
      "
    >
      <div className="comic-rays flex flex-row-reverse items-end border-b-4 border-game-black bg-[#E8B100] lg:order-2 lg:border-b-0 lg:border-l-4">
        <Image
          src={assetUrl("/images/characters/stage7card.webp")}
          alt=""
          width={1024}
          height={819}
          loading="lazy"
          className="game-image h-[138px] w-auto shrink-0 lg:h-[190px]"
        />

        <div className="min-w-0 flex-1 self-center px-3 py-4 lg:px-5">
          <p className="font-pixel text-[14px] font-bold">
            HIDDEN BOSS
            <span aria-hidden="true">
              <span className="hidden lg:inline"> · </span>
              <span className="block lg:inline">대화 ???번</span>
            </span>
          </p>

          <h3 className="mt-1 text-[21px] font-black leading-[1.25] lg:text-2xl">
            <span aria-hidden="true">
              ???의 최애를{" "}
              <span className="whitespace-nowrap">???으로</span>
            </span>

            <span className="sr-only">숨은 상대의 최애 바꾸기</span>
          </h3>
        </div>
      </div>

      <div className="space-y-3 p-3 lg:self-center lg:p-5">
        <div className="grid grid-cols-2">
          <Plate label="내가 권할 것" className="rounded-l-xl bg-game-mint" />
          <Plate
            label="상대의 최애"
            className="rounded-r-xl border-l-0 bg-game-rose text-white"
          />
        </div>

        <RankCat stageId={7}>이 상대는 나도 모른다냥…</RankCat>

        <p className="text-[15px] font-bold leading-relaxed">
          “마! 니는 야구를 순위 보고 응원하나?”
        </p>

        <HiddenBossButton />
      </div>
    </li>
  );
}
