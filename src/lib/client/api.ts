"use client";

import { useEffect, useState } from "react";

/* ========================================
   최애뺏기! - 화면에서 조회 API 부르기

   모든 응답은 { success: true, data } 또는
   { success: false, error: { code, message, retryable } } 모양이다.
======================================== */

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string
  ) {
    super(message);
  }
}

const UNREADABLE = "서버의 대답을 읽지 못했습니다. 다시 시도해 주세요.";

/* 호스팅의 방화벽은 요청이 게임 서버에 닿기 전에 막는다. (429, JSON 이 아닌 글)
   1분 동안 막으므로 바로 다시 눌러도 소용이 없다. */
export const CROWDED_MESSAGE =
  "요청이 몰려 잠시 막혔습니다. 1분 뒤에 다시 시도해 주세요.";

export async function fetchApi<T>(
  path: string,
  signal?: AbortSignal
): Promise<T> {
  let body: {
    success?: boolean;
    data?: T;
    error?: { code?: string; message?: string };
  };

  try {
    const response = await fetch(path, { signal, cache: "no-store" });

    if (!response.headers.get("content-type")?.includes("application/json")) {
      throw new ApiError(
        "NO_SERVER",
        response.status === 429 ? CROWDED_MESSAGE : UNREADABLE
      );
    }

    body = await response.json();
  } catch (error) {
    if (signal?.aborted || error instanceof ApiError) throw error;

    throw new ApiError(
      "NETWORK",
      "서버에 닿지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요."
    );
  }

  if (!body.success || body.data === undefined) {
    throw new ApiError(
      body.error?.code ?? "UNKNOWN",
      body.error?.message ?? UNREADABLE
    );
  }

  return body.data;
}

interface ApiState<T> {
  data: T | null;
  error: ApiError | null;
  isLoading: boolean;
  reload: () => void;
}

/* 화면이 열릴 때 한 번 부른다. path 가 바뀌면 다시 부르고, null 이면 부르지 않는다. */
export function useApi<T>(path: string | null): ApiState<T> {
  const [attempt, setAttempt] = useState(0);

  const [result, setResult] = useState<{
    key: string;
    data: T | null;
    error: ApiError | null;
  } | null>(null);

  const key = path === null ? null : `${attempt} ${path}`;

  useEffect(() => {
    if (path === null || key === null) return;

    const controller = new AbortController();

    fetchApi<T>(path, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ key, data, error: null });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;

        setResult({
          key,
          data: null,
          error:
            error instanceof ApiError
              ? error
              : new ApiError("UNKNOWN", UNREADABLE),
        });
      }
    );

    return () => {
      controller.abort();
    };
  }, [path, key]);

  /* 앞선 요청의 결과는 쓰지 않는다. */
  const current = result?.key === key ? result : null;

  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    isLoading: key !== null && current === null,
    reload: () => setAttempt((count) => count + 1),
  };
}
