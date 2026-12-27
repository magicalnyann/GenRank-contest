"use client";

import type { TurnGain } from "@/lib/game/gameEngine";

/* ========================================
   최애뺏기! - 방금 설득력이 바뀐 까닭

   대사가 부드러워도 점수가 그대로인 때가 있어, 무엇이 몇 점이었는지 적는다.
======================================== */

export default function GainTag({
  change,
  gain,
  repeated,
  allyLabel,
}: {
  change: number;
  gain: TurnGain | null;

  /* 앞에서 한 주장을 되풀이해 오르지 않았는지 */
  repeated: boolean;

  /* 이번에 부른 지원군 */
  allyLabel: string | null;
}) {
  const parts: string[] = [];

  if (gain && gain.ally > 0) {
    parts.push(`내 말 ${gain.words}`, `${allyLabel ?? "지원군"} ${gain.ally}`);
  }

  if (repeated) parts.push("이미 한 이야기");
  if (gain && gain.held > 0) parts.push("지원군 없이는 90까지");

  if (change === 0 && parts.length === 0) return null;

  return (
    <p
      className={`
        min-w-0 truncate rounded-lg border-[3px] border-game-black
        px-2 py-0.5 text-[13px] font-black tabular-nums
        ${
          change > 0
            ? "bg-game-mint text-game-black"
            : change < 0
              ? "bg-game-rose text-white"
              : "bg-white text-game-black"
        }
      `}
    >
      {change > 0 ? `+${change}` : change}
      {parts.length > 0 && (
        <span className="ml-1.5 font-bold">{parts.join(" · ")}</span>
      )}
    </p>
  );
}
