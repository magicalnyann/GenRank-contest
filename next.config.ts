import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["172.30.1.4"],

  /* 이미지는 미리 줄여 둔 WebP 다. (scripts/build-images.mjs)
     서버에서 다시 변환하지 않고 파일을 그대로 보낸다. */
  images: {
    unoptimized: true,
  },

  /* public 폴더의 파일은 기본값이 "매번 다시 확인"이다.
     그림과 소리는 하루 동안 그대로 쓰고, 그 뒤 일주일은 쓰면서 새로 받는다. */
  async headers() {
    const cacheControl = "public, max-age=86400, stale-while-revalidate=604800";

    return ["/images/:path*", "/audio/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: cacheControl }],
    }));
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
