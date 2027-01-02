import { buttonStyle } from "@/components/common/buttonStyle";
import { NO_RECORD_NOTICE } from "@/lib/notices";

import type { ApiError } from "@/lib/client/api";

/* ========================================
   최애뺏기! - 내 기록을 받지 못했다는 안내
======================================== */

export default function RecordError({
  error,
  onRetry,
}: {
  error: ApiError;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-base font-black leading-snug">
        {NO_RECORD_NOTICE} <span className="font-bold">{error.message}</span>
      </p>

      <button
        type="button"
        onClick={onRetry}
        className={buttonStyle("yellow", "small")}
      >
        다시 불러오기
      </button>
    </div>
  );
}
