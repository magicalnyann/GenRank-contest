import { assetUrl } from "@/lib/assetUrl";
import { scramble } from "@/lib/game/scramble";

/* 목소리나 효과음 파일을 받아 들을 수 있는 소리로 되돌린다. */
export async function fetchSound(path: string): Promise<ArrayBuffer> {
  const response = await fetch(assetUrl(path));

  if (!response.ok) throw new Error(`소리를 받지 못했습니다: ${path}`);

  const data = await response.arrayBuffer();

  scramble(new Uint8Array(data));

  return data;
}
