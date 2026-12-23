"use client";

import { useState } from "react";
import { Swords } from "lucide-react";

import QuizModal from "@/components/modal/QuizModal";

import type {
  QuizSession,
  QuizResult,
  QuizChoice,
  PublicQuizQuestion,
  QuizQuestionResult,
} from "@/types/quiz";

/* ========================================
   퀴즈 UI 테스트 전용
   실제 게임 데이터와 무관
======================================== */

const questions: PublicQuizQuestion[] = [
  {
    id: "TEST01",
    category: "worldHistory",
    difficulty: "easy",
    question: "다음 중 세계 4대 문명에 해당하지 않는 것은?",
    options: [
      "이집트 문명",
      "인더스 문명",
      "마야 문명",
      "메소포타미아 문명",
    ],
  },
  {
    id: "TEST02",
    category: "worldHistory",
    difficulty: "easy",
    question: "파라오는 어느 문명의 통치자를 의미하는가?",
    options: [
      "이집트",
      "그리스",
      "로마",
      "메소포타미아",
    ],
  },
  {
    id: "TEST03",
    category: "worldHistory",
    difficulty: "normal",
    question: "제2차 세계대전이 발발한 연도는?",
    options: [
      "1914년",
      "1939년",
      "1941년",
      "1945년",
    ],
  },
  {
    id: "TEST04",
    category: "worldHistory",
    difficulty: "hard",
    question:
      "1941년 독일이 소련을 침공한 작전의 명칭은?",
    options: [
      "오버로드 작전",
      "횃불 작전",
      "시장 정원 작전",
      "바르바로사 작전",
    ],
  },
  {
    id: "TEST05",
    category: "worldHistory",
    difficulty: "hard",
    question:
      "나치 독일의 선전장관을 역임한 인물은?",
    options: [
      "하인리히 힘러",
      "요제프 괴벨스",
      "헤르만 괴링",
      "루돌프 헤스",
    ],
  },
];

/* 테스트 전용 정답 */

const correctAnswers: QuizChoice[] = [
  3, 1, 2, 4, 2,
];

const explanations = [
  "마야 문명은 중앙아메리카에서 발전한 문명이다.",
  "파라오는 고대 이집트의 통치자를 의미한다.",
  "1939년 독일의 폴란드 침공으로 유럽에서 전쟁이 발발했다.",
  "바르바로사 작전은 1941년 독일의 소련 침공 작전이다.",
  "요제프 괴벨스는 나치 독일의 선전장관이었다.",
];

export default function QuizTestPage() {
  const [session, setSession] =
    useState<QuizSession | null>(null);

  const [result, setResult] =
    useState<QuizResult | null>(null);

  const [details, setDetails] =
    useState<QuizQuestionResult[]>([]);

  const [emotion, setEmotion] =
    useState("비웃음");

  const [dialogue, setDialogue] = useState(
    "말 좆같이 하누ㅋㅋㅋ 그럼 님 세계사 실력이나 한번 봅시다. 준비됐나?"
  );

  /* 배포 환경에서 테스트 차단 */

  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  /* 퀴즈 시작 */

  const startQuiz = () => {
    setDetails([]);
    setResult(null);
    setEmotion("째려보기");

    setSession({
      sessionId: "TEST_SESSION",
      stageId: 5,
      triggerId: "TEST_WORLD_HISTORY",
      category: "worldHistory",
      status: "playing",
      questions,
      currentIndex: 0,
      answers: [],
      timeLimit: 15,
      expiresAt: Date.now() + 15000,
    });
  };

  /* 테스트 채점 */

  const handleAnswer = async (
    answer: QuizChoice | null
  ) => {
    if (!session) return;

    const index = session.currentIndex;

    const correctAnswer =
      correctAnswers[index];

    const isCorrect =
      answer === correctAnswer;

    /* 서버 응답 대기 연출 */

    await new Promise<void>((resolve) =>
      setTimeout(resolve, 600)
    );

    const newDetails: QuizQuestionResult[] = [
      ...details,
      {
        questionId: questions[index].id,
        selectedAnswer: answer,
        correctAnswer,
        isCorrect,
        explanation: explanations[index],
      },
    ];

    setDetails(newDetails);

    setEmotion(
      isCorrect ? "당황" : "비웃음"
    );

    const newAnswers = [
      ...session.answers,
      {
        questionId: questions[index].id,
        selectedAnswer: answer,
      },
    ];

    /* 마지막 문제 */

    if (index === questions.length - 1) {
      const correctCount =
        newDetails.filter(
          (item) => item.isCorrect
        ).length;

      const score = correctCount * 20;

      const persuasionChanges = [
        -30, -20, -10, 15, 30, 40,
      ];

      setSession({
        ...session,
        status: "finished",
        answers: newAnswers,
        expiresAt: null,
      });

      setEmotion(
        correctCount === 5
          ? "함락"
          : correctCount >= 3
            ? "당황"
            : "비웃음"
      );

      setResult({
        sessionId: session.sessionId,
        category: session.category,
        totalCount: questions.length,
        correctCount,
        wrongCount:
          questions.length - correctCount,
        score,

        npcReaction:
          correctCount === 5
            ? "……뭐임? 님 진짜 세계사 전공자임?"
            : correctCount >= 3
              ? "어라...? 생각보다 좀 치네?"
              : "ㅋㅋㅋㅋ 님이야말로 게임으로 역사 배우셨나 봐요?",

        reward: {
          turnChange:
            correctCount >= 4 ? 1 : 0,

          persuasionChange:
            persuasionChanges[correctCount],

          specialEnding: false,
        },

        details: newDetails,
      });

      return;
    }

    /* 다음 문제 */

    setSession({
      ...session,
      currentIndex: index + 1,
      answers: newAnswers,
      expiresAt: Date.now() + 15000,
    });
  };

  /* 퀴즈 종료 */

  const handleContinue = () => {
    if (result) {
      setDialogue(result.npcReaction);
    }

    setSession(null);
    setResult(null);
    setDetails([]);
  };

  return (
    <main
      className="
        relative mx-auto flex h-dvh
        w-full max-w-[540px]
        flex-col overflow-hidden
        bg-[#100B25]
      "
    >
      {/* 배경 */}

      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'url("/images/backgrounds/stage5backgraund.png")',
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      {/* 캐릭터 */}

      <div
        className="
          pointer-events-none
          absolute inset-x-0 bottom-0
          flex h-[87%] items-end
          justify-center
        "
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/images/characters/5_${emotion}.png`}
          alt="음침녀"
          className="
            h-full w-full
            object-contain object-bottom
          "
        />
      </div>

      {/* 상단 그라데이션 */}

      <div
        className="
          pointer-events-none absolute
          inset-x-0 top-0 h-48
          bg-gradient-to-b
          from-black/80 to-transparent
        "
      />

      {/* 상단 HUD */}

      <header className="relative z-10 p-5">
        <p className="font-black italic text-yellow-300">
          STAGE 05 · TEST
        </p>

        <h1 className="text-xl font-black text-white">
          방구석 콘솔 전쟁
        </h1>

        <div className="mt-4 flex justify-between font-black text-white">
          <span>♥ 설득력</span>
          <span>45%</span>
        </div>

        <div
          className="
            mt-2 h-4 overflow-hidden
            rounded-md border-2
            border-black bg-[#332A50]
          "
        >
          <div className="h-full w-[45%] bg-[#FF006A]" />
        </div>
      </header>

      <div className="flex-1" />

      {/* 하단 대화창 */}

      <section className="relative z-10 px-3 pb-5">

        <div
          className="
            relative z-10 ml-4 inline-block
            -mb-3 rounded-lg
            border-[3px] border-black
            bg-[#FFDF00]
            px-5 py-1
            font-black text-black
          "
        >
          음침녀
        </div>

        <div
          className="
            relative z-10 ml-2 inline-block
            rounded-lg border-[3px]
            border-black bg-[#FF1744]
            px-3 py-1
            text-sm font-black text-white
          "
        >
          역린 발동!
        </div>

        <div
          className="
            min-h-[132px]
            rounded-2xl
            border-[3px] border-[#FF4060]
            bg-[#100B25]/75
            px-5 pb-4 pt-6
            font-bold leading-7 text-white
            shadow-[0_5px_0_#100b19]
            backdrop-blur-sm
          "
        >
          {dialogue}
        </div>

        <button
          type="button"
          onClick={startQuiz}
          className="
            game-button mt-3
            flex h-14 w-full
            items-center justify-center
            gap-3 rounded-xl
            border-4 border-white
            bg-gradient-to-r
            from-[#FF006A] to-[#A100FF]
            text-xl font-black text-white
            shadow-[0_5px_0_#100b19]
            outline-[3px] outline-black
          "
        >
          <Swords size={26} />
          도전하기
        </button>

      </section>

      {/* 실제 제작한 퀴즈 팝업 */}

      {session && (
        <QuizModal
          session={session}
          result={result}
          onAnswer={handleAnswer}
          onContinue={handleContinue}
        />
      )}

    </main>
  );
}