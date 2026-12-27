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
  Bomb,
  X,
} from "lucide-react";

/* ========================================
   최애뺏기! - 역린 도감
======================================== */

type TabooLevel =
  | "normal"
  | "danger"
  | "critical"
  | "instant"
  | "special";

interface TabooEntry {
  number: number;
  title: string;
  description: string;
  level: TabooLevel;
  count?: number;
  date?: string;
}

const TOTAL = 37;

/* ========================================
   스테이지 이름
======================================== */

const STAGE_NAMES = [
  "이 과장",
  "바이럴 검거반",
  "최 대리",
  "명품녀",
  "방구석 콘솔 전쟁",
  "박 차장",
  "김 부장",
];

/* ========================================
   역린 제목
======================================== */

const TITLES = [
  // STAGE 01
  "미각의 갈라파고스",
  "근본충",
  "만년 과장",
  "아직 안 팔았으니 손실이 아니다",
  "사모님은 알고 계십니까?",

  // STAGE 02
  "바이럴 검거 완료",
  "긁?",
  "현실에서도 그러세요?",
  "작성글 보기",
  "어? 님 혹시…",

  // STAGE 03
  "밀가루에 그 돈을?",
  "착한맛도 매운맛입니다",
  "다이어트는 내일부터",
  "그래서 남자친구는요?",
  "좋은 소식 없으세요?",

  // STAGE 04
  "유행이 아니라 취향이거든요?",
  "정품 맞으시죠?",
  "통장 잔고의 품격",
  "남자친구의 품격",
  "자금 출처를 밝혀주세요",

  // STAGE 05
  "게임 수집 시뮬레이터",
  "응애 나 뉴비",
  "독점작 수호대",
  "장비는 프로, 실력은…",
  "기사님 어디 계세요?",

  // STAGE 06
  "감성에 얼마 주셨어요?",
  "혁신은 어디로?",
  "생태계인가요, 감옥인가요?",
  "앱등이의 선택적 합리주의",
  "잡스 없는 애플",

  // STAGE 07
  "올해는 다르다",
  "사직 노래방",
  "우승보다 어려운 가을",
  "고통의 대물림",
  "마지막 우승 당시",

  // STAGE 05 특수 역린
  "방구석 석학",
  "내사랑 뚱냥이"
];

/* ========================================
   역린 도감 스토리
   각 스테이지 collectionDescription
======================================== */

const STORIES = [
  // STAGE 01

  "변화를 거부하는 이 과장의 식성을 지적했다. 그의 입맛은 여전히 과거에 머물러 있다.",

  "자칭 라면 전문가의 미각에 의문을 제기했다. 계란 두 개는 영양을 위해서라고 한다.",

  "이 과장이 승진하지 못한 이유를 건드렸다. 박 차장은 사실 그의 입사 후배다.",

  "이 과장의 증권 계좌를 건드렸다. 그는 오늘도 자발적 장기투자자라고 주장한다.",

  "가족에게 숨겨왔던 이 과장의 투자 비밀을 알아냈다. 다음 날 그는 연차를 사용했다.",

  // STAGE 02

  "세상 모든 광고를 간파한다고 믿는 바이럴 검거반. 정작 본인이 바이럴로 지목되자 크게 동요했다.",

  "단 한 글자로 그의 평정심을 무너뜨렸다. 그는 자신이 긁히지 않았다는 사실을 증명하기 위해 장문의 글을 작성했다.",

  "온라인에서는 천하무적이지만 현실 이야기가 나오자 방어적인 태도를 보였다. 디스코드 친구는 200명이라고 한다.",

  "2년 전 페리카나 양념치킨을 극찬하는 게시글로 추천 847개를 받았던 그의 과거를 발견했다.",

  "치킨 커뮤니티의 전설적인 고정닉 황올순애기사단장의 정체를 알아냈다. 다음 날 해당 계정은 사라졌다.",

  // STAGE 03

  "즐거움에 원가 계산서를 들이밀었다.",

  "떡볶이를 먹다가 매운맛 자격 심사를 시작했다.",

  "메뉴를 추천하러 왔다가 식단 컨설팅을 시작했다.",

  "떡볶이 이야기에서 연애 상담까지 진출했다.",

  "회식 자리에서도 하면 안 되는 말을 해버렸다.",

  // STAGE 04

  "오픈런의 추억을 잘못 건드렸다.",

  "감정사 자격증 없이 명품 감정에 도전했다.",

  "패션 상담 중 갑자기 신용 조회를 시작했다.",

  "가방 이야기를 하다가 타인의 연애사까지 창작했다.",

  "가방 속에 무엇이 들어 있는지 먼저 확인했어야 했다.",

  // STAGE 05

  "라이브러리의 플레이 시간 정렬 버튼을 잘못 눌렀다.",

  "튜토리얼이 천 시간짜리인 게임도 있는 모양이다.",

  "끝나지 않을 콘솔 전쟁에 참전했다.",

  "게이밍 장비보다 교체가 시급한 것은 자신의 발언이었다.",

  "탑승한 버스의 목적지는 일대일 연습장이었다.",

  // STAGE 06

  "사과 한 조각의 가격을 잘못 계산했다.",

  "혁신의 정의에 관한 토론이 시작되었다.",

  "생태계 보호구역에 무단으로 진입했다.",

  "객관적인 소비자의 객관성을 의심해 버렸다.",

  "절대로 소환해서는 안 되는 전설의 인물을 소환했다.",

  // STAGE 07

  "매년 봄마다 피어나는 희망을 꺾어버렸다.",

  "부산 최대 규모의 노래방이라는 발언의 대가.",

  "가을 여행 일정에 대해 물어볼 상대를 잘못 골랐다.",

  "야구 이야기에서 가정교육까지 건드려 버렸다.",

  "1992년을 입에 올린 순간 시간 여행이 시작되었다.",

  // 특수 역린

  "인터넷 지식인을 잘못 건드린 결과 시험을 보게 되었다.",
];

/* ========================================
   역린 등급 스타일
======================================== */

const LEVEL_STYLES = {
  normal: {
    label: "주의",
    color: "#FFDF00",
    background:
      "linear-gradient(145deg,#FFF2B5,#FFAE00)",
  },

  danger: {
    label: "위험",
    color: "#FF8A00",
    background:
      "linear-gradient(145deg,#FFE1B5,#FF7200)",
  },

  critical: {
    label: "치명",
    color: "#FF4268",
    background:
      "linear-gradient(145deg,#FFD0CA,#FF4038)",
  },

  instant: {
    label: "즉사",
    color: "#DA80FF",
    background:
      "linear-gradient(145deg,#E6BDFF,#8D00D6)",
  },

  special: {
    label: "특수",
    color: "#21E8FF",
    background:
      "linear-gradient(145deg,#AEFFFF,#00A6DB)",
  },
};

const NUMBERS = Array.from(
  { length: TOTAL },
  (_, index) => index + 1
);

/* ========================================
   스테이지 및 역린 번호
======================================== */

function getStageNumber(number: number) {
  if (number === 36 || number === 37) return 5;

  return Math.ceil(number / 5);
}

function getTabooNumber(number: number) {
  if (number === 36) return 6;
  if (number === 37) return 7;

  return ((number - 1) % 5) + 1;
}

function getTabooId(number: number) {
  const stage = String(
    getStageNumber(number)
  ).padStart(2, "0");

  const taboo = String(
    getTabooNumber(number)
  ).padStart(2, "0");

  return `S${stage}_T${taboo}`;
}

function getLevel(number: number): TabooLevel {
  if (number === 36) {
    return "special";
  }

  const levels: TabooLevel[] = [
    "normal",
    "normal",
    "danger",
    "critical",
    "instant",
  ];

  return levels[(number - 1) % 5];
}

/* ========================================
   일러스트 경로
   public/images/endings/
======================================== */

function getImagePath(number: number) {
  const stage = String(
    getStageNumber(number)
  ).padStart(2, "0");

  const taboo = String(
    getTabooNumber(number)
  ).padStart(2, "0");

  return `/images/endings/stage${stage}_taboo${taboo}.png`;
}

/* ========================================
   도감 정보 생성
======================================== */

function createEntry(number: number): TabooEntry {
  return {
    number,
    title: TITLES[number - 1],
    description: STORIES[number - 1],
    level: getLevel(number),
  };
}

/* ========================================
   기존 발견 기록 읽기
   저장 데이터 변경 및 삭제 없음
======================================== */

function readDiscoveries() {
  const result: Record<number, TabooEntry> = {};

  try {
    const raw = localStorage.getItem(
      "discoveredTaboos"
    );

    if (!raw) return result;

    const data = JSON.parse(raw);

    if (!data || typeof data !== "object") {
      return result;
    }

    for (const [key, row] of Object.entries(data)) {
      if (!row) continue;

      const item =
        typeof row === "object"
          ? (row as Record<string, unknown>)
          : {};

      const id =
        item.tabooId ??
        item.id ??
        item.collectionNumber ??
        (Array.isArray(data) ? row : key);

      const number = NUMBERS.find(
        (n) =>
          getTabooId(n) === id ||
          String(n) === String(id)
      );

      if (!number) continue;

      if (
        item.unlocked === false ||
        item.discovered === false
      ) {
        continue;
      }

      const entry = createEntry(number);

      const description =
        item.collectionDescription ??
        item.description;

      result[number] = {
        ...entry,

        description:
          typeof description === "string" &&
          description.trim().length > 0
            ? description
            : entry.description,

        count:
          typeof item.count === "number"
            ? item.count
            : undefined,

        date:
          typeof item.firstDiscoveredAt === "string"
            ? item.firstDiscoveredAt
            : undefined,
      };
    }
  } catch {
    return result;
  }

  return result;
}

/* ========================================
   최초 발견 날짜
======================================== */

function formatDate(value?: string) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
}

/* ========================================
   일러스트 원본 표시
   가로 2 : 세로 3
======================================== */

function Illustration({
  entry,
  fullscreen = false,
}: {
  entry: TabooEntry;
  fullscreen?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  const path = getImagePath(entry.number);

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
            flex h-full w-full flex-col
            items-center justify-center
            gap-2 text-center text-white
          "
        >
          <Bomb size={30} />

          <span className="text-xs font-black">
            이미지 로드 실패
          </span>

          <span className="break-all text-[10px]">
            {path}
          </span>
        </div>
      ) : (
        <Image
          src={path}
          alt={entry.title}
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
   역린 등급 배지
======================================== */

function LevelBadge({
  level,
}: {
  level: TabooLevel;
}) {
  const style = LEVEL_STYLES[level];

  return (
    <span
      className="
        inline-flex shrink-0
        items-center justify-center
        rounded-md border-2 border-[#100B19]
        px-1.5 py-0.5
        text-[10px] font-black
        leading-none text-[#100B19]
      "
      style={{
        backgroundColor: style.color,
      }}
    >
      {style.label}
    </span>
  );
}

/* ========================================
   미발견 역린 카드
   기존 체크 패턴 및 흔들림 복구
======================================== */

function LockedTabooCard({
  number,
}: {
  number: number;
}) {
  const [shaking, setShaking] =
    useState(false);

  return (
    <motion.button
      type="button"
      aria-label={`미발견 역린 ${number}번`}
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
      whileTap={{
        scale: 0.96,
      }}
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
          "linear-gradient(145deg, #303054 0%, #17172F 50%, #101023 100%)",
      }}
    >
      {/* 핫핑크 내부 테두리 */}

      <div
        className="
          pointer-events-none absolute inset-1
          rounded-lg border-2 border-[#FF3978]
        "
      />

      {/* 카드 체크 패턴 */}

      <div
        className="
          pointer-events-none absolute inset-0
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
          pointer-events-none absolute inset-0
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
          text-xs font-black text-[#FF83AC]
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
        <motion.div
          animate={{
            rotate: shaking
              ? [0, -12, 12, -8, 8, 0]
              : 0,
          }}
          transition={{
            duration: 0.3,
          }}
        >
          <LockKeyhole
            size={34}
            strokeWidth={2.5}
            className="
              text-[#A8A8C8]
              drop-shadow-[0_3px_0_#100b19]
            "
          />
        </motion.div>

        <span
          className="
            text-[9px] font-black
            tracking-widest text-[#9898B8]
          "
        >
          SECRET
        </span>
      </div>

      {/* 미발견 역린 제목 */}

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
   발견 완료 카드
======================================== */

function UnlockedTabooCard({
  entry,
  onSelect,
}: {
  entry: TabooEntry;
  onSelect: () => void;
}) {
  const style = LEVEL_STYLES[entry.level];

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      aria-label={`${entry.title} 상세 보기`}
      whileHover={{
        y: -3,
      }}
      whileTap={{
        scale: 0.93,
      }}
      transition={{
        type: "spring",
        stiffness: 420,
        damping: 24,
      }}
      className="
        relative flex aspect-[2/3] w-full
        flex-col overflow-hidden
        rounded-xl border-[3px]
        border-[#100B19]
        shadow-[0_5px_0_#100B19]
      "
      style={{
        background:
          "linear-gradient(145deg,#292149,#100B20)",
      }}
    >
      {/* 일러스트 영역 */}

      <div
        className="
          relative flex min-h-0
          w-full flex-1 items-center
          justify-center overflow-hidden
        "
        style={{
          background: style.background,
        }}
      >
        {/* 기존 카드 체크 패턴 */}

        <div
          aria-hidden="true"
          className="
            pointer-events-none
            absolute inset-0
          "
          style={{
            backgroundImage:
              "repeating-conic-gradient(#ffffff18 0% 25%, transparent 0% 50%)",

            backgroundSize: "16px 16px",
          }}
        />

        {/* 카드 광택 */}

        <div
          aria-hidden="true"
          className="
            pointer-events-none
            absolute inset-0
          "
          style={{
            background:
              "linear-gradient(135deg,#ffffff38,transparent 60%)",
          }}
        />

        {/* 카드 번호 및 등급 */}

        <div
          className="
            absolute top-1 left-0
            z-20 flex w-full
            items-center justify-between
            gap-0.5 px-1
          "
        >
          <span
            className="
              rounded bg-white/90
              px-1 py-0.5
              font-mono text-[9px]
              font-black text-[#100B19]
            "
          >
            No.{String(entry.number).padStart(3, "0")}
          </span>

          <LevelBadge level={entry.level} />
        </div>

        {/* 원형 프로필 대신 일러스트 */}

        <div
          className="
            relative z-10
            flex h-full w-full
            items-center justify-center
            pt-6 pb-1
          "
        >
          <div
            className="relative h-full"
            style={{
              aspectRatio: "2 / 3",
              maxWidth: "100%",
            }}
          >
            <Illustration entry={entry} />
          </div>
        </div>
      </div>

      {/* 카드 제목 */}

      <div
        className="
          relative flex min-h-[28%]
          w-full shrink-0
          items-center justify-center
          bg-[#17132F]
          px-1 py-1
        "
      >
        <div
          aria-hidden="true"
          className="
            pointer-events-none
            absolute inset-0
          "
          style={{
            backgroundImage:
              "repeating-conic-gradient(#ffffff05 0% 25%, transparent 0% 50%)",

            backgroundSize: "16px 16px",
          }}
        />

        <span
          className="
            relative z-10
            break-keep text-center
            text-[11px] font-black
            leading-tight text-white
          "
          style={{
            textShadow: "0 2px 0 #100B19",
          }}
        >
          {entry.title}
        </span>
      </div>
    </motion.button>
  );
}

/* ========================================
   역린 상세 팝업
======================================== */

function TabooDetailModal({
  entry,
  onClose,
}: {
  entry: TabooEntry;
  onClose: () => void;
}) {
  const stageNumber = getStageNumber(
    entry.number
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="
        fixed inset-0 z-[999]
        flex items-center justify-center
        bg-black/75 p-4
        backdrop-blur-sm
      "
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={entry.title}
        initial={{
          scale: 0.78,
          opacity: 0,
          y: 30,
        }}
        animate={{
          scale: 1,
          opacity: 1,
          y: 0,
        }}
        exit={{
          scale: 0.88,
          opacity: 0,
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
          border-4 border-white
          bg-[#170F33]
          p-4 text-white
          shadow-[0_0_0_5px_#100B19,0_10px_0_#100B19]
        "
      >
        {/* 팝업 제목 */}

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
            {entry.title}
          </h2>

          <motion.button
            type="button"
            autoFocus
            aria-label="닫기"
            whileTap={{
              scale: 0.85,
            }}
            onClick={onClose}
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-xl border-[3px]
              border-[#100B19]
              bg-[#FF174F]
              text-white
              shadow-[0_3px_0_#100B19]
            "
          >
            <X
              size={25}
              strokeWidth={4}
            />
          </motion.button>
        </div>

        {/* 번호 및 등급 */}

        <div
          className="
            mb-3 flex items-center
            gap-2
          "
        >
          <span
            className="
              text-sm font-black
              text-[#FF83AC]
            "
          >
            No.{String(entry.number).padStart(3, "0")}
          </span>

          <LevelBadge level={entry.level} />

          <span
            className="
              text-xs font-bold
              text-white/75
            "
          >
            {STAGE_NAMES[stageNumber - 1]}의 역린
          </span>
        </div>

        {/* 일러스트 자체에는 추가 액자 없음 */}

        <motion.div
          initial={{
            opacity: 0,
            y: 10,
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
          <Illustration
            key={entry.number}
            entry={entry}
            fullscreen
          />
        </motion.div>

        {/* 기존 도감 스토리 */}

        <div className="mt-4">
          <p
            className="
              break-keep text-[15px]
              font-bold leading-relaxed
              text-[#E9E3F5]
            "
          >
            {entry.description}
          </p>
        </div>

        {/* 발견 기록 */}

        {(entry.date ||
          entry.count !== undefined) && (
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
              {entry.date && (
                <>
                  {formatDate(entry.date)} 처음 발견
                </>
              )}

              {entry.date &&
                entry.count !== undefined &&
                " · "}

              {entry.count !== undefined && (
                <>
                  모두 {entry.count}번 건드림
                </>
              )}
            </p>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

/* ========================================
   역린 도감 메인 페이지
======================================== */

export default function TabooCollectionPage() {
  const [entries, setEntries] = useState<
    Record<number, TabooEntry>
  >({});

  const [selected, setSelected] =
    useState<TabooEntry | null>(null);

  const [muted, setMuted] =
    useState(false);

  const [preview, setPreview] =
    useState(false);

  /* ========================================
     기존 발견 데이터 로드
  ======================================== */

  useEffect(() => {
    const params = new URLSearchParams(
      window.location.search
    );

    /* 개발용 미리보기 */

    if (
      process.env.NODE_ENV === "development" &&
      params.get("preview") === "1"
    ) {
      setPreview(true);

      const sample: Record<number, TabooEntry> = {};

      for (const number of NUMBERS) {
        sample[number] = createEntry(number);
      }

      setEntries(sample);
      return;
    }

    const refresh = () => {
      setEntries(readDiscoveries());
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

    return () => {
      window.removeEventListener(
        "storage",
        refresh
      );

      window.removeEventListener(
        "focus",
        refresh
      );
    };
  }, []);

  /* ========================================
     공용 BGM 음소거 동기화
  ======================================== */

  useEffect(() => {
    const audio = document.getElementById(
      "menu-bgm"
    ) as HTMLAudioElement | null;

    if (!audio) return;

    const sync = () => {
      setMuted(audio.muted);
    };

    sync();

    audio.addEventListener(
      "volumechange",
      sync
    );

    return () => {
      audio.removeEventListener(
        "volumechange",
        sync
      );
    };
  }, []);

  /* ========================================
     ESC 팝업 닫기
  ======================================== */

  useEffect(() => {
    if (!selected) return;

    const handleKey = (
      event: KeyboardEvent
    ) => {
      if (event.key === "Escape") {
        setSelected(null);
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
  }, [selected]);

  /* ========================================
     음소거 전환
  ======================================== */

  const toggleMute = () => {
    const audio = document.getElementById(
      "menu-bgm"
    ) as HTMLAudioElement | null;

    if (!audio) return;

    audio.muted = !audio.muted;

    setMuted(audio.muted);

    if (!audio.muted && audio.paused) {
      void audio.play().catch(() => {});
    }
  };

  /* ========================================
     수집 진행률
  ======================================== */

  const discoveredCount =
    Object.keys(entries).length;

  const progress =
    (discoveredCount / TOTAL) * 100;

  return (
    <main
      className="
        game-safe-area relative mx-auto
        flex h-dvh w-full max-w-[480px]
        flex-col overflow-hidden
      "
      style={{
        background: `
          linear-gradient(
            180deg,
            #FF245F 0%,
            #E00057 35%,
            #92003F 70%,
            #390020 100%
          )
        `,
      }}
    >
      {/* ==================================
          방사형 배경
      ================================== */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute inset-0
        "
        style={{
          background: `
            repeating-conic-gradient(
              from 0deg at 50% 20%,
              #ffffff14 0deg 5deg,
              transparent 5deg 15deg
            )
          `,
        }}
      />

      {/* 도트 패턴 */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute inset-0
        "
        style={{
          backgroundImage:
            "radial-gradient(#ffffff25 1px,transparent 1px)",

          backgroundSize: "8px 8px",
        }}
      />

      {/* ==================================
          상단 헤더
      ================================== */}

      <header
        className="
          relative z-10 flex
          items-center justify-between
          px-4 py-4
        "
      >
        {/* 뒤로가기 */}

        <Link
          href="/stages"
          aria-label="뒤로가기"
          className="
            flex h-11 w-11 items-center
            justify-center rounded-xl
            border-4 border-[#100B19]
            bg-cyan-400 text-[#100B19]
            shadow-[0_4px_0_#100B19]
            transition-transform active:scale-90
          "
        >
          <ArrowLeft
            size={26}
            strokeWidth={3}
          />
        </Link>

        {/* 타이틀 */}

        <div className="text-center">
          <h1
            className="
              text-3xl font-black
              text-white
            "
            style={{
              textShadow: "0 4px 0 #100B19",
            }}
          >
            역린 도감
          </h1>

          <p
            className="
              mt-1 text-xs font-black
              italic text-yellow-300
            "
          >
            TABOO COLLECTION
          </p>
        </div>

        {/* 음소거 */}

        <button
          type="button"
          onClick={toggleMute}
          aria-label="음소거 전환"
          className="
            flex h-11 w-11 items-center
            justify-center rounded-xl
            border-4 border-[#100B19]
            bg-cyan-400 text-[#100B19]
            shadow-[0_4px_0_#100B19]
            transition-transform active:scale-90
          "
        >
          {muted ? (
            <VolumeX size={24} />
          ) : (
            <Volume2 size={24} />
          )}
        </button>
      </header>

      {/* ==================================
          역린 발견 진행률
      ================================== */}

      <section
        className="
          relative z-10 mx-4 mb-3
          rounded-2xl border-4
          border-[#100B19]
          bg-[#170F33]
          p-3
          shadow-[0_5px_0_#100B19]
        "
      >
        <div
          className="
            mb-2 flex items-center
            justify-between
            font-black text-white
          "
        >
          <div className="flex items-center gap-2">
            <Bomb
              size={22}
              className="text-pink-500"
            />

            역린 발견
          </div>

          <span>
            <span
              className="
                text-xl text-yellow-300
              "
            >
              {discoveredCount}
            </span>

            {" / "}

            {TOTAL}
          </span>
        </div>

        {/* 진행률 바 */}

        <div
          role="progressbar"
          aria-label="역린 발견 진행률"
          aria-valuemin={0}
          aria-valuemax={TOTAL}
          aria-valuenow={discoveredCount}
          className="
            h-4 overflow-hidden
            rounded border-2
            border-black bg-[#382D52]
          "
        >
          <motion.div
            initial={{ width: 0 }}
            animate={{
              width: `${progress}%`,
            }}
            transition={{
              duration: 0.6,
              ease: "easeOut",
            }}
            className="h-full"
            style={{
              background:
                "linear-gradient(90deg,#FF0054,#FFB800)",
            }}
          />
        </div>
      </section>

      {/* ==================================
          스테이지별 역린 카드
      ================================== */}

      <section
        className="
          relative z-10 min-h-0 flex-1
          overflow-y-auto overscroll-contain
          px-4 pt-3 pb-10
        "
      >
        {preview && (
          <p
            className="
              mb-3 text-center
              text-xs font-bold
              text-white/80
            "
          >
            개발용 일러스트 미리보기
          </p>
        )}

        {STAGE_NAMES.map((name, index) => {
          const stage = index + 1;

          const group = NUMBERS.filter(
            (number) =>
              getStageNumber(number) === stage
          );

          const unlockedCount = group.filter(
            (number) => entries[number]
          ).length;

          return (
            <section
              key={stage}
              className="mb-7"
            >
              {/* 스테이지 이름 */}

              <div
                className="
                  mb-3 flex items-center
                  justify-between font-black
                "
              >
                <h2
                  className="
                    text-sm text-white
                  "
                  style={{
                    textShadow:
                      "0 2px 0 #100B19",
                  }}
                >
                  <span
                    className="
                      italic text-yellow-300
                    "
                  >
                    STAGE{" "}
                    {String(stage).padStart(2, "0")}
                  </span>

                  {" "}

                  {name}
                </h2>

                <span
                  className="
                    text-sm font-black
                    text-yellow-300
                  "
                >
                  {unlockedCount}/{group.length}
                </span>
              </div>

              {/* 3열 카드 배치 */}

              <div
                className="
                  grid grid-cols-3
                  gap-x-3 gap-y-4
                "
              >
                {group.map((number) => {
                  const entry = entries[number];

                  return entry ? (
                    <UnlockedTabooCard
                      key={number}
                      entry={entry}
                      onSelect={() =>
                        setSelected(entry)
                      }
                    />
                  ) : (
                    <LockedTabooCard
                      key={number}
                      number={number}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}
      </section>

      {/* ==================================
          상세 팝업 및 퇴장 애니메이션
      ================================== */}

      <AnimatePresence>
        {selected && (
          <TabooDetailModal
            key={selected.number}
            entry={selected}
            onClose={() =>
              setSelected(null)
            }
          />
        )}
      </AnimatePresence>
    </main>
  );
}