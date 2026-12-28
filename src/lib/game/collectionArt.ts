import { assetUrl } from "@/lib/assetUrl";

import type { CSSProperties } from "react";
import type { StageId } from "@/types/game";
import type { EndingType } from "@/types/taboo";

/* ========================================
   최애뺏기! - 도감 그림의 위치

   그림 파일은 scripts/build-images.mjs 가 만든다.
======================================== */

/* "S05_T01" 의 그림은 stage05_taboo01 이다. */
export function tabooImagePath(tabooId: string): string {
  return `/images/taboos/${tabooId.replace(/^S(\d+)_T(\d+)$/, "stage$1_taboo$2")}.webp`;
}

/* 목록에 늘어놓는 작은 그림 */
export function cardImagePath(imagePath: string): string {
  return imagePath.replace(/\.webp$/, "_card.webp");
}

/* ========================================
   아직 열지 못한 칸에 까는 모자이크

   도감마다 한 장에 모여 있다. 스테이지가 줄, 그림의 차례가 칸이다.
======================================== */

const ROWS = 7;

function mosaic(
  book: "endings" | "taboos",
  columns: number,
  stageId: StageId,
  column: number
): CSSProperties {
  return {
    backgroundImage: `url("${assetUrl(`/images/${book}/locked.webp`)}")`,
    backgroundSize: `${columns * 100}% ${ROWS * 100}%`,
    backgroundPosition: `${(column / (columns - 1)) * 100}% ${((stageId - 1) / (ROWS - 1)) * 100}%`,
    imageRendering: "pixelated",
  };
}

const ENDING_COLUMNS: EndingType[] = ["success", "failure", "special"];

/* 역린이 가장 많은 스테이지의 역린 수. build-images.mjs 의 BOOKS.taboos 와 같다. */
const TABOO_COLUMNS = 7;

/* 히든엔딩 및 주인공 엔딩 잠금 무늬 */

/* 히든엔딩 및 주인공 엔딩 잠금 무늬 */

export function lockedHiddenArt(): CSSProperties {
  return {
    backgroundColor: "#211B39",
    backgroundImage:
      "repeating-conic-gradient(#302848 0% 25%, #211B39 0% 50%)",
    backgroundSize: "22px 22px",
  };
}

export function lockedEndingArt(
  stageId: StageId,
  type: EndingType
): CSSProperties {
  if (type === "hidden") {
    return lockedHiddenArt();
  }

  return mosaic(
    "endings",
    ENDING_COLUMNS.length,
    stageId,
    ENDING_COLUMNS.indexOf(type)
  );
}
/* 역린 도감 잠금 이미지 */

export function lockedTabooArt(
  tabooId: string,
  stageId: StageId
): CSSProperties {
  return mosaic(
    "taboos",
    TABOO_COLUMNS,
    stageId,
    Number(tabooId.slice(-2)) - 1
  );
}