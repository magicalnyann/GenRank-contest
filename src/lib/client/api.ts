"use client";

import { useEffect, useState } from "react";

import {
  BROKEN_MESSAGE,
  CROWDED_MESSAGE,
  OFFLINE_MESSAGE,
  READ_TIMEOUT_AFTER_MS,
  TIMEOUT_MESSAGE,
} from "@/lib/notices";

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

/* 화면에 나오는 글은 src/lib/notices.ts 에 모아 두었다. */
const UNREADABLE = BROKEN_MESSAGE;

export { CROWDED_MESSAGE };

export async function fetchApi<T>(
  path: string,
  signal?: AbortSignal
): Promise<T> {
  let body: {
    success?: boolean;
    data?: T;
    error?: { code?: string; message?: string };
  };

  /* 화면이 닫히거나(signal) 너무 오래 걸리면 그만 기다린다. */
  const controller = new AbortController();
  const stop = () => controller.abort();
  const timer = setTimeout(stop, READ_TIMEOUT_AFTER_MS);

  if (signal?.aborted) stop();

  signal?.addEventListener("abort", stop);

  try {
    const response = await fetch(path, {
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.headers.get("content-type")?.includes("application/json")) {
      throw new ApiError(
        "NO_SERVER",
        response.status === 429 ? CROWDED_MESSAGE : UNREADABLE
      );
    }

    body = await response.json();
  } catch (error) {
    if (signal?.aborted || error instanceof ApiError) throw error;

    throw controller.signal.aborted
      ? new ApiError("TIMEOUT", TIMEOUT_MESSAGE)
      : new ApiError("NETWORK", OFFLINE_MESSAGE);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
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
