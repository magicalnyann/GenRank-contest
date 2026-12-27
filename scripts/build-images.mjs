#!/usr/bin/env node
import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";

import { ROOT } from "./lib/env.mjs";
import {
  composeBadge,
  composeEnding,
  composeHead,
  composeOg,
} from "./lib/artwork.mjs";
import {
  ENDINGS,
  OG_CARDS,
  OG_DEFAULT,
  STAGES,
} from "./lib/artwork-plan.mjs";
import { composeAppleIcon, composeFavicon, composeIcon } from "./lib/icons.mjs";

/* ========================================
   최애뺏기! - 웹용 이미지 만들기

     npm run images            바뀐 것만 만든다
     npm run images -- --force 모두 다시 만든다

   assets/images   원본 PNG. 그림을 바꿀 때는 이 폴더의 파일을 바꾼다.
   public/images   이 스크립트가 만드는 WebP. 손으로 고치지 않는다.
   src/app         브라우저 탭과 홈 화면 아이콘 (favicon.ico, icon.png, apple-icon.png)

   엔딩 일러스트와 SD 캐릭터는 원본이 없으면 캐릭터 표정 그림을 합성해 만든다.
   직접 그린 그림을 아래 이름으로 넣으면 합성 대신 그 그림을 쓴다.

     assets/images/endings/stage01_success.png  (failure, special 도 같다)
     assets/images/characters/stage01_sd.png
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
  if (/^endings\//.test(name)) return 1024;

  return null;
}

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

const tasks = originals.map((path) => () => {
  const name = relative(SOURCE, path);
  const width = maxWidthOf(name);

  return build(join(OUTPUT, name.replace(/\.png$/, ".webp")), [path], (output) =>
    webp(
      width
        ? sharp(path).resize({ width, withoutEnlargement: true })
        : sharp(path),
      86
    ).toFile(output)
  );
});

const load = (name) => join(SOURCE, name);

for (const ending of ENDINGS) {
  const name = `endings/stage0${ending.stageId}_${ending.type}`;

  if (has(`${name}.png`)) continue;

  tasks.push(() =>
    build(
      join(OUTPUT, `${name}.webp`),
      [load(ending.art.file), ...PLAN_FILES],
      async (output) => webp(await composeEnding(sharp, ending, load), 84).toFile(output)
    )
  );
}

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
   글자는 나눔스퀘어 글꼴이 설치된 컴퓨터에서 만들어야 같은 모양이 나온다. */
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
