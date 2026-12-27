"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import {
  motion,
  AnimatePresence,
} from "motion/react";

import {
  ArrowLeft,
  Volume2,
  VolumeX,
  LockKeyhole,
  Clapperboard,
  Trophy,
  X,
} from "lucide-react";

import {
  loadEndingBook,
  addEndingWin,
} from "@/store/gameStore";

import type {
  EndingBook,
} from "@/store/gameStore";

/* ========================================
   최애뺏기! - 엔딩 도감
======================================== */

type EndingKind =
  | "success"
  | "failure"
  | "special";

interface EndingInfo {
  id: string;
  number: number;
  stage: number;
  type: EndingKind;
  title: string;
  achievement: string;
  story: string;
  image: string;
}

/* ========================================
   엔딩 원본 데이터
   제목 / 업적 / 도감 스토리
======================================== */

const ENDING_DATA = [
  // STAGE 01 - 이 과장

  [
    "라면 포트폴리오 다각화",
    "면식 펀드매니저",
    "20년 동안 유지되던 이 과장의 라면 포트폴리오를 변경하는 데 성공했다.",
  ],

  [
    "역시 라면은 신라면",
    "신라면 명예사원",
    "20년의 습관은 쉽게 바뀌지 않았다. 오늘도 휴게실에는 익숙한 라면 냄새가 퍼졌다.",
  ],

  [
    "내부고발자",
    "뜻밖의 내부고발자",
    "라면 하나를 팔기 위해 건드려서는 안 될 가정의 경제적 비밀을 건드렸다.",
  ],

  // STAGE 02 - 정 사원

  [
    "내돈내산 인증합니다",
    "개념글 제조기",
    "바이럴 검거반이 직접 페리카나를 주문했다. 물론 본인은 어디까지나 객관적인 검증을 위한 구매라고 주장한다.",
  ],

  [
    "바이럴 검거 완료",
    "광고 신고 대상",
    "정 사원은 오늘도 인터넷의 평화를 지켰다고 믿는다. 그의 저녁 메뉴는 황금올리브치킨이었다.",
  ],

  [
    "고닉뻥",
    "고닉 사냥꾼",
    "8년간 활동한 전설의 고정닉이 사라졌다. 그리고 다음 날 매우 익숙한 느낌의 신규 회원이 등장했다.",
  ],

  // STAGE 03 - 최 대리

  [
    "그때 그 떡볶이",
    "공감 능력 만렙",
    "매운맛보다 더 필요한 것이 있었다.",
  ],

  [
    "오늘도 엽떡",
    "배달 앱 실행 완료",
    "결국 오늘도 익숙한 주문 내역을 선택했다.",
  ],

  [
    "인사팀에서 연락드립니다",
    "인사팀 VIP",
    "떡볶이를 바꾸려다가 본인의 일정을 바꿨다.",
  ],

  // STAGE 04 - 명품녀

  [
    "유행은 내가 만든다",
    "패션 디렉터",
    "브랜드보다 빛나는 것은 착용자의 안목이었다.",
  ],

  [
    "역시 클래식은 영원하다",
    "윈도 쇼핑 전문가",
    "오랜 취향을 바꾸기에는 설득력이 부족했다.",
  ],

  [
    "명품보다 비싼 한마디",
    "침묵은 금이다",
    "그녀가 가방에서 꺼낸 것은 지갑이 아니었다.",
  ],

  // STAGE 05 - 콘솔 게이머

  [
    "도전 과제가 잠금 해제되었습니다",
    "업적 사냥꾼",
    "새로운 플랫폼에서 끝없는 수집이 시작되었다.",
  ],

  [
    "그래도 플스죠",
    "콘솔 전쟁 패전병",
    "콘솔 전쟁은 오늘도 끝나지 않았다.",
  ],

  [
    "입영통지서",
    "인간 샌드백",
    "기사님을 찾다가 직접 샌드백으로 취직했다.",
  ],

  // STAGE 06 - 박 차장

  [
    "객관적인 소비자",
    "사과교 탈퇴 상담사",
    "어제까지 애플을 설명하던 사람이 오늘은 갤럭시를 설명한다.",
  ],

  [
    "역시 애플은 애플이다",
    "애플스토어 잠재 고객",
    "설득하러 갔다가 구매 상담을 받고 돌아왔다.",
  ],

  [
    "One More Thing",
    "강제 키노트 참석자",
    "발표가 끝났다는 착각은 언제나 위험하다.",
  ],

  // STAGE 07 - 김 부장

  [
    "할아버지는 네 편이다",
    "부산의 기적",
    "세대를 넘어 이어진 야구장의 추억.",
  ],

  [
    "내년에는 다르다",
    "명예 롯데 팬",
    "올해도, 내년에도, 그다음 해에도.",
  ],

  [
    "1992년으로 돌아간다",
    "사직구장 지박령",
    "1992년에서 탈출했더니 1984년이 기다리고 있었다.",
  ],
] as const;

/* ========================================
   엔딩 등급
======================================== */

const ENDING_TYPES: EndingKind[] = [
  "success",
  "failure",
  "special",
];

const ENDING_STYLE = {
  success: {
    label: "성공",
    color: "#53FFAC",
    background: "#123B39",
  },

  failure: {
    label: "실패",
    color: "#FF6688",
    background: "#421A36",
  },

  special: {
    label: "특수",
    color: "#FFDF00",
    background: "#493011",
  },
};

/* ========================================
   엔딩 정보 및 일러스트 경로
======================================== */

const ENDINGS: EndingInfo[] =
  ENDING_DATA.map((data, index) => {
    const stage =
      Math.floor(index / 3) + 1;

    const slot = (index % 3) + 1;

    const type =
      ENDING_TYPES[index % 3];

    const stageCode = String(
      stage
    ).padStart(2, "0");

    const endingCode = String(
      slot
    ).padStart(2, "0");

    return {
      id: `S${stageCode}_E${endingCode}`,

      number: index + 1,

      stage,

      type,

      title: data[0],

      achievement: data[1],

      story: data[2],

      image:
        `/images/endings/stage${stageCode}_${type}.png`,
    };
  });

/* ========================================
   개발용 미리보기 기록
   실제 저장 데이터와 분리
======================================== */

function createPreviewBook(
  mode: "all" | "mixed" | "locked"
): EndingBook {
  let result: EndingBook = {};

  if (mode === "locked") {
    return result;
  }

  ENDINGS.forEach((ending, index) => {
    if (
      mode === "mixed" &&
      index % 2 !== 0
    ) {
      return;
    }

    result = addEndingWin(
      result,
      ending.id,
      `preview-${ending.id}`
    );
  });

  return result;
}

/* ========================================
   엔딩 일러스트
   원본 2:3 비율
======================================== */

function EndingIllustration({
  ending,
  fullscreen = false,
}: {
  ending: EndingInfo;
  fullscreen?: boolean;
}) {
  const [failed, setFailed] =
    useState(false);

  return (
    <div
      className="relative mx-auto"
      style={{
        width: fullscreen
          ? "min(100%, 40dvh)"
          : "100%",

        aspectRatio: "2 / 3",
      }}
    >
      {failed ? (
        <div
          className="
            flex h-full w-full
            flex-col items-center
            justify-center gap-2
            text-center text-white
          "
        >
          <Clapperboard
            size={30}
            color="#FFD700"
          />

          <span className="text-xs font-black">
            이미지 로드 실패
          </span>

          <span className="break-all text-[10px]">
            {ending.image}
          </span>
        </div>
      ) : (
        <Image
          src={ending.image}
          alt={ending.title}
          fill
          unoptimized
          draggable={false}
          sizes={
            fullscreen
              ? "90vw"
              : "30vw"
          }
          style={{
            objectFit: "contain",
          }}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

/* ========================================
   엔딩 잠금 카드
   기존 디자인 유지
======================================== */

interface EndingCardProps {
  number: number;
}

function EndingCard({
  number,
}: EndingCardProps) {
  const [shaking, setShaking] =
    useState(false);

  return (
    <motion.button
      type="button"
      aria-label={`미획득 엔딩 ${number}번`}
      onClick={() => setShaking(true)}
      animate={{
        x: shaking
          ? [0, -5, 5, -4, 4, 0]
          : 0,
      }}
      transition={{
        duration: 0.3,
      }}
      onAnimationComplete={() =>
        setShaking(false)
      }
      className="
        relative flex aspect-[2/3] w-full
        flex-col items-center justify-between
        overflow-hidden rounded-xl
        border-[3px] border-[#100b19]
        px-2 py-3
        shadow-[0_5px_0_#100b19]
      "
      style={{
        background:
          "linear-gradient(145deg, #462867 0%, #2B1746 50%, #160D29 100%)",
      }}
    >
      {/* 골드 내부 테두리 */}

      <div
        className="
          pointer-events-none absolute inset-1
          rounded-lg border-2 border-[#E8BA48]
        "
      />

      {/* 카드 체크 패턴 */}

      <div
        className="
          pointer-events-none
          absolute inset-0
        "
        style={{
          backgroundImage:
            "repeating-conic-gradient(#ffffff08 0% 25%, transparent 0% 50%)",

          backgroundSize: "16px 16px",
        }}
      />

      {/* 카드 광택 */}

      <div
        className="
          pointer-events-none
          absolute inset-0
        "
        style={{
          background:
            "linear-gradient(135deg, #ffffff10 0%, transparent 45%, transparent 100%)",
        }}
      />

      {/* 카드 번호 */}

      <span
        className="
          relative z-10 font-mono
          text-xs font-black text-[#FFD76A]
        "
      >
        No.{String(number).padStart(3, "0")}
      </span>

      {/* 중앙 자물쇠 */}

      <div
        className="
          relative z-10 flex flex-col
          items-center gap-2
        "
      >
        <LockKeyhole
          size={34}
          strokeWidth={2.5}
          className="
            text-[#B6A2D0]
            drop-shadow-[0_3px_0_#100b19]
          "
        />

        <span
          className="
            text-[9px] font-black
            tracking-widest text-[#9D89BB]
          "
        >
          SECRET
        </span>
      </div>

      {/* 미획득 엔딩 제목 */}

      <span
        className="
          relative z-10 text-lg
          font-black tracking-widest
          text-white
        "
        style={{
          textShadow: "2px 2px 0 #000000",
        }}
      >
        ???
      </span>
    </motion.button>
  );
}

/* ========================================
   해금된 엔딩 카드
======================================== */

function UnlockedEndingCard({
  ending,
  onSelect,
}: {
  ending: EndingInfo;
  onSelect: () => void;
}) {
  const style =
    ENDING_STYLE[ending.type];

  return (
    <motion.button
      type="button"
      aria-label={`${ending.title} 상세 보기`}
      onClick={onSelect}
      whileHover={{
        y: -3,
      }}
      whileTap={{
        scale: 0.94,
      }}
      transition={{
        type: "spring",
        stiffness: 400,
        damping: 24,
      }}
      className="
        relative flex aspect-[2/3]
        w-full flex-col
        overflow-hidden rounded-xl
        border-[3px] border-[#100b19]
        shadow-[0_5px_0_#100b19]
      "
      style={{
        background:
          "linear-gradient(145deg,#462867,#160D29)",
      }}
    >
      {/* 체크무늬 */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute inset-0
        "
        style={{
          backgroundImage:
            "repeating-conic-gradient(#ffffff08 0% 25%, transparent 0% 50%)",

          backgroundSize: "16px 16px",
        }}
      />

      {/* 엔딩 번호 및 등급 */}

      <div
        className="
          relative z-10 flex w-full
          shrink-0 items-center
          justify-between gap-1
          px-1 py-1
        "
      >
        <span
          className="
            font-mono text-[10px]
            font-black text-[#FFD76A]
          "
        >
          No.
          {String(ending.number).padStart(
            3,
            "0"
          )}
        </span>

        <span
          className="
            rounded-md px-1 py-0.5
            text-[10px] font-black
            text-[#100B19]
          "
          style={{
            backgroundColor: style.color,
          }}
        >
          {style.label}
        </span>
      </div>

      {/* 2:3 일러스트 */}

      <div
        className="
          relative flex min-h-0
          w-full flex-1
          items-center justify-center
        "
      >
        <div
          className="relative h-full"
          style={{
            aspectRatio: "2 / 3",
            maxWidth: "100%",
          }}
        >
          <EndingIllustration
            ending={ending}
          />
        </div>
      </div>

      {/* 엔딩 이름 */}

      <div
        className="
          relative z-10 flex
          min-h-[25%] w-full
          shrink-0 items-center
          justify-center
          bg-[#19112F]
          px-1 py-1
        "
      >
        <span
          className="
            break-keep text-center
            text-[11px] font-black
            leading-tight text-white
          "
          style={{
            textShadow: "0 2px 0 #100B19",
          }}
        >
          {ending.title}
        </span>
      </div>
    </motion.button>
  );
}

/* ========================================
   엔딩 상세 팝업
======================================== */

function EndingDetailModal({
  ending,
  record,
  onClose,
}: {
  ending: EndingInfo;
  record: EndingBook[string];
  onClose: () => void;
}) {
  const style = ENDING_STYLE[ending.type];

  const firstDate = new Date(
    record.firstUnlockedAt
  ).toLocaleDateString("ko-KR");

  useEffect(() => {
    const handleKey = (
      event: KeyboardEvent
    ) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener(
      "keydown",
      handleKey
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKey
      );
    };
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{
        duration: 0.18,
      }}
      onClick={onClose}
      className="
        fixed inset-0 z-[999]
        flex items-center justify-center
        bg-black/80 p-4
        backdrop-blur-sm
      "
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={ending.title}
        initial={{
          opacity: 0,
          scale: 0.78,
          y: 25,
        }}
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
        }}
        exit={{
          opacity: 0,
          scale: 0.88,
          y: 15,
        }}
        transition={{
          type: "spring",
          stiffness: 350,
          damping: 26,
        }}
        onClick={(event) =>
          event.stopPropagation()
        }
        className="
          relative max-h-[92dvh]
          w-full max-w-[460px]
          overflow-y-auto overscroll-contain
          rounded-[26px]
          border-4 border-[#FFD76A]
          bg-[#19112F]
          p-4 text-white
          shadow-[0_0_0_5px_#100B19,0_10px_0_#100B19]
        "
      >
        {/* 제목 및 닫기 버튼 */}

        <div
          className="
            mb-3 flex items-center
            justify-between gap-3
          "
        >
          <h2
            className="
              break-keep text-xl
              font-black leading-tight
            "
          >
            {ending.title}
          </h2>

          <motion.button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="닫기"
            whileTap={{
              scale: 0.85,
            }}
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-xl border-[3px]
              border-[#100B19]
              bg-[#FF174F]
              shadow-[0_3px_0_#100B19]
            "
          >
            <X
              size={25}
              strokeWidth={4}
            />
          </motion.button>
        </div>

        {/* 엔딩 번호 및 분류 */}

        <div
          className="
            mb-3 flex items-center
            gap-2
          "
        >
          <span
            className="
              text-sm font-black
              text-[#FFD76A]
            "
          >
            No.
            {String(ending.number).padStart(
              3,
              "0"
            )}
          </span>

          <span
            className="
              rounded-md px-2 py-0.5
              text-xs font-black
              text-[#100B19]
            "
            style={{
              backgroundColor: style.color,
            }}
          >
            {style.label} 엔딩
          </span>

          <span
            className="
              text-xs font-black italic
              text-white/70
            "
          >
            STAGE{" "}
            {String(ending.stage).padStart(
              2,
              "0"
            )}
          </span>
        </div>

        {/* 엔딩 일러스트 */}

        <motion.div
          initial={{
            opacity: 0,
            y: 8,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.25,
            delay: 0.08,
          }}
        >
          <EndingIllustration
            ending={ending}
            fullscreen
          />
        </motion.div>

        {/* 엔딩 도감 스토리 */}

        <p
          className="
            mt-4 break-keep
            text-[15px] font-bold
            leading-relaxed
            text-[#E9E3F5]
          "
        >
          {ending.story}
        </p>

        {/* 획득 업적 */}

        <div
          className="
            mt-4 flex items-center
            gap-2 rounded-xl
            bg-[#30234C]
            px-3 py-3
          "
        >
          <Trophy
            size={25}
            strokeWidth={2.5}
            className="
              shrink-0
              text-yellow-300
            "
          />

          <div>
            <p
              className="
                text-[10px] font-black
                text-white/60
              "
            >
              획득 업적
            </p>

            <p
              className="
                text-sm font-black
                text-yellow-300
              "
            >
              {ending.achievement}
            </p>
          </div>
        </div>

        {/* 획득 기록 */}

        <div
          className="
            mt-4 border-t
            border-white/20
            pt-3
          "
        >
          <p
            className="
              text-xs font-bold
              text-[#BEB4D4]
            "
          >
            {firstDate} 최초 획득
            {" · "}
            총 {record.count}회 달성
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ========================================
   엔딩 도감 메인 페이지
======================================== */

export default function EndingCollectionPage() {
  const totalEndings = 21;

  const [book, setBook] =
    useState<EndingBook>({});

  const [selected, setSelected] =
    useState<EndingInfo | null>(null);

  const [isMuted, setIsMuted] =
    useState(false);

  const [preview, setPreview] =
    useState(false);

  const [loadError, setLoadError] =
    useState(false);

  const discoveredCount = ENDINGS.filter(
    (ending) => Boolean(book[ending.id])
  ).length;

  /* ========================================
     엔딩 기록 불러오기
  ======================================== */

  useEffect(() => {
    const params = new URLSearchParams(
      window.location.search
    );

    // 개발 서버 전용 테스트 기능

    if (
      process.env.NODE_ENV === "development" &&
      params.get("preview") === "1"
    ) {
      setPreview(true);

      setBook(
        createPreviewBook("all")
      );

      return;
    }

    const refresh = () => {
      try {
        setBook(loadEndingBook());
        setLoadError(false);
      } catch (error) {
        console.error(
          "엔딩 도감 불러오기 실패",
          error
        );

        setLoadError(true);
      }
    };

    refresh();

    window.addEventListener(
      "storage",
      refresh
    );

    window.addEventListener(
      "focus",
      refresh
    );

    window.addEventListener(
      "ntr:endings-changed",
      refresh
    );

    return () => {
      window.removeEventListener(
        "storage",
        refresh
      );

      window.removeEventListener(
        "focus",
        refresh
      );

      window.removeEventListener(
        "ntr:endings-changed",
        refresh
      );
    };
  }, []);

  /* ========================================
     공용 BGM 음소거 상태 동기화
  ======================================== */

  useEffect(() => {
    const audio = document.getElementById(
      "menu-bgm"
    ) as HTMLAudioElement | null;

    if (!audio) return;

    const syncMute = () => {
      setIsMuted(audio.muted);
    };

    syncMute();

    audio.addEventListener(
      "volumechange",
      syncMute
    );

    return () => {
      audio.removeEventListener(
        "volumechange",
        syncMute
      );
    };
  }, []);

  /* ========================================
     공용 BGM 음소거 버튼
  ======================================== */

  const handleToggleSound = () => {
    const audio = document.getElementById(
      "menu-bgm"
    ) as HTMLAudioElement | null;

    if (!audio) return;

    audio.muted = !audio.muted;

    setIsMuted(audio.muted);

    if (!audio.muted && audio.paused) {
      void audio.play().catch(() => {});
    }
  };

  /* ========================================
     수집 진행률
  ======================================== */

  const progress =
    (discoveredCount / totalEndings) * 100;

  /* ========================================
     개발용 테스트 상태 변경
     실제 기록 저장 안 함
  ======================================== */

  const changePreview = (
    mode: "all" | "mixed" | "locked"
  ) => {
    if (!preview) return;

    setSelected(null);
    setBook(createPreviewBook(mode));
  };

  const testUnlock = () => {
    if (!preview) return;

    const target = ENDINGS.find(
      (ending) => !book[ending.id]
    );

    if (!target) return;

    setBook((previous) =>
      addEndingWin(
        previous,
        target.id,
        `test-${Date.now()}`
      )
    );
  };

  return (
    <main
      className="
        game-safe-area relative mx-auto
        flex h-dvh w-full max-w-[480px]
        flex-col overflow-hidden
      "
      style={{
        background:
          "linear-gradient(180deg, #A240FF 0%, #7600DB 35%, #480093 70%, #21003D 100%)",
      }}
    >
      {/* 방사형 배경 */}

      <div
        className="
          pointer-events-none
          absolute inset-0
        "
        style={{
          background:
            "repeating-conic-gradient(from 0deg at 50% 20%, #ffffff14 0deg 5deg, transparent 5deg 15deg)",
        }}
      />

      {/* 도트 패턴 */}

      <div
        className="
          pointer-events-none
          absolute inset-0
        "
        style={{
          backgroundImage:
            "radial-gradient(#ffffff30 1.5px, transparent 1.5px)",

          backgroundSize: "14px 14px",
        }}
      />

      {/* ==================================
          상단 고정 헤더
      ================================== */}

      <header
        className="
          relative z-20 shrink-0
          px-4 pt-4 pb-3
        "
      >
        <div className="flex items-center justify-between">
          {/* 뒤로가기 */}

          <Link
            href="/stages"
            aria-label="스테이지 선택으로 돌아가기"
            className="
              game-button flex h-12 w-12
              items-center justify-center
              rounded-xl border-4 border-[#100b19]
              bg-[#00E5FF] text-[#100b19]
              shadow-[0_5px_0_#100b19]
              transition-transform
              active:translate-y-1
            "
          >
            <ArrowLeft
              size={28}
              strokeWidth={4}
            />
          </Link>

          {/* 도감 제목 */}

          <div className="flex flex-col items-center">
            <h1
              className="
                text-[clamp(24px,7vw,34px)]
                font-black tracking-tight
                text-white
              "
              style={{
                textShadow:
                  "3px 3px 0 #100b19, -2px -2px 0 #100b19, 2px -2px 0 #100b19, -2px 2px 0 #100b19",
              }}
            >
              엔딩 도감
            </h1>

            <span
              className="
                text-[11px] font-black italic
                tracking-widest text-yellow-300
              "
              style={{
                textShadow:
                  "2px 2px 0 #100b19",
              }}
            >
              ENDING COLLECTION
            </span>
          </div>

          {/* 사운드 버튼 */}

          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={
              isMuted
                ? "소리 켜기"
                : "소리 끄기"
            }
            aria-pressed={isMuted}
            className="
              game-button flex h-12 w-12
              items-center justify-center
              rounded-xl border-4 border-[#100b19]
              bg-[#00E5FF] text-[#100b19]
              shadow-[0_5px_0_#100b19]
              transition-transform
              active:translate-y-1
            "
          >
            {isMuted ? (
              <VolumeX
                size={26}
                strokeWidth={3}
              />
            ) : (
              <Volume2
                size={26}
                strokeWidth={3}
              />
            )}
          </button>
        </div>

        {/* ==================================
            엔딩 수집 진행도
        ================================== */}

        <div
          className="
            mt-5 rounded-xl border-4
            border-[#100b19] bg-[#19112F]
            p-3 shadow-[0_5px_0_#100b19]
          "
        >
          <div
            className="
              mb-2 flex items-center
              justify-between
            "
          >
            <div className="flex items-center gap-2">
              <Clapperboard
                size={23}
                color="#FFD700"
                strokeWidth={2.5}
              />

              <span
                className="
                  text-base font-black
                  text-white
                "
              >
                엔딩 수집
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span
                className="
                  text-xl font-black
                  text-yellow-300
                "
              >
                {discoveredCount}
              </span>

              <span
                className="
                  font-black text-white
                "
              >
                / {totalEndings}
              </span>
            </div>
          </div>

          {/* 프로그레스 바 */}

          <div
            role="progressbar"
            aria-label="엔딩 수집 진행률"
            aria-valuenow={discoveredCount}
            aria-valuemin={0}
            aria-valuemax={totalEndings}
            className="
              h-4 overflow-hidden rounded-sm
              border-2 border-black bg-[#40345C]
            "
          >
            <motion.div
              initial={{
                width: 0,
              }}
              animate={{
                width: `${progress}%`,
              }}
              transition={{
                duration: 0.5,
              }}
              className="h-full"
              style={{
                background:
                  "linear-gradient(90deg, #FF9800, #FFEA00)",
              }}
            />
          </div>
        </div>
      </header>

      {/* ==================================
          엔딩 카드 목록
          가로 3열 / 세로 7행
      ================================== */}

      <section
        className="
          relative z-10 min-h-0 flex-1
          overflow-y-auto overscroll-contain
          px-4 pt-3 pb-8
        "
      >
        {/* 개발용 테스트 메뉴 */}

        {preview && (
          <div
            className="
              mb-5 rounded-xl
              border-2 border-yellow-300
              bg-[#19112F] p-3
            "
          >
            <p
              className="
                mb-2 text-center
                text-xs font-black
                text-yellow-300
              "
            >
              TEST MODE · 실제 기록 변경 없음
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  changePreview("all")
                }
                className="
                  rounded-lg bg-green-400
                  p-2 text-xs font-black
                  text-black
                "
              >
                전체 해금
              </button>

              <button
                type="button"
                onClick={() =>
                  changePreview("locked")
                }
                className="
                  rounded-lg bg-pink-500
                  p-2 text-xs font-black
                  text-white
                "
              >
                전체 잠금
              </button>

              <button
                type="button"
                onClick={() =>
                  changePreview("mixed")
                }
                className="
                  rounded-lg bg-cyan-400
                  p-2 text-xs font-black
                  text-black
                "
              >
                일부 해금
              </button>

              <button
                type="button"
                onClick={testUnlock}
                className="
                  rounded-lg bg-yellow-300
                  p-2 text-xs font-black
                  text-black
                "
              >
                한 장씩 해금
              </button>
            </div>
          </div>
        )}

        {loadError && (
          <p
            className="
              mb-4 rounded-lg
              bg-red-950 p-3
              text-sm font-bold text-white
            "
          >
            저장된 엔딩 기록을 불러오지 못했습니다.
          </p>
        )}

        {/* 엔딩 카드 */}

        <div className="grid grid-cols-3 gap-3">
          {ENDINGS.map((ending) => {
            const unlocked =
              Boolean(book[ending.id]);

            if (!unlocked) {
              return (
                <EndingCard
                  key={ending.id}
                  number={ending.number}
                />
              );
            }

            return (
              <UnlockedEndingCard
                key={ending.id}
                ending={ending}
                onSelect={() =>
                  setSelected(ending)
                }
              />
            );
          })}
        </div>
      </section>

      {/* ==================================
          엔딩 상세 팝업
      ================================== */}

      <AnimatePresence>
        {selected && book[selected.id] && (
          <EndingDetailModal
            key={selected.id}
            ending={selected}
            record={book[selected.id]}
            onClose={() =>
              setSelected(null)
            }
          />
        )}
      </AnimatePresence>
    </main>
  );
}