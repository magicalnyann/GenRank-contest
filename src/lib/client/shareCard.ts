import { getStageById } from "@/data/stages";
import {
  CHARACTER_NAMES,
  ENDING_TYPE_LABELS,
  stageLabel,
} from "@/lib/game/labels";

import type { GameResultResponse } from "@/lib/server/contracts";
import type { EndingType } from "@/types/taboo";

/* ========================================
   최애뺏기! - 결과 공유 이미지

   브라우저의 캔버스로 그린다. 서버로 보내지 않고,
   게임 결과 말고는 이용자에 관한 내용을 넣지 않는다.
======================================== */

export const SHARE_WIDTH = 1080;
export const SHARE_HEIGHT = 1350;

const INK = "#100B19";

const TYPE_COLORS: Record<EndingType, string> = {
  success: "#FFDF00",
  failure: "#A9BCF5",
  special: "#FF7AB8",
};

/* 받는 사람이 바로 이어서 해 볼 수 있는 주소.
   숨겨진 스테이지는 첫 화면으로 보낸다. */
export function sharePath(result: GameResultResponse): string {
  return getStageById(result.stageId)?.isHidden
    ? "/"
    : `/stages/${result.stageId}`;
}

export function shareText(result: GameResultResponse): string {
  const stage = getStageById(result.stageId)!;
  const place = stage.isHidden ? "히든 스테이지" : stageLabel(result.stageId);
  const who = CHARACTER_NAMES[result.stageId];

  const outcome =
    result.endingType === "success"
      ? `대화 ${result.turnsUsed}번 만에 ${who} 설득 성공!`
      : result.endingType === "failure"
        ? `${who} 설득 실패.`
        : `${who}의 특수 엔딩을 봤습니다.`;

  return `[최애뺏기!] ${place} 「${result.ending.title}」 ${outcome}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`그림을 불러오지 못했습니다: ${src}`));
    image.src = src;
  });
}

function roundedBox(
  context: CanvasRenderingContext2D,
  [x, y, width, height]: [number, number, number, number],
  radius: number,
  fill: string,
  stroke?: { color: string; width: number }
) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fillStyle = fill;
  context.fill();

  if (stroke) {
    context.strokeStyle = stroke.color;
    context.lineWidth = stroke.width;
    context.stroke();
  }
}

/* 띄어쓰기에서 줄을 바꾼다. 두 줄에 들어갈 때까지 글자를 줄인다. */
function fitLines(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: (size: number) => string,
  sizes: number[]
): { lines: string[]; size: number } {
  for (const size of sizes) {
    context.font = font(size);

    const lines: string[] = [];

    for (const word of text.split(" ")) {
      const last = lines.at(-1);
      const joined = last === undefined ? word : `${last} ${word}`;

      if (last !== undefined && context.measureText(joined).width <= maxWidth) {
        lines[lines.length - 1] = joined;
      } else {
        lines.push(word);
      }
    }

    const fits = lines.every(
      (line) => context.measureText(line).width <= maxWidth
    );

    if ((fits && lines.length <= 2) || size === sizes.at(-1)) {
      return { lines: lines.slice(0, 2), size };
    }
  }

  return { lines: [text], size: sizes[0]! };
}

export async function drawShareCard(result: GameResultResponse): Promise<Blob> {
  const stage = getStageById(result.stageId)!;
  const color = TYPE_COLORS[result.endingType];

  const [art, logo] = await Promise.all([
    loadImage(result.ending.imagePath),
    loadImage("/images/ui/main_title.webp"),
  ]);

  const canvas = document.createElement("canvas");

  canvas.width = SHARE_WIDTH;
  canvas.height = SHARE_HEIGHT;

  const context = canvas.getContext("2d");

  if (!context) throw new Error("캔버스를 쓸 수 없습니다.");

  const family = getComputedStyle(document.body).fontFamily;
  const font = (size: number) => `900 ${size}px ${family}`;

  /* 웹 글꼴을 아직 받지 않았다면 받은 다음에 그린다. 받지 못하면 기기의 글꼴로 그린다. */
  await document.fonts.load(font(72), "최애뺏기").catch(() => []);

  /* 엔딩 일러스트. 폭을 채우고 위아래를 자른다. */
  const scale = SHARE_WIDTH / art.naturalWidth;
  const artHeight = art.naturalHeight * scale;

  context.drawImage(
    art,
    0,
    Math.min(0, -(artHeight - SHARE_HEIGHT) * 0.4),
    SHARE_WIDTH,
    artHeight
  );

  /* 로고 */
  const logoWidth = 470;

  context.drawImage(
    logo,
    34,
    26,
    logoWidth,
    (logo.naturalHeight / logo.naturalWidth) * logoWidth
  );

  /* 설명 상자 */
  const box = { x: 44, y: 936, width: 992, height: 368 };
  const inner = box.width - 96;

  roundedBox(context, [box.x + 8, box.y + 14, box.width, box.height], 40, INK);
  roundedBox(context, [box.x, box.y, box.width, box.height], 40, "#100B25", {
    color: INK,
    width: 26,
  });
  roundedBox(context, [box.x, box.y, box.width, box.height], 40, "#100B25", {
    color: "#FFFFFF",
    width: 11,
  });

  context.textBaseline = "alphabetic";

  /* 결과 표시와 스테이지 */
  const tag = ENDING_TYPE_LABELS[result.endingType];

  context.font = font(34);

  const tagWidth = context.measureText(tag).width + 44;

  roundedBox(context, [box.x + 48, box.y + 36, tagWidth, 58], 14, color);
  context.fillStyle = INK;
  context.fillText(tag, box.x + 70, box.y + 77);

  context.fillStyle = "#FFFFFF";
  context.fillText(
    `${stage.isHidden ? "HIDDEN STAGE" : stageLabel(result.stageId)}  ${stage.title}`,
    box.x + 48 + tagWidth + 22,
    box.y + 77,
    inner - tagWidth - 22
  );

  /* 엔딩 제목 */
  const title = fitLines(context, result.ending.title, inner, font, [
    72, 64, 56, 48,
  ]);

  context.font = font(title.size);
  context.fillStyle = color;

  const firstLine =
    title.lines.length === 1 ? box.y + 190 : box.y + 106 + title.size;

  title.lines.forEach((line, index) => {
    context.fillText(
      line,
      box.x + 48,
      firstLine + index * title.size * 1.14,
      inner
    );
  });

  /* 기록 */
  const record = [
    `대화 ${result.turnsUsed}/${result.maxTurns}`,
    `설득력 ${result.finalPersuasion}%`,
    ...(result.score === null ? [] : [`${result.score.toLocaleString()} P`]),
  ].join("   ");

  context.font = font(38);
  context.fillStyle = "#FFFFFF";
  context.fillText(record, box.x + 48, box.y + 326);

  /* 주소 */
  context.font = font(28);
  context.textAlign = "right";
  context.fillStyle = "rgba(255,255,255,0.75)";
  context.fillText(
    window.location.host,
    box.x + box.width - 48,
    box.y + 324,
    360
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("이미지를 만들지 못했습니다.")),
      "image/png"
    );
  });
}
