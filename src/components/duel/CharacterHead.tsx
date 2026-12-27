import Image from "next/image";

import { assetUrl } from "@/lib/assetUrl";

import type { StageId } from "@/types/game";

/* ========================================
   최애뺏기! - 상대의 얼굴

   화면의 끝에 붙여 놓는다.
======================================== */

/* 오른쪽이 잘린 그림. 잘린 쪽이 늘 바깥쪽 끝으로 가도록 필요하면 뒤집는다. */
const CUT_ON_RIGHT: ReadonlySet<StageId> = new Set<StageId>([1, 4, 5]);

export default function CharacterHead({
  stageId,
  side,
  alt = "",
  eager = false,
  className = "",
}: {
  stageId: StageId;

  /* 얼굴을 붙이는 쪽 */
  side: "left" | "right";

  alt?: string;

  /* 처음부터 보이는 자리에 있는지 */
  eager?: boolean;

  className?: string;
}) {
  const isFlipped = CUT_ON_RIGHT.has(stageId) !== (side === "right");

  return (
    <Image
      src={assetUrl(`/images/characters/stage0${stageId}_head.webp`)}
      alt={alt}
      width={440}
      height={400}
      loading={eager ? "eager" : "lazy"}
      className={`w-auto shrink-0 ${isFlipped ? "-scale-x-100" : ""} ${className}`}
    />
  );
}
