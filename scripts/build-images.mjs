#!/usr/bin/env node
import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";

import { ROOT } from "./lib/env.mjs";
import {
  composeBadge,
  composeHead,
  composeOg,
  composeStandIn,
} from "./lib/artwork.mjs";
import {
  OG_CARDS,
  OG_DEFAULT,
  STAGES,
  STAND_INS,
} from "./lib/artwork-plan.mjs";
import { composeAppleIcon, composeFavicon, composeIcon } from "./lib/icons.mjs";

/* ========================================
   최애뺏기! - 웹용 이미지 만들기

     npm run images            바뀐 것만 만든다
     npm run images -- --force 모두 다시 만든다

   assets/images   원본 PNG. 그림을 바꿀 때는 이 폴더의 파일을 바꾼다.
   public/images   이 스크립트가 만드는 WebP. 손으로 고치지 않는다.
   src/app         브라우저 탭과 홈 화면 아이콘 (favicon.ico, icon.png, apple-icon.png)

   도감 그림은 이름이 정해져 있다. 한 장마다 크게 보는 그림과
   목록에 늘어놓는 작은 그림(_card)을 만든다.

     assets/images/endings/stage01_success.png  (failure, special, hidden 도 같다)
     assets/images/endings/player_normal.png    (주인공 엔딩)
     assets/images/taboos/stage01_taboo01.png   (역린 ID 가 S01_T01 인 그림)

   원본이 없는 SD 캐릭터(assets/images/characters/stage01_sd.png)와
   lib/artwork-plan.mjs 의 STAND_INS 에 적은 그림은 캐릭터 표정 그림으로 합성한다.
======================================== */

const SOURCE = join(ROOT, "assets", "images");
const OUTPUT = join(ROOT, "public", "images");
const FORCE = process.argv.includes("--force");

/* sharp 는 Next.js 와 함께 설치된다. */
const require = createRequire(join(ROOT, "package.json"));
const sharp = createRequire(require.resolve("next/package.json"))("sharp");

/* 화면에 나오는 크기에 맞춰 줄인다. 없으면 원본 크기를 쓴다. */
function maxWidthOf(name) {
  if (/^ui\/stage_sd_char/.test(name)) return 420;
  if (/^ui\//.test(name)) return 1100;
  if (/_sd\.png$/.test(name)) return 384;
  if (/^characters\/stage\dcard/.test(name)) return 1024;

  return null;
}

/* 도감 그림 (2:3) */
const BOOKS = {
  endings: ["success", "failure", "special"],
  taboos: [
    "taboo01",
    "taboo02",
    "taboo03",
    "taboo04",
    "taboo05",
    "taboo06",
    "taboo07",
  ],
};

const isBookPicture = (name) => name.split("/")[0] in BOOKS;

/* 히든 엔딩과 주인공 엔딩. 모자이크로도 보여 주지 않으므로 그림만 만든다. */
const isSecretEnding = (name) =>
  /^endings\/(stage\d+_hidden|player_\w+)\.png$/.test(name);

function listPng(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);

    if (entry.isDirectory()) return listPng(path);

    return entry.name.endsWith(".png") ? [path] : [];
  });
}

function modifiedAt(path) {
  try {
    return statSync(path).mtimeMs;
  } catch {
    return 0;
  }
}

/* inputs 가운데 하나라도 결과보다 나중에 바뀌었으면 다시 만든다. */
function isFresh(output, inputs) {
  const made = modifiedAt(output);

  return !FORCE && made > 0 && inputs.every((path) => modifiedAt(path) <= made);
}

const done = { made: 0, kept: 0, bytes: 0 };

async function build(output, inputs, make) {
  if (isFresh(output, inputs)) {
    done.kept += 1;
  } else {
    mkdirSync(dirname(output), { recursive: true });
    await make(output);
    done.made += 1;
    console.log(relative(ROOT, output));
  }

  done.bytes += statSync(output).size;
}

const webp = (image, quality) =>
  image.webp({ quality, alphaQuality: 90, effort: 5, smartSubsample: true });

/* 한꺼번에 돌리면 메모리를 많이 쓰므로 몇 개씩 나눠 처리한다. */
async function runAll(tasks, size = 4) {
  const queue = [...tasks];

  await Promise.all(
    Array.from({ length: size }, async () => {
      while (queue.length > 0) await queue.shift()();
    })
  );
}

const originals = listPng(SOURCE);
const has = (name) => originals.includes(join(SOURCE, name));

const PLAN_FILES = ["build-images.mjs", "lib/artwork.mjs", "lib/artwork-plan.mjs"].map(
  (name) => join(ROOT, "scripts", name)
);

const load = (name) => join(SOURCE, name);

const tasks = [];

/* ========================================
   원본을 줄이기만 하는 그림
======================================== */

for (const path of originals) {
  const name = relative(SOURCE, path);

  if (isBookPicture(name)) continue;

  const width = maxWidthOf(name);

  tasks.push(() =>
    build(join(OUTPUT, name.replace(/\.png$/, ".webp")), [path], (output) =>
      webp(
        width
          ? sharp(path).resize({ width, withoutEnlargement: true })
          : sharp(path),
        86
      ).toFile(output)
    )
  );
}

/* ========================================
   도감 그림
======================================== */

function bookPictureOf(name) {
  if (has(`${name}.png`)) {
    const path = load(`${name}.png`);

    return { inputs: [path], open: async () => sharp(path) };
  }

  const standIn = STAND_INS.find((item) => item.file === name);

  /* 스테이지마다 역린의 수가 달라 빈자리가 있을 수 있다.
     꼭 있어야 할 그림이 빠졌는지는 tests/data/assets.test.ts 에서 확인한다. */
  if (!standIn) return null;

  return {
    inputs: [load(standIn.art.file), ...PLAN_FILES],
    open: async () =>
      sharp(await (await composeStandIn(sharp, standIn, load)).png().toBuffer()),
  };
}

function buildBookPicture(name, { inputs, open }) {
  for (const [suffix, width, quality] of [
    ["", 1024, 80],
    ["_card", 400, 78],
  ]) {
    tasks.push(() =>
      build(join(OUTPUT, `${name}${suffix}.webp`), inputs, async (output) =>
        webp(
          (await open()).resize({ width, withoutEnlargement: true }),
          quality
        ).toFile(output)
      )
    );
  }
}

/* 모자이크 한 칸 */
const MOSAIC = { width: 6, height: 9 };

for (const [book, kinds] of Object.entries(BOOKS)) {
  const pictures = STAGES.flatMap((stage, row) =>
    kinds.flatMap((kind, column) => {
      const name = `${book}/stage0${stage.id}_${kind}`;
      const picture = bookPictureOf(name);

      return picture ? [{ ...picture, name, row, column }] : [];
    })
  );

  for (const { name, ...picture } of pictures) buildBookPicture(name, picture);

  /* 아직 열지 못한 칸에 까는 모자이크. 색만 보이고 무슨 그림인지는 알 수 없다.
     한 장에 모아 두고 스테이지는 줄, 그림의 차례는 칸으로 찾는다. */
  tasks.push(() =>
    build(
      join(OUTPUT, book, "locked.webp"),
      [...pictures.flatMap(({ inputs }) => inputs), PLAN_FILES[0]],
      async (output) => {
        const cells = await Promise.all(
          pictures.map(async ({ open, row, column }) => ({
            input: await (await open())
              .resize({ ...MOSAIC, fit: "fill" })
              .modulate({ saturation: 1.3 })
              .png()
              .toBuffer(),
            left: column * MOSAIC.width,
            top: row * MOSAIC.height,
          }))
        );

        await sharp({
          create: {
            width: kinds.length * MOSAIC.width,
            height: STAGES.length * MOSAIC.height,
            channels: 3,
            background: "#17132E",
          },
        })
          .composite(cells)
          .webp({ lossless: true })
          .toFile(output);
      }
    )
  );
}

for (const path of originals) {
  const name = relative(SOURCE, path);

  if (isSecretEnding(name)) {
    const picture = name.replace(/\.png$/, "");

    buildBookPicture(picture, bookPictureOf(picture));
  }
}

/* ========================================
   캐릭터 표정 그림으로 만드는 그림
======================================== */

for (const stage of STAGES) {
  const name = `characters/stage0${stage.id}_sd`;

  if (!has(`${name}.png`)) {
    tasks.push(() =>
      build(
        join(OUTPUT, `${name}.webp`),
        [load(stage.face.file), ...PLAN_FILES],
        async (output) => webp(await composeBadge(sharp, stage, load), 88).toFile(output)
      )
    );
  }

  /* 홈과 소개 화면의 대결 목록에 쓰는 얼굴 */
  tasks.push(() =>
    build(
      join(OUTPUT, `characters/stage0${stage.id}_head.webp`),
      [load(stage.face.file), ...PLAN_FILES],
      async (output) => webp(await composeHead(sharp, stage, load), 86).toFile(output)
    )
  );
}

/* 첫 화면 위쪽에 쓰는 포스터. 상대들이 모인 자리만 잘라 낸다. */
const POSTER = "backgrounds/main.png";

tasks.push(() =>
  build(
    join(OUTPUT, "backgrounds/crowd.webp"),
    [load(POSTER), PLAN_FILES[0]],
    (output) =>
      webp(
        sharp(load(POSTER)).extract({ left: 0, top: 36, width: 941, height: 540 }),
        84
      ).toFile(output)
  )
);

/* 링크 미리보기 그림. WebP 를 읽지 못하는 메신저가 있어 JPEG 로 만든다.
   글자는 나눔스퀘어 ExtraBold 글꼴이 설치된 컴퓨터에서 만들어야 같은 모양이 나온다. */
for (const card of [OG_DEFAULT, ...OG_CARDS]) {
  tasks.push(() =>
    build(
      join(OUTPUT, "og", `${card.file}.jpg`),
      PLAN_FILES,
      async (output) =>
        (await composeOg(sharp, card, load))
          .jpeg({ quality: 86, mozjpeg: true })
          .toFile(output)
    )
  );
}

/* 브라우저 탭과 홈 화면 아이콘. 자리가 정해진 파일이라 src/app 에 둔다. */
const LOGO = load("ui/main_title.png");

for (const [name, compose] of [
  ["favicon.ico", composeFavicon],
  ["icon.png", composeIcon],
  ["apple-icon.png", composeAppleIcon],
]) {
  tasks.push(() =>
    build(
      join(ROOT, "src", "app", name),
      [LOGO, join(ROOT, "scripts", "lib", "icons.mjs")],
      async (output) => writeFileSync(output, await compose(sharp, LOGO))
    )
  );
}

await runAll(tasks);

console.log(
  `만든 그림 ${done.made}개, 그대로 둔 그림 ${done.kept}개, 모두 ${(done.bytes / 1e6).toFixed(1)} MB`
);
