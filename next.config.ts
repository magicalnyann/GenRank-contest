import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/* 이 사이트의 파일만 쓰고, 다른 사이트의 스크립트나 틀 안에서 열리는 것을 막는다.
   화면을 미리 만들어 두므로 요청마다 달라지는 nonce 는 쓸 수 없다. 그래서
   Next.js 가 HTML 에 넣는 스크립트를 위해 'unsafe-inline' 을 둔다.
   공모전 사이트가 게임을 자기 화면 안에 띄울 수 있도록 genrank.com 만 예외로 둔다. */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "media-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self' https://genrank.com https://*.genrank.com",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["172.30.1.4"],

  poweredByHeader: false,

  /* 이미지는 미리 줄여 둔 WebP 다. (scripts/build-images.mjs)
     서버에서 다시 변환하지 않고 파일을 그대로 보낸다. */
  images: {
    unoptimized: true,
  },

  async headers() {
    /* public 폴더의 파일은 기본값이 "매번 다시 확인"이다.
       그림과 소리는 하루 동안 그대로 쓰고, 그 뒤 일주일은 쓰면서 새로 받는다. */
    const cacheControl = "public, max-age=86400, stale-while-revalidate=604800";

    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      ...["/images/:path*", "/audio/:path*"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: cacheControl }],
      })),
    ];
  },

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
