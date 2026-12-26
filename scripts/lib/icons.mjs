/* ========================================
   앱 아이콘

   타이틀 로고 왼쪽의 하트를 떼어 브라우저 탭과 홈 화면 아이콘을 만든다.
   글자와는 바깥 노란 테두리로만 이어져 있어, 그 테두리를 걷어 내면 떨어진다.
======================================== */

/* 로고에서 하트가 있는 자리와, 그 안에서 하트의 가운데(px) */
const AREA = { left: 10, top: 120, width: 490, height: 510 };
const HEART = { x: 250, y: 280 };

const BACKGROUND = "#2B1463";

/* start 에서 상하좌우로 이어진 칸을 모두 표시한다. */
function spread({ width, height, start, passes }) {
  const reached = new Uint8Array(width * height);
  const queue = start.filter(passes);

  queue.forEach((index) => (reached[index] = 1));

  while (queue.length > 0) {
    const index = queue.pop();
    const x = index % width;

    const next = [
      x > 0 ? index - 1 : -1,
      x < width - 1 ? index + 1 : -1,
      index - width,
      index + width,
    ];

    for (const candidate of next) {
      if (candidate < 0 || candidate >= width * height) continue;
      if (reached[candidate] || !passes(candidate)) continue;

      reached[candidate] = 1;
      queue.push(candidate);
    }
  }

  return reached;
}

async function cutHeart(sharp, logo) {
  const { data, info } = await sharp(logo)
    .extract(AREA)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;

  const isInk = (index) => {
    const [r, g, b, alpha] = data.subarray(index * 4, index * 4 + 4);

    return alpha > 127 && Math.max(r, g, b) < 96;
  };

  const border = [];

  for (let x = 0; x < width; x += 1) border.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y += 1) border.push(y * width, y * width + width - 1);

  /* 가장자리에서 검은 테두리를 만날 때까지가 바깥이다. */
  const outside = spread({
    width,
    height,
    start: border,
    passes: (index) => !isInk(index),
  });

  const heart = spread({
    width,
    height,
    start: [HEART.y * width + HEART.x],
    passes: (index) => !outside[index],
  });

  for (let index = 0; index < width * height; index += 1) {
    if (!heart[index]) data[index * 4 + 3] = 0;
  }

  return sharp(data, { raw: { width, height, channels: 4 } })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
}

const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

function fit(sharp, heart, size, inner = size) {
  const before = Math.floor((size - inner) / 2);
  const after = size - inner - before;

  return sharp(heart)
    .resize({ width: inner, height: inner, fit: "contain", background: CLEAR })
    .extend({ top: before, bottom: after, left: before, right: after, background: CLEAR });
}

/* 여러 크기의 PNG 를 ICO 파일 하나로 묶는다. */
function packIco(images) {
  const header = Buffer.alloc(6 + images.length * 16);

  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  let offset = header.length;

  images.forEach(({ size, png }, order) => {
    const at = 6 + order * 16;

    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(png.length, at + 8);
    header.writeUInt32LE(offset, at + 12);

    offset += png.length;
  });

  return Buffer.concat([header, ...images.map(({ png }) => png)]);
}

export async function composeFavicon(sharp, logo) {
  const heart = await cutHeart(sharp, logo);

  const images = await Promise.all(
    [16, 32, 48].map(async (size) => ({
      size,
      png: await fit(sharp, heart, size).png({ palette: false }).toBuffer(),
    }))
  );

  return packIco(images);
}

export async function composeIcon(sharp, logo) {
  return fit(sharp, await cutHeart(sharp, logo), 192).png().toBuffer();
}

/* iOS 는 투명한 자리를 검게 칠하므로 배경을 깐다. */
export async function composeAppleIcon(sharp, logo) {
  const icon = await fit(sharp, await cutHeart(sharp, logo), 180, 140)
    .png()
    .toBuffer();

  return sharp(icon).flatten({ background: BACKGROUND }).png().toBuffer();
}
