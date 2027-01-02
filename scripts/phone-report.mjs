/* ========================================
   최애뺏기! - 휴대폰 화면을 열어서 재기

   node scripts/phone-report.mjs [주소]
     주소를 주지 않으면 http://localhost:3000 을 연다.
     Chrome 이 깔려 있어야 한다. 다른 곳에 있으면 CHROME=/경로 로 알려 준다.

   하는 일
   1. 폭 320, 360, 390, 412px 에서 화면마다 가로로 넘치는 곳, 가장 작은 글자,
      가장 작은 누르는 칸을 잰다. 화면을 처음 연 상태에서 접힌 곳(<details>)만
      모두 펼쳐 놓고 잰다. 눌러야 나오는 것(지원군을 붙인 뒤의 막대 등)은 재지 않는다.
   2. 390×844 에서 첫 화면의 요소가 위에서 몇 px 에 놓이는지 적는다.
   3. 게임 화면이 작은 휴대폰에서도 스크롤 없이 한 화면에 들어오는지 본다.
   4. 바탕색과 글자색 다섯 짝의 대비를 색 값으로 계산한다. (WCAG 2.x 의 식)
      화면에서 읽은 값이 아니라 아래 PAIRS 에 적은 색으로 셈한 값이다.
   5. 폭 390px 에서 접근성 검사 도구 axe-core 를 돌려 위반을 센다.
      (글자와 바탕의 대비, 버튼과 그림의 이름, 제목의 차례 등)
   6. 390×844 로 화면을 찍는다.

   결과는 docs/phone-report.md, docs/phone-report.json 에 쓰고,
   assets/readme/phone-*.jpg 네 장을 다시 찍어 덮어쓴다.
   README 의 "휴대폰에서 대화할 때"에 적은 숫자는 모두 이 파일에서 옮긴 것이다.
======================================== */

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import axe from "axe-core";
import { chromium } from "playwright-core";

const BASE = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");

const CHROME =
  process.env.CHROME ??
  ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(
    (path) => existsSync(path)
  );

const WIDTHS = [320, 360, 390, 412];
const PHONE = { width: 390, height: 844 };

const PAGES = [
  ["/", "첫 화면"],
  ["/stages", "스테이지 선택"],
  ["/stages/1", "대결 소개"],
  ["/play/1", "게임 화면"],
  ["/ranking", "랭킹"],
  ["/collection/endings", "엔딩 도감"],
  ["/collection/taboos", "역린 도감"],
  ["/brands/jin-ramen", "브랜드"],
  ["/questions/instant-noodles-ready-meals-ko", "질문"],
  ["/categories/products-food-instant", "카테고리"],
];

/* 게임 화면이 한 화면에 들어오는지 볼 휴대폰 크기 */
const PLAY_SIZES = [
  [320, 568],
  [360, 640],
  [390, 844],
  [412, 915],
];

/* 첫 화면에서 자리를 적을 것. 셋째 칸은 글자 크기를 읽을 곳(없으면 그 요소). */
const LANDMARKS = [
  ["h1 span", "맨 위의 물음"],
  ["#try-title", "바로 해 보는 한 판의 제목"],
  ['#try-title ~ div a[href*="genrank.com"]', "두 브랜드의 이번 주 순위 (GenRank.com 링크)"],
  ['form input[name="say"]', "직접 쓰는 입력창"],
  ['form button[aria-label="말 걸기"]', "보내기 단추"],
  ['form button[name="say"]', "눌러서 바로 거는 첫마디"],
  ["h1 ~ div > p", "무슨 게임인지 한 줄"],
  ["h1 ~ div > p + p", "누가 언제 여는지"],
  ["main > section:nth-of-type(2) h2", "이번 주 AI 답에서 찾은 것"],
  ["main > section:nth-of-type(2) dl", "답 수 세 칸", "dd"],
  ["main > section:nth-of-type(3) h2", "한 판이 끝난 뒤에 이어지는 것"],
];

/* 화면이 쓰는 바탕색과 글자색의 짝 (src/app/designTokens.ts) */
const PAIRS = [
  ["노란 단추와 해설 상자", "#100b19", "#ffdf00"],
  ["내 편(민트)", "#100b19", "#00e5e5"],
  ["상대 편(짙은 분홍)", "#ffffff", "#dc004c"],
  ["어두운 바탕", "#ffffff", "#17132e"],
  ["흰 말풍선", "#100b19", "#ffffff"],
];

/* ========================================
   대비 계산
======================================== */

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;

    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(text, background) {
  const [dark, light] = [luminance(text), luminance(background)].sort(
    (a, b) => a - b
  );

  return (light + 0.05) / (dark + 0.05);
}

/* ========================================
   화면 안에서 재는 것 (브라우저에서 실행된다)
======================================== */

function measure() {
  /* 접어 둔 곳도 펼치면 보이는 화면이다. 모두 펼쳐 놓고 잰다. */
  for (const details of document.querySelectorAll("details")) {
    details.open = true;
  }

  const isShown = (element) => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);

    return (
      rect.width > 0 &&
      rect.height > 0 &&
      style.visibility !== "hidden" &&
      style.display !== "none" &&
      Number(style.opacity) > 0 &&
      /* 그리지 않는 곳(content-visibility: hidden)에 든 것은 크기가 있어도 보이지 않는다. */
      (element.checkVisibility?.() ?? true)
    );
  };

  /* 글자를 직접 담고 있는 요소 가운데 가장 작은 글자 */
  let smallestText = Infinity;

  for (const element of document.body.querySelectorAll("*")) {
    const hasText = [...element.childNodes].some(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim()
    );

    if (hasText && isShown(element)) {
      smallestText = Math.min(
        smallestText,
        parseFloat(getComputedStyle(element).fontSize)
      );
    }
  }

  const nameOf = (element) =>
    (element.getAttribute("aria-label") ?? element.innerText ?? "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 24);

  /* 줄글 안에 섞인 링크인가. 같은 줄에 다른 글자가 있으면 그렇다.
     이런 링크는 줄 높이를 따르므로 누르는 칸으로 세지 않고 따로 센다. */
  const isInSentence = (element) => {
    for (let node = element; node.parentElement; node = node.parentElement) {
      const parent = node.parentElement;

      const hasOtherText = [...parent.childNodes].some(
        (sibling) =>
          sibling !== node &&
          sibling.nodeType === Node.TEXT_NODE &&
          /[\p{L}\p{N}]/u.test(sibling.textContent)
      );

      if (hasOtherText) return true;
      if (getComputedStyle(parent).display !== "inline") return false;
    }

    return false;
  };

  /* 누르는 칸의 높이. 줄글처럼 놓인 링크는 줄마다의 상자 가운데 가장 큰 것을 본다. */
  let smallestTarget = Infinity;
  let smallestTargetText = "";
  let targets = 0;
  let textLinks = 0;
  const textLinkSamples = [];

  for (const element of document.body.querySelectorAll(
    "a, button, summary, input, textarea, select"
  )) {
    if (!isShown(element)) continue;

    const isInline = getComputedStyle(element).display === "inline";

    if (isInline && isInSentence(element)) {
      textLinks += 1;
      if (textLinkSamples.length < 60) textLinkSamples.push(nameOf(element));
      continue;
    }

    const height = isInline
      ? Math.max(...[...element.getClientRects()].map((rect) => rect.height))
      : element.getBoundingClientRect().height;

    targets += 1;

    if (height < smallestTarget) {
      smallestTarget = height;
      smallestTargetText = nameOf(element);
    }
  }

  return {
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    height: document.documentElement.scrollHeight,
    smallestText,

    /* 반올림해서 40 이 되는 39.5 를 40 으로 적지 않도록 소수 첫째 자리까지 둔다. */
    smallestTarget: Math.round(smallestTarget * 10) / 10,
    smallestTargetText,
    targets,
    textLinks,
    textLinkSamples,
  };
}

function landmark([selector, textSelector]) {
  const element = document.querySelector(selector);
  if (!element) return null;

  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(
    (textSelector && element.querySelector(textSelector)) || element
  );

  return {
    top: Math.round(rect.top + window.scrollY),
    height: Math.round(rect.height),
    width: Math.round(rect.width),
    fontSize: parseFloat(style.fontSize),
    fontWeight: Number(style.fontWeight),
  };
}

/* 접근성 검사. 어긴 규칙과 그런 곳의 수를 돌려준다. */
async function findViolations(page) {
  await page.evaluate(axe.source);

  return page.evaluate(async () => {
    const { violations } = await window.axe.run(document, {
      resultTypes: ["violations"],
    });

    return violations.map((item) => ({
      rule: item.id,
      places: item.nodes.length,
    }));
  });
}

/* 게임 화면: 세로로 넘치는 만큼과 입력창의 아래 끝.
   낮은 화면에서는 문서가 아니라 main 의 안쪽이 위아래로 움직이므로 함께 본다. */
function playFit() {
  const input = document.querySelector("form input");
  const areas = document.querySelectorAll("main, main > div");

  return {
    overflow: Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      ...Array.from(areas, (area) => area.scrollHeight - area.clientHeight)
    ),
    inputBottom: input ? Math.round(input.getBoundingClientRect().bottom) : null,
    inputHeight: input ? Math.round(input.getBoundingClientRect().height) : null,
  };
}

/* ========================================
   열어서 재기
======================================== */

if (!CHROME) {
  console.error("Chrome 을 찾지 못했습니다. CHROME=/경로 로 알려 주세요.");
  process.exit(1);
}

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--mute-audio", "--hide-scrollbars"],
});

async function open(width, height, path) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "ko-KR",

    /* 첫 화면 제목의 순위가 움직이는 도중에 재거나 찍지 않는다. (RollingRank.tsx) */
    reducedMotion: "reduce",
  });

  const page = await context.newPage();

  /* 배경 음악과 목소리 파일 때문에 다 받았다는 신호(load)가 늦거나 오지 않을 수 있다.
     글이 보이고 글꼴을 다 받을 때까지만 기다린다. */
  await page.goto(`${BASE}${path}`, {
    waitUntil: "domcontentloaded",
    timeout: 120_000,
  });
  await page.waitForSelector("h1, h2, [data-dialogue]", { timeout: 120_000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForTimeout(2000);

  return { context, page };
}

const rows = [];

for (const [path, name] of PAGES) {
  const row = { path, name, widths: {} };

  await Promise.all(
    WIDTHS.map(async (width) => {
      const { context, page } = await open(width, PHONE.height, path);

      row.widths[width] = await page.evaluate(measure);

      if (width === PHONE.width) row.violations = await findViolations(page);

      await context.close();
    })
  );

  rows.push(row);
  console.log(
    name.padEnd(8),
    WIDTHS.map((width) => `${width}px 넘침 ${row.widths[width].overflow}`).join(" · "),
    `· 접근성 위반 ${row.violations.length}`,
    row.violations.map((item) => `${item.rule} ${item.places}곳`).join(", ")
  );
}

/* 390×844 에서 첫 화면의 자리와 그림 */
mkdirSync("assets/readme", { recursive: true });
mkdirSync("docs", { recursive: true });

const { context, page } = await open(PHONE.width, PHONE.height, "/");

const landmarks = [];

for (const [selector, name, textSelector] of LANDMARKS) {
  const found = await page.evaluate(landmark, [selector, textSelector]);

  if (found) landmarks.push({ name, ...found });
}

const shots = [
  ["phone-home", "첫 화면", async () => page.evaluate(() => window.scrollTo(0, 0))],
  [
    "phone-findings",
    "이번 주 AI 답을 세어 본 것",
    async () =>
      page.evaluate(() =>
        document
          .querySelector("main > section:nth-of-type(2)")
          .scrollIntoView({ block: "start" })
      ),
  ],
  [
    "phone-after",
    "한 판이 끝나면",
    async () =>
      page.evaluate(() =>
        [...document.querySelectorAll("h2")]
          .find((title) => title.textContent.includes("한 판이 끝나면"))
          .closest("section")
          .scrollIntoView({ block: "start" })
      ),
  ],
];

for (const [file, , go] of shots) {
  await go();
  await page.waitForTimeout(700);
  await page.screenshot({
    path: join("assets/readme", `${file}.jpg`),
    type: "jpeg",
    quality: 85,
  });
}

await context.close();

const play = await open(PHONE.width, PHONE.height, "/play/1");

await play.page.waitForTimeout(1500);
await play.page.screenshot({
  path: "assets/readme/phone-play.jpg",
  type: "jpeg",
  quality: 85,
});
await play.context.close();

/* 게임 화면이 한 화면에 들어오는지 */
const fits = await Promise.all(
  PLAY_SIZES.map(async ([width, height]) => {
    const opened = await open(width, height, "/play/1");
    const fit = await opened.page.evaluate(playFit);

    await opened.context.close();

    return { width, height, ...fit };
  })
);

await browser.close();

/* ========================================
   글로 적기
======================================== */

const home = rows[0].widths[PHONE.width];
const all = rows.flatMap((row) => Object.values(row.widths));

const summary = {
  pages: rows.length,
  widths: WIDTHS,
  worstOverflow: Math.max(...all.map((item) => item.overflow)),
  smallestText: Math.min(...all.map((item) => item.smallestText)),
  smallestTarget: Math.min(...all.map((item) => item.smallestTarget)),
  lowestContrast: Math.min(...PAIRS.map(([, text, bg]) => contrast(text, bg))),
  violations: rows.reduce((sum, row) => sum + row.violations.length, 0),
  playFits: fits.every(
    (item) =>
      item.overflow <= 0 &&
      item.inputBottom !== null &&
      item.inputBottom <= item.height
  ),
};

const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

/* 굵기를 따로 정하지 않은 글자(400)는 불러온 글꼴 가운데 가장 가까운 700 으로 그려진다. */
const weightOf = (item) => (item.fontWeight >= 700 ? ` 굵기 ${item.fontWeight}` : "");

const lines = [
  "# 휴대폰 화면을 잰 값",
  "",
  `\`node scripts/phone-report.mjs ${BASE}\` 로 ${today}에 만든 파일입니다. 손으로 고치지 않습니다.`,
  "",
  `- 잰 화면 ${summary.pages}개 × 폭 ${WIDTHS.join(", ")}px`,
  `- 가로로 넘치는 곳: 가장 큰 값 ${summary.worstOverflow}px`,
  `- 가장 작은 글자: ${summary.smallestText}px`,
  `- 가장 작은 누르는 칸의 높이: ${summary.smallestTarget}px (접힌 곳을 모두 펼친 상태. 줄글 안에 섞인 글자 링크는 빼고)`,
  `- 바탕색과 글자색 ${PAIRS.length}짝의 대비 가운데 가장 낮은 값: ${summary.lowestContrast.toFixed(1)}:1 (화면에서 읽지 않고 색 값으로 계산)`,
  `- 접근성 검사 도구 [axe-core](https://github.com/dequelabs/axe-core) ${axe.version}로 찾은 위반: ${summary.violations}건 (화면 ${summary.pages}개, 폭 ${PHONE.width}px)`,
  "",
  `## 첫 화면, ${PHONE.width}×${PHONE.height}`,
  "",
  `접힌 곳을 모두 펼친 전체 높이 ${home.height.toLocaleString("en-US")}px, 가로 넘침 ${home.overflow}px. 아래 자리는 펼치지 않고 처음 연 화면에서 잰 값입니다.`,
  "",
  "| 위에서 | 보이는 것 | 크기 |",
  "|---|---|---|",
  ...landmarks.map(
    (item) =>
      `| ${item.top.toLocaleString("en-US")}px | ${item.name} | 높이 ${item.height}px, 글자 ${item.fontSize}px${weightOf(item)} |`
  ),
  "",
  "## 게임 화면이 한 화면에 들어오는지",
  "",
  "대화 화면은 스크롤 없이 쓰도록 만들었습니다. 입력창의 아래 끝이 화면 높이보다 위에 있어야 합니다.",
  "",
  "| 휴대폰 크기 | 세로로 넘치는 만큼 | 입력창의 아래 끝 | 입력창 높이 |",
  "|---|---|---|---|",
  ...fits.map(
    (item) =>
      `| ${item.width}×${item.height} | ${Math.max(0, item.overflow)}px | 위에서 ${item.inputBottom}px | ${item.inputHeight}px |`
  ),
  "",
  "## 화면마다",
  "",
  `| 화면 | 주소 | ${WIDTHS.map((width) => `${width}px 넘침`).join(" | ")} | 가장 작은 글자 | 가장 작은 누르는 칸 | 접근성 위반 |`,
  `|---|---|${WIDTHS.map(() => "---").join("|")}|---|---|---|`,
  ...rows.map((row) => {
    const items = Object.values(row.widths);
    const target = items.reduce((a, b) =>
      b.smallestTarget < a.smallestTarget ? b : a
    );

    return `| ${row.name} | \`${row.path}\` | ${WIDTHS.map((width) => `${row.widths[width].overflow}px`).join(" | ")} | ${Math.min(...items.map((item) => item.smallestText))}px | ${target.smallestTarget}px (${target.smallestTargetText}) | ${row.violations.map((item) => `${item.rule} ${item.places}곳`).join(", ") || "0건"} |`;
  }),
  "",
  "## 바탕색과 글자색의 대비",
  "",
  "화면에서 읽은 값이 아니라 [designTokens.ts](../src/app/designTokens.ts)의 색 값으로 계산했습니다. 입력창의 안내 글처럼 옅게 쓴 글자는 이 표에 없습니다.",
  "",
  "| 쓰는 곳 | 글자 | 바탕 | 대비 |",
  "|---|---|---|---|",
  ...PAIRS.map(
    ([name, text, bg]) =>
      `| ${name} | \`${text}\` | \`${bg}\` | ${contrast(text, bg).toFixed(1)}:1 |`
  ),
  "",
  "## 찍은 화면",
  "",
  ...shots.map(([file, name]) => `- ${name}: \`assets/readme/${file}.jpg\``),
  "- 게임 화면: `assets/readme/phone-play.jpg`",
  "",
];

writeFileSync("docs/phone-report.md", lines.join("\n"));
writeFileSync(
  "docs/phone-report.json",
  `${JSON.stringify({ measuredOn: today, base: BASE, summary, landmarks, fits, rows }, null, 2)}\n`
);

console.log(summary);
