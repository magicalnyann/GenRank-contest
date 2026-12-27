/**
 * assets/audio 의 원본 소리로 게임에 쓰는 목소리와 효과음 파일을 만든다.
 *
 *   npm run audio
 *
 * 원본과 결과물은 모두 git 에 넣지 않는다. 소재를 나눠 주는 곳에서 파일만 다시
 * 나눠 주는 것을 금지하기 때문이다. (README 의 "출처") 결과물도 바이트를 섞어,
 * 그 파일만 내려받아서는 들을 수 없게 한다.
 *
 *   assets/audio/voices/5_기본.wav   (스테이지 번호_목소리)  -> MP3 로 줄여 섞는다
 *   assets/audio/sfx/역린.wav        (sound.ts 의 EFFECTS)   -> 그대로 섞는다
 *
 * 목소리를 줄이는 데 ffmpeg 가 필요하다.
 */
import { execFile } from "node:child_process";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, parse } from "node:path";
import { promisify } from "node:util";

import { scramble } from "../src/lib/game/scramble.ts";

const run = promisify(execFile);

const ROOT = join(import.meta.dirname, "..");
const SOURCE = join(ROOT, "assets/audio");
const OUTPUT = join(ROOT, "public/audio");

async function toMp3(file) {
  const { stdout } = await run(
    "ffmpeg",
    ["-v", "error", "-i", file, "-map_metadata", "-1", "-b:a", "96k", "-f", "mp3", "-"],
    { encoding: "buffer", maxBuffer: 16 * 1024 * 1024 }
  );

  return stdout;
}

async function build(folder, read) {
  const names = (await readdir(join(SOURCE, folder))).filter((name) =>
    name.endsWith(".wav")
  );

  if (names.length === 0) throw new Error(`원본이 없습니다: assets/audio/${folder}`);

  /* 이름을 바꾸거나 지운 원본의 결과물이 남지 않게 한다. */
  await rm(join(OUTPUT, folder), { recursive: true, force: true });
  await mkdir(join(OUTPUT, folder), { recursive: true });

  const sizes = await Promise.all(
    names.map(async (name) => {
      const data = await read(join(SOURCE, folder, name));
      const target = join(OUTPUT, folder, `${parse(name).name}.bin`);

      await writeFile(target, scramble(new Uint8Array(data)));

      return data.length;
    })
  );

  const total = sizes.reduce((sum, size) => sum + size, 0);

  console.log(`${folder}: ${names.length}개, ${Math.round(total / 1024)}KB`);
}

await build("voices", toMp3);
await build("sfx", readFile);
