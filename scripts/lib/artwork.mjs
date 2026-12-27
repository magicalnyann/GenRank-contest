import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { ROOT } from "./env.mjs";

/* ========================================
   캐릭터 표정 그림으로 엔딩 일러스트, SD 캐릭터, 링크 미리보기 합성하기

   배경과 장식은 SVG 로 그리고, 캐릭터는 틀 위로 튀어나오게 얹는다.
======================================== */

const INK = "#100B19";
const FONT = "NanumSquare, NanumGothic, sans-serif";

const svg = (width, height, body, defs = "") =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>${defs}</defs>${body}</svg>`
  );

const points = (list) => list.map(([x, y]) => `${x},${y}`).join(" ");

/* 만들 때마다 같은 그림이 나오도록 씨앗이 정해진 난수를 쓴다. */
function seeded(seed) {
  let state = seed * 2654435761;

  return () => {
    state = (state + 0x6d2b79f5) | 0;

    let value = Math.imul(state ^ (state >>> 15), 1 | state);

    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/* ========================================
   아이콘

   화면에 쓰는 lucide 아이콘을 스티커처럼 그린다.
   선으로만 된 그림이라, 색을 채울 몸통과 그 위에 그을 선을 나눠 적는다.
     숫자  lucide 아이콘에서 그 순서에 있는 도형
     문자  직접 적은 path

     body    색을 채우고 검은 테두리를 두른다
     detail  몸통 위에 긋는 검은 선
     accent  몸통 밖에 긋는 색 선
======================================== */

const require = createRequire(join(ROOT, "package.json"));

const ICONS = {
  soup: { accent: [0, 1, 4, 2, 5], body: [3] },
  drumstick: { body: [1, 0] },
  flame: { body: [0] },
  handbag: { accent: [1], body: [0] },
  "gamepad-2": { body: [4], detail: [0, 1, 2, 3] },
  smartphone: { body: [0], detail: [1] },
  megaphone: { body: [1, 0], detail: [2] },
  "user-x": { body: ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2z", 1], accent: [2, 3] },
  "phone-call": { accent: [0, 1], body: [2] },
  gavel: { body: [0, "M8.5 7.5l5-5 8 8-5 5z"], accent: [1, 3] },
  swords: { body: [1, 2], accent: [0, 3, 4, 5, 6, 7] },
  presentation: { accent: [2, 0], body: ["M3 3h18v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"] },
  "rotate-ccw-clock": {
    body: ["M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0z"],
    detail: [2],
    accent: [1],
  },
  heart: { body: [0] },
  "heart-crack": { body: [1], detail: [0] },
  zap: { body: [0] },
  baseball: {
    body: ["M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0z"],
    detail: ["M5.6 5.2a10 10 0 0 1 0 13.6", "M18.4 5.2a10 10 0 0 0 0 13.6"],
  },
};

async function iconNodes(name) {
  if (name === "baseball") return [];

  const dir = join(require.resolve("lucide-react/package.json"), "..");
  const file = join(dir, "dist", "esm", "icons", `${name}.mjs`);
  const { __iconData } = await import(pathToFileURL(file).href);

  return __iconData.node;
}

/* 가운데가 (x, y), 크기가 size(px) 인 아이콘 */
async function sticker(name, { x, y, size, rotate = 0, fill, line = INK, opacity = 1 }) {
  const nodes = await iconNodes(name);
  const { body = [], detail = [], accent = [] } = ICONS[name];

  const draw = (list) =>
    list
      .map((item) => {
        if (typeof item === "string") return `<path d="${item}"/>`;

        const [tag, attributes] = nodes[item];

        const text = Object.entries(attributes)
          .filter(([key]) => key !== "key")
          .map(([key, value]) => `${key}="${value}"`)
          .join(" ");

        return `<${tag} ${text}/>`;
      })
      .join("");

  const scale = size / 24;

  return `<g opacity="${opacity}" transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale}) translate(-12 -12)" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <g stroke="${line}" stroke-width="5">${draw(accent)}<g fill="${line}">${draw(body)}</g></g>
    <g stroke="${fill}" stroke-width="2.1">${draw(accent)}</g>
    <g stroke="${line}" stroke-width="1.5" fill="${fill}">${draw(body)}</g>
    <g stroke="${line}" stroke-width="1.9">${draw(detail)}</g>
  </g>`;
}

/* ========================================
   배경 무늬
======================================== */

/* 한 점에서 퍼지는 부채꼴 */
function rays({ x, y, count, radius, color, opacity, share = 0.5, offset = 0 }) {
  const step = (Math.PI * 2) / count;

  return Array.from({ length: count }, (_, index) => {
    const from = index * step + offset;
    const to = from + step * share;

    return `<polygon points="${points([
      [x, y],
      [x + Math.cos(from) * radius, y + Math.sin(from) * radius],
      [x + Math.cos(to) * radius, y + Math.sin(to) * radius],
    ])}" fill="${color}" opacity="${opacity}"/>`;
  }).join("");
}

/* 만화의 집중선. 바깥에서 가운데 타원까지 좁아진다. */
function focusLines({ width, height, x, y, inner, color, count, random }) {
  const outer = Math.hypot(width, height);

  return Array.from({ length: count }, (_, index) => {
    const angle = ((index + random() * 0.8) / count) * Math.PI * 2;
    const thick = 0.006 + random() * 0.026;
    const reach = inner * (0.9 + random() * 0.55);

    return `<polygon points="${points([
      [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 1.15],
      [x + Math.cos(angle - thick) * outer, y + Math.sin(angle - thick) * outer],
      [x + Math.cos(angle + thick) * outer, y + Math.sin(angle + thick) * outer],
    ])}" fill="${color}"/>`;
  }).join("");
}

const dots = (id, size, radius, color) =>
  `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="${color}"/></pattern>`;

function confetti({ width, height, count, random, colors }) {
  return Array.from({ length: count }, () => {
    const x = Math.round(random() * width);
    const y = Math.round(random() * height);
    const size = 12 + random() * 18;
    const color = colors[Math.floor(random() * colors.length)];
    const turn = Math.round(random() * 360);
    const kind = random();

    const shape =
      kind < 0.5
        ? `<rect x="${-size / 2}" y="${-size / 3.4}" width="${size}" height="${size / 1.7}"/>`
        : kind < 0.8
          ? `<circle r="${size / 2.6}"/>`
          : `<polygon points="0,${-size / 1.7} ${size / 1.9},${size / 2.4} ${-size / 1.9},${size / 2.4}"/>`;

    return `<g transform="translate(${x} ${y}) rotate(${turn})" fill="${color}" stroke="${INK}" stroke-width="3" stroke-linejoin="round">${shape}</g>`;
  }).join("");
}

/* ========================================
   캐릭터 얹기
======================================== */

/* 캐릭터를 width × height 화면의 제자리에 놓은 그림 */
async function placeCharacter(sharp, path, { view, width, height, bottomY, scale, centerX }) {
  const image = sharp(path);
  const meta = await image.metadata();

  /* 화면 밖으로 나가는 부분은 잘라 낸다. */
  const left = centerX - view.x * scale;
  const cutLeft = Math.max(view.left ?? 0, Math.ceil(-left / scale));
  const cutRight = Math.min(view.right ?? meta.width, Math.floor((width - left) / scale));

  /* 원본에 남아 있는 희미한 빛 번짐은 지운다. */
  const { data, info } = await image
    .extract({
      left: cutLeft,
      top: view.top,
      width: cutRight - cutLeft,
      height: view.bottom - view.top,
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let index = 3; index < data.length; index += 4) {
    data[index] = Math.max(0, Math.min(255, (data[index] - 96) * 1.7));
  }

  const part = await sharp(data, { raw: info })
    .resize({ width: Math.round((cutRight - cutLeft) * scale) })
    .png()
    .toBuffer({ resolveWithObject: true });

  return sharp({
    create: { width, height, channels: 4, background: "#00000000" },
  })
    .composite([
      {
        input: part.data,
        left: Math.max(0, Math.round(left + cutLeft * scale)),
        top: Math.round(bottomY - part.info.height),
      },
    ])
    .png()
    .toBuffer();
}

/* 그림의 윤곽을 grow(px) 만큼 넓혀 한 가지 색으로 채운 그림 */
async function silhouette(sharp, layer, { width, height, grow, color, dx = 0, dy = 0 }) {
  /* 흐리게 번진 만큼까지 진하게 만들면 윤곽이 바깥으로 넓어진다. */
  const spread = await sharp(layer)
    .extractChannel("alpha")
    .blur(Math.max(0.5, grow / 1.5))
    .toColourspace("b-w")
    .raw()
    .toBuffer();

  const mask = await sharp(spread, { raw: { width, height, channels: 1 } })
    .linear(9, -9 * (grow > 0 ? 18 : 110))
    .toColourspace("b-w")
    .raw()
    .toBuffer();

  const filled = await sharp({
    create: { width, height, channels: 3, background: color },
  })
    .joinChannel(mask, { raw: { width, height, channels: 1 } })
    .png()
    .toBuffer();

  if (!dx && !dy) return filled;

  return sharp({ create: { width, height, channels: 4, background: "#00000000" } })
    .composite([
      {
        input: await sharp(filled)
          .extract({
            left: Math.max(0, -dx),
            top: Math.max(0, -dy),
            width: width - Math.abs(dx),
            height: height - Math.abs(dy),
          })
          .toBuffer(),
        left: Math.max(0, dx),
        top: Math.max(0, dy),
      },
    ])
    .png()
    .toBuffer();
}

/* 틀 안쪽과 틀 위쪽만 남긴다. 머리가 틀 밖으로 튀어나온 것처럼 보인다. */
async function clip(sharp, layer, { width, height, mask }) {
  return sharp(layer)
    .composite([{ input: svg(width, height, mask), blend: "dest-in" }])
    .png()
    .toBuffer();
}

async function popOut(sharp, path, options) {
  const { width, height, mask, glitch = false, outline = 9 } = options;
  const size = { width, height };
  const character = await placeCharacter(sharp, path, options);

  const layers = [];

  if (glitch) {
    layers.push(
      await silhouette(sharp, character, { ...size, grow: 4, color: "#00F0FF", dx: -20, dy: 8 }),
      await silhouette(sharp, character, { ...size, grow: 4, color: "#FF2E88", dx: 20, dy: -6 })
    );
  }

  layers.push(
    await silhouette(sharp, character, { ...size, grow: outline + 6, color: INK }),
    await silhouette(sharp, character, { ...size, grow: outline, color: "#FFFFFF" }),
    character
  );

  return Promise.all(
    layers.map(async (layer) => ({
      input: await clip(sharp, layer, { ...size, mask }),
      left: 0,
      top: 0,
    }))
  );
}

/* ========================================
   엔딩 일러스트 (800 × 1200)
======================================== */

const EMBLEMS = {
  success: { icon: "heart", fill: "#FF2E6E", back: "#FFFFFF" },
  failure: { icon: "heart-crack", fill: "#7C8DB5", back: "#1D2440" },
  special: { icon: "zap", fill: "#FFDF00", back: INK },
};

/* 배경에 뿌리는 아이콘 자리. 가운데 캐릭터를 가리지 않는다. */
const ICON_SPOTS = [
  [92, 120, 104, -16],
  [706, 150, 116, 14],
  [118, 1040, 132, 12],
  [694, 1030, 124, -14],
  [262, 1128, 84, -10],
  [560, 1132, 88, 16],
  [400, 66, 70, 8],
];

async function endingBackground(sharp, ending, { W, H, random, load }) {
  const { type, color, icon } = ending;

  const icons = (options) =>
    Promise.all(
      ICON_SPOTS.map(([x, y, size, rotate]) =>
        sticker(icon, { x, y, size, rotate, ...options })
      )
    ).then((list) => list.join(""));

  if (type === "success") {
    return [
      {
        input: svg(
          W,
          H,
          `<rect width="${W}" height="${H}" fill="${color}"/>
           ${rays({ x: 400, y: 560, count: 22, radius: 1100, color: "#FFFFFF", opacity: 0.3 })}
           <rect width="${W}" height="${H}" fill="url(#dot)" opacity="0.35"/>
           ${confetti({ width: W, height: H, count: 46, random, colors: ["#FFFFFF", "#FFDF00", "#00E5FF", "#FF2E88", "#67FFBB"] })}
           ${await icons({ fill: "#FFFFFF" })}`,
          dots("dot", 26, 7, "#FFFFFF")
        ),
      },
    ];
  }

  if (type === "failure") {
    /* 스테이지 배경을 흐리고 어둡게. 벽의 그림이나 간판이 알아보이지 않는다. */
    const photo = await sharp(load(`backgrounds/stage0${ending.stageId}.png`))
      .extract({ left: 0, top: 520, width: 760, height: 1140 })
      .resize(W, H)
      .blur(26)
      .modulate({ saturation: 0.35, brightness: 0.62 })
      .toBuffer();

    const rain = Array.from({ length: 70 }, () => {
      const x = random() * (W + 300) - 100;
      const y = random() * H;
      const length = 60 + random() * 130;

      return `<line x1="${x}" y1="${y}" x2="${x - length * 0.32}" y2="${y + length}" stroke="#CFE0FF" stroke-width="${2 + random() * 3}" stroke-linecap="round" opacity="${0.16 + random() * 0.24}"/>`;
    }).join("");

    return [
      { input: photo },
      {
        input: svg(
          W,
          H,
          `<rect width="${W}" height="${H}" fill="#161C38" opacity="0.8"/>
           <rect width="${W}" height="${H}" fill="url(#dot)" opacity="0.16"/>
           ${await icons({ fill: "#5B6688", opacity: 0.55 })}
           ${rain}`,
          dots("dot", 22, 5, "#9FB4E8")
        ),
      },
    ];
  }

  return [
    {
      input: svg(
        W,
        H,
        `<rect width="${W}" height="${H}" fill="#DC004C"/>
         <rect width="${W}" height="${H}" fill="url(#dot)" opacity="0.3"/>
         ${focusLines({ width: W, height: H, x: 400, y: 540, inner: 330, color: "#FFDF00", count: 64, random })}
         ${focusLines({ width: W, height: H, x: 400, y: 540, inner: 420, color: INK, count: 58, random })}
         ${await icons({ fill: color })}`,
        dots("dot", 24, 7, "#FF7AB8")
      ),
    },
  ];
}

const PANEL_FILL = {
  success: { fill: "#FFF6C2", dot: "#FFC400", border: "#FFFFFF" },
  failure: { fill: "#5D6C9A", dot: "#24305A", border: "#C9D4F2" },
  special: { fill: "#FFB21A", dot: "#E02A00", border: "#FFDF00" },
};

export async function composeEnding(sharp, ending, load) {
  const W = 800;
  const H = 1200;
  const random = seeded(ending.stageId * 10 + ending.type.length);
  const { view } = ending.art;

  /* 살짝 기울어진 틀 */
  const panel = [
    [52, 372],
    [742, 330],
    [752, 900],
    [44, 928],
  ];

  const bottomY = 935;
  const headRoom = 750;
  const scale = Math.min(
    headRoom / (view.bottom - view.top),
    640 / view.head
  );

  const style = PANEL_FILL[ending.type];
  const emblem = EMBLEMS[ending.type];

  const frame = svg(
    W,
    H,
    `<polygon points="${points(panel.map(([x, y]) => [x + 14, y + 16]))}" fill="${INK}"/>
     <polygon points="${points(panel)}" fill="${style.fill}"/>
     <polygon points="${points(panel)}" fill="url(#dot)" opacity="0.4"/>
     <clipPath id="in"><polygon points="${points(panel)}"/></clipPath>
     <g clip-path="url(#in)">${rays({ x: 400, y: 640, count: 18, radius: 700, color: "#FFFFFF", opacity: ending.type === "failure" ? 0.08 : 0.38 })}</g>
     <polygon points="${points(panel)}" fill="none" stroke="${INK}" stroke-width="30" stroke-linejoin="round"/>
     <polygon points="${points(panel)}" fill="none" stroke="${style.border}" stroke-width="16" stroke-linejoin="round"/>`,
    dots("dot", 20, 5, style.dot)
  );

  /* 캐릭터 위로 다시 그리는 틀의 양옆과 아래. 위쪽 테두리 바로 아래에서 시작한다. */
  const edge = [
    [panel[0][0], panel[0][1] + 15],
    panel[3],
    panel[2],
    [panel[1][0], panel[1][1] + 15],
  ];
  const border = svg(
    W,
    H,
    `<polyline points="${points(edge)}" fill="none" stroke="${INK}" stroke-width="30" stroke-linejoin="round"/>
     <polyline points="${points(edge)}" fill="none" stroke="${style.border}" stroke-width="16" stroke-linejoin="round"/>
     <circle cx="406" cy="926" r="82" fill="${INK}"/>
     <circle cx="400" cy="918" r="78" fill="${emblem.back}" stroke="${INK}" stroke-width="10"/>
     <circle cx="400" cy="918" r="64" fill="none" stroke="${emblem.fill}" stroke-width="6"/>
     ${await sticker(emblem.icon, { x: 400, y: 922, size: 84, fill: emblem.fill })}`
  );

  const mask = `<polygon points="${points(panel)}" fill="#fff"/><polygon points="${points(
    [[0, 0], [W, 0], panel[1], panel[0]]
  )}" fill="#fff"/>`;

  return sharp({ create: { width: W, height: H, channels: 3, background: INK } }).composite([
    ...(await endingBackground(sharp, ending, { W, H, random, load })),
    { input: frame },
    ...(await popOut(sharp, load(ending.art.file), {
      view,
      width: W,
      height: H,
      bottomY,
      scale,
      centerX: 400,
      mask,
      glitch: ending.type === "special",
    })),
    { input: border },
  ]);
}

/* ========================================
   SD 캐릭터 (384 × 384, 배경 투명)
======================================== */

export async function composeBadge(sharp, stage, load) {
  const SIZE = 384;
  const { view } = stage.face;
  const circle = { x: 192, y: 214, r: 146 };

  const scale = Math.min(336 / (view.bottom - view.top), 272 / view.head);

  const back = svg(
    SIZE,
    SIZE,
    `<circle cx="${circle.x + 5}" cy="${circle.y + 8}" r="${circle.r + 10}" fill="${INK}"/>
     <circle cx="${circle.x}" cy="${circle.y}" r="${circle.r}" fill="${stage.color}" stroke="${INK}" stroke-width="22"/>
     <circle cx="${circle.x}" cy="${circle.y}" r="${circle.r}" fill="${stage.color}" stroke="#FFFFFF" stroke-width="11"/>
     <circle cx="${circle.x}" cy="${circle.y}" r="${circle.r - 6}" fill="url(#dot)" opacity="0.3"/>`,
    dots("dot", 16, 4, "#FFFFFF")
  );

  /* 원의 안쪽과, 원의 폭만큼만 그 위쪽 */
  const mask = `<circle cx="${circle.x}" cy="${circle.y}" r="${circle.r}" fill="#fff"/><rect x="${circle.x - circle.r}" y="0" width="${circle.r * 2}" height="${circle.y}" fill="#fff"/>`;

  const arc = `M${circle.x - circle.r} ${circle.y}A${circle.r} ${circle.r} 0 0 0 ${circle.x + circle.r} ${circle.y}`;

  const image = await sharp({
    create: { width: SIZE, height: SIZE, channels: 4, background: "#00000000" },
  })
    .composite([
      { input: back },
      ...(await popOut(sharp, load(stage.face.file), {
        view,
        width: SIZE,
        height: SIZE,
        bottomY: 366,
        scale,
        centerX: circle.x,
        mask,
        outline: 5,
      })),
      {
        input: svg(
          SIZE,
          SIZE,
          `<path d="${arc}" fill="none" stroke="${INK}" stroke-width="22"/><path d="${arc}" fill="none" stroke="#FFFFFF" stroke-width="11"/>`
        ),
      },
    ])
    .png()
    .toBuffer();

  return sharp(image);
}

/* ========================================
   얼굴 스티커 (높이 400, 배경 투명)

   대결 목록에서 칸의 아래쪽 끝에 붙여 쓴다.
======================================== */

export async function composeHead(sharp, stage, load) {
  const W = 440;
  const H = 400;
  const { view } = stage.face;
  const scale = Math.min(374 / (view.bottom - view.top), 330 / view.head);

  /* 손에 든 물건을 빼려고 잘라 낸 자리. 칸의 바깥쪽 끝에 붙도록 그 바깥을 버린다. */
  const edgeOf = (x) => Math.round(W / 2 + (x - view.x) * scale);
  const from = view.left === undefined ? 0 : Math.max(0, edgeOf(view.left) + 3);
  const to = view.right === undefined ? W : Math.min(W, edgeOf(view.right) - 3);

  const image = await sharp({
    create: { width: W, height: H, channels: 4, background: "#00000000" },
  })
    .composite(
      await popOut(sharp, load(stage.face.file), {
        view,
        width: W,
        height: H,
        bottomY: H,
        scale,
        centerX: W / 2,
        mask: `<rect width="${W}" height="${H}" fill="#fff"/>`,
        outline: 6,
      })
    )
    .png()
    .toBuffer();

  return sharp(image).extract({ left: from, top: 0, width: to - from, height: H });
}

/* ========================================
   링크 미리보기 (1200 × 630)
======================================== */

const escape = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* 두꺼운 테두리가 있는 제목 글자 */
function title(text, { x, y, size, fill = "#FFFFFF", anchor = "start" }) {
  const common = `x="${x}" y="${y}" font-family="${FONT}" font-weight="800" font-size="${size}" text-anchor="${anchor}" letter-spacing="-2"`;

  return `<text ${common} transform="translate(6 8)" fill="${INK}" stroke="${INK}" stroke-width="${size / 5}" stroke-linejoin="round">${escape(text)}</text>
    <text ${common} fill="${INK}" stroke="${INK}" stroke-width="${size / 5}" stroke-linejoin="round">${escape(text)}</text>
    <text ${common} fill="${fill}">${escape(text)}</text>`;
}

function label(text, { x, y, size, fill, color = INK, pad = 26 }) {
  const width = [...text].reduce(
    (sum, char) => sum + (/[ -~]/.test(char) ? 0.6 : 0.96) * size,
    pad * 2
  );

  return `<g><rect x="${x + 5}" y="${y + 7}" width="${width}" height="${size * 1.75}" rx="16" fill="${INK}"/>
    <rect x="${x}" y="${y}" width="${width}" height="${size * 1.75}" rx="16" fill="${fill}" stroke="${INK}" stroke-width="7"/>
    <text x="${x + width / 2}" y="${y + size * 1.22}" font-family="${FONT}" font-weight="800" font-size="${size}" fill="${color}" text-anchor="middle">${escape(text)}</text></g>`;
}

/* 글자를 1px 크기로 적었을 때의 폭 */
const widthOf = (text) =>
  [...text].reduce(
    (sum, char) =>
      sum + (char === " " ? 0.3 : /[ -~]/.test(char) ? 0.62 : 0.87),
    0
  );

/* 포스터에서 상대 일곱 명이 모인 자리 */
const posterOf = (sharp, load, { height }) =>
  sharp(load("backgrounds/main.png"))
    .extract({ left: 0, top: 30, width: 941, height: 1120 })
    .resize({ height })
    .toBuffer();

const logoOf = (sharp, load, width) =>
  sharp(load("ui/main_title.png"))
    .trim()
    .resize({ width })
    .toBuffer({ resolveWithObject: true });

export async function composeOg(sharp, card, load) {
  const W = 1200;
  const H = 630;

  const base = svg(
    W,
    H,
    `<rect width="${W}" height="${H}" fill="${card.color}"/>
     ${rays({ x: 850, y: 330, count: 26, radius: 1300, color: "#FFFFFF", opacity: 0.3 })}
     <rect width="${W}" height="${H}" fill="url(#dot)" opacity="0.28"/>`,
    dots("dot", 24, 6, "#FFFFFF")
  );

  const paper = () =>
    sharp({ create: { width: W, height: H, channels: 3, background: INK } });

  /* 메인: 포스터 그림과 로고 */
  if (!card.title) {
    const logo = await logoOf(sharp, load, 620);

    return paper().composite([
      { input: base },
      { input: await posterOf(sharp, load, { height: 630 }), left: W - 529, top: 0 },
      {
        input: svg(
          W,
          H,
          `<rect x="${W - 541}" y="0" width="14" height="${H}" fill="${INK}"/>
           ${label("말로 최애를 바꾸는 설득 게임", { x: 60, y: 400, size: 36, fill: "#FFFFFF" })}
           ${label("상대는 GenRank.com 순위로 버팁니다", { x: 60, y: 490, size: 26, fill: "#00E5E5" })}`
        ),
      },
      { input: logo.data, left: 28, top: Math.round(220 - logo.info.height / 2) },
    ]);
  }

  const panel = [
    [716, 120],
    [1150, 84],
    [1164, 572],
    [704, 596],
  ];

  const mask = `<polygon points="${points(panel)}" fill="#fff"/><polygon points="${points([
    [560, 0],
    [W, 0],
    panel[1],
    panel[0],
  ])}" fill="#fff"/>`;

  const edge = points([
    [panel[0][0], panel[0][1] + 13],
    panel[3],
    panel[2],
    [panel[1][0], panel[1][1] + 13],
  ]);

  const picture = async () => {
    /* 인물이 정해지지 않은 화면은 포스터를 틀 안에 넣는다. */
    if (!card.portrait) {
      const poster = await sharp(load("backgrounds/main.png"))
        .extract({ left: 0, top: 30, width: 941, height: 1060 })
        .resize({ width: 470 })
        .extract({ left: 0, top: 0, width: 470, height: 520 })
        .toBuffer();

      const placed = await sharp({
        create: { width: W, height: H, channels: 4, background: "#00000000" },
      })
        .composite([{ input: poster, left: 700, top: 80 }])
        .png()
        .toBuffer();

      return [
        {
          input: await clip(sharp, placed, {
            width: W,
            height: H,
            mask: `<polygon points="${points(panel)}" fill="#fff"/>`,
          }),
        },
      ];
    }

    const { view } = card.portrait;

    return popOut(sharp, load(card.portrait.file), {
      view,
      width: W,
      height: H,
      bottomY: 600,
      scale: Math.min(545 / (view.bottom - view.top), 430 / view.head),
      centerX: 934,
      mask,
      outline: 7,
    });
  };

  /* 왼쪽 칸(620px)을 채우는 크기 */
  const lines = card.title;
  const size = Math.min(
    lines.length > 1 ? 84 : 104,
    Math.floor(620 / Math.max(...lines.map(widthOf)))
  );

  const firstY = lines.length > 1 ? 222 : 250;
  const lineHeight = Math.round(size * 1.2);
  const belowTitle = firstY + lineHeight * (lines.length - 1) + 50;

  const details = card.versus
    ? `${label(card.versus[0], { x: 56, y: 320, size: 40, fill: "#FFFFFF" })}
       ${title("→", { x: 64, y: 470, size: 54, fill: "#FFDF00" })}
       ${label(card.versus[1], { x: 150, y: 410, size: 40, fill: "#00E5E5" })}`
    : card.labels
        .map((text, index) =>
          label(text, {
            x: 56,
            y: belowTitle + index * 74,
            size: 32,
            fill: "#FFFFFF",
          })
        )
        .join("");

  return paper().composite([
    { input: base },
    {
      input: svg(
        W,
        H,
        `<polygon points="${points(panel.map(([x, y]) => [x + 12, y + 14]))}" fill="${INK}"/>
         <polygon points="${points(panel)}" fill="#FFF6C2"/>
         <polygon points="${points(panel)}" fill="url(#dot)" opacity="0.5"/>
         <polygon points="${points(panel)}" fill="none" stroke="${INK}" stroke-width="26" stroke-linejoin="round"/>
         <polygon points="${points(panel)}" fill="none" stroke="#FFFFFF" stroke-width="13" stroke-linejoin="round"/>`,
        dots("dot", 20, 5, "#FFC400")
      ),
    },
    ...(await picture()),
    {
      input: svg(
        W,
        H,
        `<polyline points="${edge}" fill="none" stroke="${INK}" stroke-width="26" stroke-linejoin="round"/>
         <polyline points="${edge}" fill="none" stroke="#FFFFFF" stroke-width="13" stroke-linejoin="round"/>
         ${label(card.kicker, { x: 56, y: 58, size: 34, fill: "#FFDF00" })}
         ${lines.map((line, index) => title(line, { x: 58, y: firstY + lineHeight * index, size })).join("")}
         ${details}
         ${title("최애뺏기!", { x: 58, y: 588, size: 46, fill: "#FFDF00" })}
         ${label("AI 설득 게임", { x: 300, y: 538, size: 28, fill: "#FFFFFF", pad: 20 })}`
      ),
    },
  ]);
}
