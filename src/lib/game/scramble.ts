/* ========================================
   최애뺏기! - 소리 파일의 바이트 섞기

   목소리와 효과음은 파일만 따로 내려받아 쓸 수 있게 두면 안 되는 소재다.
   (README 의 "출처") 그래서 바이트를 섞어 올리고, 게임이 받아서 되돌린다.

   같은 함수를 두 번 거치면 원래대로 돌아온다. 섞는 쪽은 scripts/build-audio.mjs,
   되돌리는 쪽은 src/lib/client/soundFile.ts 다.
======================================== */

export function scramble(bytes: Uint8Array): Uint8Array {
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] ^= (index * 31 + 7) & 0xff;
  }

  return bytes;
}
