"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";

import { useRouter } from "next/navigation";

import StageHeader from "@/components/stage/StageHeader";
import StageCarousel from "@/components/stage/StageCarousel";
import StageFooter from "@/components/stage/StageFooter";
import StageBriefingModal from "@/components/modal/StageBriefingModal";

import { stages, totalStages } from "@/data/stages";
import type { Stage } from "@/types/game";

/* ========================================
   히든 스테이지 이스터에그 설정
======================================== */

const SECRET_CLICK_COUNT = 777;
const SECRET_PASSWORD = "부산갈매기";

const HIDDEN_UNLOCK_KEY = "ntr_hidden_stage_07";
const SECRET_COUNT_KEY = "ntr_secret_click_count";

/* ========================================
   스테이지 선택 화면
======================================== */

export default function StagesPage() {
  const router = useRouter();

    /* 마지막 선택 스테이지 저장 및 복구 */

  const [currentIndex, setCurrentIndex] = useState(0);

  const [isIndexRestored, setIsIndexRestored] =
    useState(false);

  useEffect(() => {
    try {
      const savedIndex = sessionStorage.getItem(
        "ntr_last_stage_index"
      );

      if (savedIndex !== null) {
        const index = Number(savedIndex);

        if (
          Number.isInteger(index) &&
          index >= 0 &&
          index < stages.length
        ) {
          setCurrentIndex(index);
        }
      }
    } catch {
      // 브라우저 저장소 사용 불가
    }

    setIsIndexRestored(true);
  }, []);

  useEffect(() => {
    if (!isIndexRestored) return;

    try {
      sessionStorage.setItem(
        "ntr_last_stage_index",
        String(currentIndex)
      );
    } catch {
      // 저장 실패 시에도 게임 진행 유지
    }
  }, [currentIndex, isIndexRestored]);

  const [selectedStage, setSelectedStage] =
    useState<Stage | null>(null);

  /* ========================================
     오디오 상태
  ======================================== */

  const audioRef = useRef<HTMLAudioElement>(null);

  const [isMuted, setIsMuted] = useState(false);

  /* ========================================
     이스터에그 상태
  ======================================== */

  const secretClickRef = useRef(0);

  const passwordInputRef = useRef<HTMLInputElement>(null);

  const [secretUnlocked, setSecretUnlocked] =
    useState(false);

  const [showSecretModal, setShowSecretModal] =
    useState(false);

  const [secretPassword, setSecretPassword] =
    useState("");

  const [secretError, setSecretError] =
    useState(false);

  const [showUnlockMessage, setShowUnlockMessage] =
    useState(false);

  /* ========================================
     저장된 이스터에그 기록 불러오기
  ======================================== */

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const savedUnlock =
          localStorage.getItem(HIDDEN_UNLOCK_KEY);

        const savedCount = Number(
          localStorage.getItem(SECRET_COUNT_KEY) ?? "0"
        );

        if (savedUnlock === "true") {
          setSecretUnlocked(true);
        }

        if (
          Number.isInteger(savedCount) &&
          savedCount >= 0
        ) {
          secretClickRef.current = Math.min(
            savedCount,
            SECRET_CLICK_COUNT
          );
        }
      } catch {
        console.warn("이스터에그 기록을 불러오지 못했습니다.");
      }
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, []);

  /* ========================================
     암호 입력창 자동 포커스
  ======================================== */

  useEffect(() => {
    if (showSecretModal) {
      passwordInputRef.current?.focus();
    }
  }, [showSecretModal]);

  /* ========================================
     BGM 자동 재생
  ======================================== */

  useEffect(() => {
    const audio = document.getElementById(
      "menu-bgm"
    ) as HTMLAudioElement | null;

    if (!audio) return;

    audioRef.current = audio;

    const syncMute = () => {
      setIsMuted(audio.muted);
    };

    syncMute();

    audio.addEventListener("volumechange", syncMute);

    return () => {
      audio.removeEventListener("volumechange", syncMute);
      audioRef.current = null;
    };
  }, []);

  /* ========================================
     음소거
  ======================================== */

  const handleToggleSound = () => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.muted = !isMuted;

    setIsMuted(!isMuted);
  };

  /* ========================================
     클리어 및 히든 스테이지 잠금 상태
  ======================================== */

  // 추후 실제 클리어 데이터 연결
  const clearedCount = 0;

  const normalUnlocked = clearedCount >= 6;

  const hiddenUnlocked =
    normalUnlocked || secretUnlocked;

  const currentStage = stages[currentIndex];

  const isLocked =
    currentStage.isHidden && !hiddenUnlocked;

  /* ========================================
     오른쪽 화살표 777회 클릭 감지
  ======================================== */

  const handleSecretClick = (
    event: MouseEvent<HTMLDivElement>
  ) => {
    if (hiddenUnlocked) return;

    if (showSecretModal) return;

    const target = event.target;

    if (!(target instanceof Element)) return;

    const nextButton = target.closest(
      'button[aria-label="다음 스테이지"]'
    );

    if (!nextButton) return;

    secretClickRef.current = Math.min(
      secretClickRef.current + 1,
      SECRET_CLICK_COUNT
    );

    try {
      localStorage.setItem(
        SECRET_COUNT_KEY,
        String(secretClickRef.current)
      );
    } catch {
      // 저장이 제한된 환경에서는 현재 화면의 기록만 유지
    }

    if (
      secretClickRef.current >= SECRET_CLICK_COUNT
    ) {
      setSecretPassword("");
      setSecretError(false);
      setShowSecretModal(true);
    }
  };

  /* ========================================
     이스터에그 암호 확인
  ======================================== */

  const handleSecretSubmit = (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (
      secretClickRef.current < SECRET_CLICK_COUNT
    ) {
      return;
    }

    const password = secretPassword
      .normalize("NFC")
      .trim();

    if (password !== SECRET_PASSWORD) {
      setSecretError(true);
      setSecretPassword("");

      passwordInputRef.current?.focus();

      return;
    }

    /* 해금 기록 저장 */

    try {
      localStorage.setItem(
        HIDDEN_UNLOCK_KEY,
        "true"
      );

      localStorage.removeItem(SECRET_COUNT_KEY);
    } catch {
      console.warn("히든 스테이지 해금 기록 저장 실패");
    }

    /* 히든 스테이지 해금 */

    setSecretUnlocked(true);

    setSecretError(false);
    setSecretPassword("");
    setShowSecretModal(false);

    /* 김 부장 카드로 이동 */

    const hiddenIndex = stages.findIndex(
      (stage) => stage.id === 7
    );

    if (hiddenIndex !== -1) {
      setCurrentIndex(hiddenIndex);
    }

    /* 해금 연출 */

    setShowUnlockMessage(true);
  };

  /* ========================================
     이스터에그 입력창 닫기
  ======================================== */

  const handleCloseSecret = () => {
    setSecretPassword("");
    setSecretError(false);
    setShowSecretModal(false);
  };

  /* ========================================
     미션 브리핑
  ======================================== */

  const handleSelectStage = (stage: Stage) => {
    if (stage.isHidden && !hiddenUnlocked) {
      return;
    }

    setSelectedStage(stage);
  };

  /* ========================================
     설득 시작
  ======================================== */

  const handleStartGame = () => {
    if (!selectedStage) return;

    if (
      selectedStage.isHidden &&
      !hiddenUnlocked
    ) {
      return;
    }

    router.push(`/play/${selectedStage.id}`);
  };

  /* ========================================
     화면 렌더링
  ======================================== */

  return (
    <main className="game-safe-area relative flex h-full w-full flex-col justify-between overflow-y-auto">

      {/* 스테이지 BGM */}

      

      {/* 배경 */}

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, #FFDF00 0%, #FFF200 40%, #FF0080 75%, #650039 100%)",
        }}
      />

      {/* 방사형 효과 */}

      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          background:
            "repeating-conic-gradient(from 0deg at 50% 35%, #FFFFFF 0deg 6deg, transparent 6deg 15deg)",
        }}
      />

      {/* 상단 메뉴 */}

      <StageHeader
        clearedCount={clearedCount}
        totalCount={totalStages}
        isMuted={isMuted}
        onToggleSound={handleToggleSound}
      />

      {/* 스테이지 카드 및 이스터에그 감지 */}

      <div
        className="relative z-10 flex flex-1 items-center justify-center py-5"
        onClickCapture={handleSecretClick}
      >
        <StageCarousel
          stages={stages}
          currentIndex={currentIndex}
          onIndexChange={setCurrentIndex}
          onSelect={handleSelectStage}
          hiddenUnlocked={hiddenUnlocked}
        />
      </div>

      {/* 하단 메뉴 */}

      <StageFooter
        isLocked={isLocked}
        onSelect={() =>
          handleSelectStage(currentStage)
        }
      />

      {/* 미션 브리핑 */}

      {selectedStage && (
        <StageBriefingModal
          stage={selectedStage}
          onClose={() => setSelectedStage(null)}
          onStart={handleStartGame}
          discoveredTaboos={0}
          discoveredEndings={0}
        />
      )}

      {/* ====================================
          이스터에그 암호 입력창
      ==================================== */}

      {showSecretModal && (
        <div
          className="
            fixed inset-0 z-[100]
            flex items-center justify-center
            bg-black/80 p-6
            backdrop-blur-sm
          "
        >
          <form
            onSubmit={handleSecretSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="secret-title"
            className="
              relative w-full max-w-sm
              rounded-2xl
              border-4 border-yellow-300
              bg-[#120C30]
              p-6 text-center
              shadow-[0_0_35px_#FFCC0066]
            "
          >
            {/* 닫기 버튼 */}

            <button
              type="button"
              aria-label="암호 입력창 닫기"
              onClick={handleCloseSecret}
              className="
                absolute right-3 top-3
                flex h-9 w-9
                items-center justify-center
                rounded-lg
                border-2 border-black
                bg-[#FF1744]
                text-xl font-black text-white
              "
            >
              ×
            </button>

            <p className="mb-2 text-5xl">
              🔒
            </p>

            <h2
              id="secret-title"
              className="
                text-2xl font-black
                italic text-yellow-300
              "
            >
              SECRET CODE
            </h2>

            <p
              className="
                mt-4 text-lg
                font-black text-white
              "
            >
              마! 니 야구 좋아하나?
            </p>

            <p className="mt-2 text-sm text-white/60">
              숨겨진 암호를 입력하세요.
            </p>

            <input
              ref={passwordInputRef}
              type="text"
              value={secretPassword}
              onChange={(event) => {
                setSecretPassword(event.target.value);
                setSecretError(false);
              }}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                }

                if (event.key === "Escape") {
                  handleCloseSecret();
                }
              }}
              placeholder="?????"
              aria-label="히든 스테이지 암호"
              autoComplete="off"
              enterKeyHint="done"
              maxLength={30}
              className={`
                mt-6 w-full rounded-xl
                border-4 bg-black/50
                px-4 py-3
                text-center text-xl
                font-black text-white
                outline-none
                ${
                  secretError
                    ? "border-red-500"
                    : "border-[#00E5FF]"
                }
              `}
            />

            {secretError && (
              <p
                role="alert"
                className="
                  mt-3 text-sm font-bold
                  text-red-400
                "
              >
                마! 그거 아이다.
              </p>
            )}

            <button
              type="submit"
              className="
                game-button mt-5 w-full
                rounded-xl border-4
                border-black bg-[#00E5FF]
                py-3 text-xl font-black
                text-[#120C30]
                shadow-[0_5px_0_#008CA0]
              "
            >
              암호 확인
            </button>
          </form>
        </div>
      )}

      {/* ====================================
          히든 스테이지 해금 연출
      ==================================== */}

      {showUnlockMessage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="히든 스테이지 해금"
          className="
            fixed inset-0 z-[110]
            flex items-center justify-center
            bg-black/85 p-6
            backdrop-blur-sm
          "
        >
          <div
            className="
              w-full max-w-sm
              rounded-2xl
              border-4 border-yellow-300
              bg-[#170B35]
              p-7 text-center
              shadow-[0_0_50px_#FFCC0088]
            "
          >
            <div className="mb-4 text-6xl">
              🔓
            </div>

            <p
              className="
                text-xl font-black italic
                text-yellow-300
              "
            >
              HIDDEN STAGE
            </p>

            <h2
              className="
                mt-2 text-3xl
                font-black text-white
              "
            >
              히든 스테이지 해금!
            </h2>

            <div
              className="
                my-5 h-1 w-full
                bg-yellow-300
              "
            />

            <p
              className="
                text-lg font-black
                text-[#FF406F]
              "
            >
              STAGE 07
            </p>

            <p
              className="
                mt-2 text-2xl
                font-black text-white
              "
            >
              부산 사나이의 순정
            </p>

            <div
              className="
                mt-3 text-2xl
                tracking-widest
                text-yellow-300
              "
            >
              ★★★★★
            </div>

            <p
              className="
                mt-5 text-sm
                font-bold text-white/70
              "
            >
              사직구장의 전설이 깨어났습니다.
            </p>

            <button
              type="button"
              onClick={() =>
                setShowUnlockMessage(false)
              }
              className="
                game-button mt-6 w-full
                rounded-xl border-4
                border-black bg-yellow-300
                py-3 text-xl font-black
                text-[#170B35]
                shadow-[0_5px_0_#B77900]
              "
            >
              확인
            </button>
          </div>
        </div>
      )}
    </main>
  );
}