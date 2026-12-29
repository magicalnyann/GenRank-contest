import { getStageById } from "@/data/stages";
import { assetUrl } from "@/lib/assetUrl";
import {
  CHARACTER_NAMES,
  ENDING_TYPE_LABELS,
  stageLabel,
} from "@/lib/game/labels";
import { endedByTaboo } from "@/lib/game/resultStory";
import { dayLabel, rankLabel } from "@/lib/genrank/format";
import { withJosa } from "@/lib/korean";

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
const NAVY = "#17132E";
const YELLOW = "#FFDF00";

const TAG_COLORS: Record<EndingType, { fill: string; text: string }> = {
  success: { fill: YELLOW, text: INK },
  failure: { fill: "#FFFFFF", text: INK },
  special: { fill: "#E5146A", text: "#FFFFFF" },
  hidden: { fill: "#6422B8", text: "#FFFFFF" },
};

/* 받는 사람이 바로 이어서 해 볼 수 있는 주소.
   숨겨진 스테이지는 첫 화면으로 보낸다. */
export function sharePath(result: Pick<GameResultResponse, "stageId">): string {
  return getStageById(result.stageId)?.isHidden
    ? "/"
    : `/stages/${result.stageId}`;
}

/* "AI 추천 순위는 신라면 1위, 진라면 25위" 와 출처 */
function rankText({
  matchup,
}: Pick<GameResultResponse, "matchup">): string | null {
  if (!matchup) return null;

  const { current, target, weekStart } = matchup;

  return `AI 추천 순위 ${current.label} ${rankLabel(current.rank)}, ${target.label} ${rankLabel(target.rank)} (GenRank.com, ${dayLabel(weekStart)} 주)`;
}

export function shareText(
  result: Pick<
    GameResultResponse,
    "stageId" | "endingType" | "turnsUsed" | "matchup" | "taboos"
  >
): string {
  const stage = getStageById(result.stageId)!;

  /* 히든 스테이지의 상대와 브랜드는 받는 사람에게 알리지 않는다. */
  if (stage.isHidden) {
    const secret: Record<EndingType, string> = {
      success: `대화 ${result.turnsUsed}번 만에 숨은 상대의 최애까지 바꿨습니다.`,
      failure: "숨은 상대는 끝내 넘어오지 않았습니다.",
      special: "숨은 상대의 역린을 밟고 말았습니다.",
      hidden: "숨은 상대의 숨겨진 결말을 발견했습니다.",
    };

    return `[최애뺏기!] ${secret[result.endingType]}`;
  }

  const who = CHARACTER_NAMES[result.stageId];

  const stepped = `${who}의 역린을 밟고 말았습니다. 대신 설득해 주세요.`;

  const outcome: Record<EndingType, string> = {
    success: `대화 ${result.turnsUsed}번 만에 ${who}의 최애를 ${withJosa(stage.targetBrand, "으로/로")} 바꿨습니다.`,
    failure: endedByTaboo(result)
      ? stepped
      : `${withJosa(who, "은/는")} 끝까지 ${stage.currentBrand} 편이었습니다. 대신 설득해 주세요.`,
    special: stepped,
    hidden: `${who}의 최애를 ${withJosa(stage.targetBrand, "으로/로")} 바꾸고 히든 엔딩까지 열었습니다.`,
  };

  return ["[최애뺏기!]", outcome[result.endingType], rankText(result)]
    .filter(Boolean)
    .join(" ");
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`그림을 불러오지 못했습니다: ${src}`));
    image.src = assetUrl(src);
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
  const tagColor = TAG_COLORS[result.endingType];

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

  /* 엔딩 일러스트. 얼굴이 위쪽에 있으므로 위에서부터 채우고 아래를 자른다. */
  context.drawImage(
    art,
    0,
    0,
    SHARE_WIDTH,
    (art.naturalHeight / art.naturalWidth) * SHARE_WIDTH
  );

  /* 로고 */
  const logoWidth = 450;

  context.drawImage(
    logo,
    34,
    22,
    logoWidth,
    (logo.naturalHeight / logo.naturalWidth) * logoWidth
  );

  /* 설명 상자 */
  const box = { x: 40, y: 846, width: 1000, height: 390 };
  const left = box.x + 46;
  const inner = box.width - 92;

  roundedBox(context, [box.x, box.y, box.width, box.height], 34, NAVY, {
    color: INK,
    width: 30,
  });
  roundedBox(context, [box.x, box.y, box.width, box.height], 34, NAVY, {
    color: "#FFFFFF",
    width: 10,
  });

  context.textBaseline = "alphabetic";

  /* 결과 표시와 스테이지 */
  const tag = ENDING_TYPE_LABELS[result.endingType];

  context.font = font(34);

  const tagWidth = context.measureText(tag).width + 40;

  roundedBox(context, [left, box.y + 36, tagWidth, 58], 12, tagColor.fill);
  context.fillStyle = tagColor.text;
  context.fillText(tag, left + 20, box.y + 77);

  context.fillStyle = "#FFFFFF";
  context.fillText(
    `${stage.isHidden ? "HIDDEN STAGE" : stageLabel(result.stageId)}  ${stage.title}`,
    left + tagWidth + 22,
    box.y + 77,
    inner - tagWidth - 22
  );

  /* 엔딩 제목 */
  const title = fitLines(context, result.ending.title, inner, font, [
    72, 64, 56, 48,
  ]);

  context.font = font(title.size);
  context.fillStyle = YELLOW;

  const firstLine =
    title.lines.length === 1 ? box.y + 188 : box.y + 104 + title.size;

  title.lines.forEach((line, index) => {
    context.fillText(line, left, firstLine + index * title.size * 1.12, inner);
  });

  /* 기록 */
  const record = [
    `대화 ${result.turnsUsed}/${result.maxTurns}`,
    `설득력 ${result.finalPersuasion}%`,
    ...(result.score === null
      ? []
      : [`${result.score.toLocaleString("ko-KR")}점`]),
  ].join("   ");

  context.font = font(38);
  context.fillStyle = "#FFFFFF";
  context.fillText(record, left, box.y + 300, inner);

  /* 이번 주 순위와 출처 */
  const ranks = rankText(result);

  if (ranks) {
    context.font = font(28);
    context.fillText(ranks, left, box.y + 350, inner);
  }

  /* 주소 */
  const strip = { y: 1264, height: SHARE_HEIGHT - 1264 };

  context.fillStyle = INK;
  context.fillRect(0, strip.y - 10, SHARE_WIDTH, 10);
  context.fillStyle = YELLOW;
  context.fillRect(0, strip.y, SHARE_WIDTH, strip.height);

  context.font = font(38);
  context.textAlign = "center";
  context.fillStyle = INK;
  context.fillText(
    window.location.host,
    SHARE_WIDTH / 2,
    strip.y + 57,
    SHARE_WIDTH - 80
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("이미지를 만들지 못했습니다.")),
      "image/png"
    );
  });
}
