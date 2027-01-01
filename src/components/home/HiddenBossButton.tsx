"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";

import GameDialog from "@/components/common/GameDialog";
import { buttonStyle } from "@/components/common/buttonStyle";

const HIDDEN_UNLOCK_KEY = "ntr_hidden_stage_07";

export default function HiddenBossButton() {
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleClick = async () => {
    if (checking) return;

    setChecking(true);
    setFailed(false);

    try {
      let secretUnlocked = false;

      try {
        secretUnlocked =
          localStorage.getItem(HIDDEN_UNLOCK_KEY) === "true";
      } catch {
        // 브라우저 저장소 사용 불가
      }

      if (secretUnlocked) {
        router.push("/play/7");
        return;
      }

      const response = await fetch("/api/progress", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("진행 기록 조회 실패");
      }

      const progress = await response.json();

      const unlocked =
        progress.hiddenUnlocked ??
        progress.data?.hiddenUnlocked;

      if (typeof unlocked !== "boolean") {
        throw new Error("진행 기록 형식 확인 필요");
      }

      if (unlocked) {
        router.push("/play/7");
        return;
      }

      setIsOpen(true);
    } catch {
      setFailed(true);
      setIsOpen(true);
    } finally {
      setChecking(false);
    }
  };

  return (
    <>
      {/* 히든 보스 골드 픽셀 버튼 */}

      <button
        type="button"
        onClick={handleClick}
        disabled={checking}
        className={`
          ${buttonStyle("yellow")}
          pixel-nav-button pixel-gold
          shrink-0 whitespace-nowrap
        `}
      >
        <Lock size={17} strokeWidth={3} />

        {checking ? "확인 중..." : "히든 보스 만나기"}
      </button>

      {/* 히든 보스 해금 안내 */}

      {isOpen && (
        <GameDialog
          title={failed ? "진행 기록 확인" : "HIDDEN BOSS"}
          onClose={() => setIsOpen(false)}
          translucent
        >
          <div className="flex flex-col items-center gap-4 py-3 text-center">
            <Lock
              aria-hidden="true"
              size={56}
              strokeWidth={2.5}
              className="text-game-black"
            />

            {failed ? (
              <p className="text-base font-bold text-game-black">
                진행 기록을 불러오지 못했습니다.
                <br />
                잠시 후 다시 시도해 주세요.
              </p>
            ) : (
              <>
                <p
                  className="text-xl font-black text-game-black"
                  style={{
                    fontFamily: "Galmuri11, sans-serif",
                  }}
                >
                  마! 얼라 안테는 아직 멀었다!
                </p>

                <p className="text-base font-bold leading-relaxed text-game-black">
                  먼저{" "}
                  <strong className="text-game-rose">
                    6명의 상대를 모두 설득
                  </strong>
                  하거나
                  <br />
                  <strong className="text-game-rose">
                    히든 미션
                  </strong>
                  을 찾아보세요!
                </p>
              </>
            )}

            {/* 픽셀 버튼 */}

            <div className="mt-2 flex w-full gap-3">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className={`
                  ${buttonStyle("white")}
                  pixel-nav-button
                  flex-1 whitespace-nowrap
                `}
              >
                닫기
              </button>

              <Link
                href="/stages"
                className={`
                  ${buttonStyle("yellow")}
                  pixel-nav-button is-active
                  flex-1 whitespace-nowrap
                `}
              >
                스테이지 선택
              </Link>
            </div>
          </div>
        </GameDialog>
      )}
    </>
  );
}