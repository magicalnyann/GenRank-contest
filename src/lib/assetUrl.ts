/* ========================================
   최애뺏기! - 그림과 소리 파일의 주소

   브라우저는 한 번 받은 그림과 소리를 하루 동안 다시 받지 않는다.
   이름을 그대로 두고 내용만 바꾸면 예전에 들어온 사람에게는 옛 파일이 보이므로,
   파일 내용으로 만든 값을 주소 뒤에 붙인다. 값은 next.config.ts 가 만든다.

   데이터에는 파일의 위치만 적고, 브라우저에 주소를 넘기는 자리에서 이 함수를 쓴다.
======================================== */

export function assetUrl(path: string): string {
  const version = process.env.ASSET_VERSION;

  return version ? `${path}?v=${version}` : path;
}
