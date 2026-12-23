// src/data/quizzes/mathematics.ts
// Q06 서버용 문제은행. 정답, 해설, NPC 반응은 제출 후 공개합니다.
// recommendedSeconds는 문항별 권장 시간이며 실제 타이머는 서버가 결정합니다.
import type { QuizQuestion } from "@/types/quiz";

const rounds = ["blocks", "trigonometry", "euler", "calculus", "riemann"] as const;

export type MathematicsQuestion = QuizQuestion & {
  round: (typeof rounds)[number];
  isBoss: boolean;
  npcTaunt: string;
  recommendedSeconds: number;
};

export const mathematicsQuestions: MathematicsQuestion[] = [
  {
    "id": "MA001",
    "category": "mathematics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "blocks",
    "recommendedSeconds": 60,
    "question": "한 변이 6인 정육면체의 한 꼭짓점에서 가장 먼 꼭짓점까지 표면만 따라 걷는다. 최단 거리는?",
    "options": [
      "6√3",
      "6√5",
      "12√2",
      "18"
    ],
    "correctAnswer": 2,
    "explanation": "인접한 두 면을 펼치면 12×6 직사각형이다. 그 대각선 길이는 √180 = 6√5다.",
    "npcTaunt": "6√3은 벽 뚫기 켰을 때고요."
  },
  {
    "id": "MA002",
    "category": "mathematics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "blocks",
    "recommendedSeconds": 60,
    "question": "6×9×12개의 단위 블록으로 직육면체를 쌓았다. 공간대각선이 내부를 지나는 블록은 몇 개일까?",
    "options": [
      "18",
      "21",
      "24",
      "27"
    ],
    "correctAnswer": 1,
    "explanation": "한 방향의 세 길이를 3으로 나누면 2, 3, 4다. 이 구간 안에서 격자면을 만나는 서로 다른 지점은 1/4, 1/3, 1/2, 2/3, 3/4다. 구간당 6개씩 총 18개다.",
    "npcTaunt": "모서리만 스친 블록은 견적에서 빼 주세요."
  },
  {
    "id": "MA003",
    "category": "mathematics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "blocks",
    "recommendedSeconds": 45,
    "question": "10×8×6 블록 창고의 겉면 전체를 칠했다. 정확히 두 면만 칠해진 단위 블록 수는?",
    "options": [
      "24",
      "80",
      "72",
      "104"
    ],
    "correctAnswer": 3,
    "explanation": "꼭짓점을 제외한 모서리 위의 블록이다. 4×(8+6+4) = 72개다.",
    "npcTaunt": "구석에 있는 애들은 페인트를 세 번 맞았어요."
  },
  {
    "id": "MA004",
    "category": "mathematics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "blocks",
    "recommendedSeconds": 60,
    "question": "폭 12, 높이 9인 포물선 아치가 있다. 바닥 양 끝은 높이 0이다. 높이 5에서 수평 폭은?",
    "options": [
      "4",
      "6",
      "8",
      "10"
    ],
    "correctAnswer": 3,
    "explanation": "중앙을 x=0으로 잡으면 y=9−x²/4. y=5일 때 x=±4이므로 폭은 8이다.",
    "npcTaunt": "반쪽만 지으면 나머지는 누가 지어요?"
  },
  {
    "id": "MA005",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "trigonometry",
    "recommendedSeconds": 60,
    "question": "탑 꼭대기의 앙각은 30°. 평지에서 탑 쪽으로 20m 가니 60°다. 눈높이 기준 탑 높이는?",
    "options": [
      "10m",
      "20m",
      "20√3m",
      "10√3m"
    ],
    "correctAnswer": 4,
    "explanation": "가까운 지점부터 탑까지 x라 두면 √3x=(x+20)/√3. x=10이므로 높이는 10√3m다.",
    "npcTaunt": "블록 세러 올라가는 시간도 제한 시간에 포함돼요."
  },
  {
    "id": "MA006",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "trigonometry",
    "recommendedSeconds": 45,
    "question": "두 지붕 경사각 α, β는 예각이다. tan α=1/2, tan β=1/3일 때 α+β는?",
    "options": [
      "30°",
      "45°",
      "60°",
      "75°"
    ],
    "correctAnswer": 2,
    "explanation": "tan(α+β)=(1/2+1/3)÷(1−1/6)=1이다. 두 각이 모두 예각이므로 합은 45°다.",
    "npcTaunt": "기울기 두 개 그냥 더하신 분?"
  },
  {
    "id": "MA007",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "trigonometry",
    "recommendedSeconds": 60,
    "question": "길이 8과 10인 두 보가 한 점에서 120°로 만난다. 반대쪽 두 끝 사이의 거리는?",
    "options": [
      "2√21",
      "2√41",
      "2√61",
      "18"
    ],
    "correctAnswer": 3,
    "explanation": "코사인 법칙으로 거리의 제곱은 64+100−160cos120°=244다.",
    "npcTaunt": "둔각인데 마이너스 부호 하나 놓치셨죠?"
  },
  {
    "id": "MA008",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "trigonometry",
    "recommendedSeconds": 60,
    "question": "회전 조명의 밝기가 5+3sin θ+4cos θ다. θ가 한 바퀴 돌 때 최댓값은?",
    "options": [
      "10",
      "12",
      "9",
      "5+√7"
    ],
    "correctAnswer": 1,
    "explanation": "3sin θ+4cos θ의 진폭은 √(3²+4²)=5다. 둘이 동시에 1이 될 수 없어서 12가 아니다.",
    "npcTaunt": "태양 두 개 설치하셨어요?"
  },
  {
    "id": "MA009",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "euler",
    "recommendedSeconds": 45,
    "question": "복소평면에서 1+i를 원점 기준 반시계로 π/2만큼 돌렸다. 새 좌표를 복소수로 쓰면?",
    "options": [
      "1−i",
      "−1−i",
      "1+i",
      "−1+i"
    ],
    "correctAnswer": 4,
    "explanation": "오일러 공식으로 e^(iπ/2)=i다. (1+i)i=i−1이다.",
    "npcTaunt": "시계 방향으로 돌리면 옆집입니다.",
    "sourceUrl": "https://live.ocw.mit.edu/courses/es-1803-differential-equations-spring-2024/mites_1803_s24_topic4.pdf#page=5"
  },
  {
    "id": "MA010",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "euler",
    "recommendedSeconds": 60,
    "question": "오일러 공식으로 (1+i)¹²을 계산하면?",
    "options": [
      "64",
      "−64",
      "64i",
      "−64i"
    ],
    "correctAnswer": 2,
    "explanation": "1+i=√2·e^(iπ/4). 12제곱하면 64·e^(3πi)=−64다.",
    "npcTaunt": "크기만 구하고 퇴근하시면 안 돼요.",
    "sourceUrl": "https://live.ocw.mit.edu/courses/es-1803-differential-equations-spring-2024/mites_1803_s24_topic4.pdf#page=5"
  },
  {
    "id": "MA011",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "euler",
    "recommendedSeconds": 60,
    "question": "z=e^(iπ/3)일 때 z²⁰²⁶+z⁻²⁰²⁶의 값은?",
    "options": [
      "−1",
      "0",
      "1",
      "2"
    ],
    "correctAnswer": 1,
    "explanation": "z의 주기는 6이고 2026을 6으로 나눈 나머지는 4다. 따라서 2cos(4π/3)=−1이다.",
    "npcTaunt": "2026번 곱하려고 계산기 켜셨죠?",
    "sourceUrl": "https://live.ocw.mit.edu/courses/es-1803-differential-equations-spring-2024/mites_1803_s24_topic4.pdf#page=5"
  },
  {
    "id": "MA012",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "euler",
    "recommendedSeconds": 60,
    "question": "정칠각형의 조명 7개가 단위원 위에 있다. z=e^(2πi/7)일 때 z+z²+⋯+z⁶은?",
    "options": [
      "0",
      "1",
      "−1",
      "7"
    ],
    "correctAnswer": 3,
    "explanation": "1+z+⋯+z⁶=(1−z⁷)/(1−z)=0이다. 문제에서는 첫 항 1이 빠졌다.",
    "npcTaunt": "꺼진 조명 하나가 함정이었어요.",
    "sourceUrl": "https://live.ocw.mit.edu/courses/es-1803-differential-equations-spring-2024/mites_1803_s24_topic4.pdf#page=5"
  },
  {
    "id": "MA013",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "calculus",
    "recommendedSeconds": 75,
    "question": "반지름 5인 반원에 직사각형을 내접시킨다. 밑변은 지름 위에 있다. 최대 넓이는?",
    "options": [
      "25/2",
      "20",
      "50",
      "25"
    ],
    "correctAnswer": 4,
    "explanation": "반폭 x와 높이 y는 x²+y²=25를 만족한다. 넓이 2xy≤x²+y²=25이고 x=y에서 등호가 성립한다.",
    "npcTaunt": "도면은 커 보이는데 넓이는 왜 줄었죠?"
  },
  {
    "id": "MA014",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "calculus",
    "recommendedSeconds": 75,
    "question": "가로세로 12인 정사각형 종이의 네 귀에서 한 변 x인 정사각형을 잘라 뚜껑 없는 상자를 만든다. 부피가 최대인 x는?",
    "options": [
      "1",
      "2",
      "3",
      "4"
    ],
    "correctAnswer": 2,
    "explanation": "0<x<6에서 V=x(12−2x)²이고 V′=(12−2x)(12−6x)다. 내부 극댓값은 x=2에서 나온다.",
    "npcTaunt": "상자 높이만 키우면 바닥이 사라져요."
  },
  {
    "id": "MA015",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "calculus",
    "recommendedSeconds": 60,
    "question": "회전 계단의 중심선이 (3cos t, 3sin t, 4t)다. t가 0에서 2π까지 변할 때 곡선 길이는?",
    "options": [
      "6π",
      "8π",
      "10π",
      "14π"
    ],
    "correctAnswer": 3,
    "explanation": "미분하면 (−3sin t, 3cos t, 4)다. 속력은 항상 5이므로 길이는 5×2π다.",
    "npcTaunt": "원 둘레만 걸으면 2층을 못 가죠."
  },
  {
    "id": "MA016",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "calculus",
    "recommendedSeconds": 75,
    "question": "지붕 단면 y=4−x²와 바닥 y=0으로 둘러싸인 넓이는?",
    "options": [
      "32/3",
      "16/3",
      "8",
      "16"
    ],
    "correctAnswer": 1,
    "explanation": "교점은 x=±2다. 2×[4x−x³/3]을 0에서 2까지 계산하면 32/3이다.",
    "npcTaunt": "직사각형으로 견적 내면 자재가 남아요."
  },
  {
    "id": "MA017",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": true,
    "round": "riemann",
    "recommendedSeconds": 45,
    "question": "리만 가설이 참일 때 반드시 맞는 문장은? ζ는 리만 제타 함수다.",
    "options": [
      "모든 영점의 실수부가 1/2다",
      "모든 비자명한 영점의 허수부가 1/2다",
      "모든 비자명한 영점의 실수부가 1/2다",
      "모든 영점이 음의 짝수다"
    ],
    "correctAnswer": 3,
    "explanation": "가설의 대상은 비자명한 영점이다. −2, −4 등 음의 짝수는 자명한 영점이라 제외한다.",
    "npcTaunt": "‘비자명한’이라는 말에 발목 잡혔네요.",
    "sourceUrl": "https://dlmf.nist.gov/25.10"
  },
  {
    "id": "MA018",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": true,
    "round": "riemann",
    "recommendedSeconds": 60,
    "question": "리만 제타 함수 ζ의 영점이라고 엄밀히 확인된다면 리만 가설을 반박하는 후보는?",
    "options": [
      "−8",
      "1/2+17i",
      "−14",
      "3/5+17i"
    ],
    "correctAnswer": 4,
    "explanation": "3/5는 0과 1 사이지만 1/2가 아니다. 이 점이 영점이라는 가정에서만 반례가 된다. 실제 발견된 반례가 아니다.",
    "npcTaunt": "가정입니다. 아직 수학계에 속보 보내지 마세요.",
    "sourceUrl": "https://dlmf.nist.gov/25.10"
  },
  {
    "id": "MA019",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": true,
    "round": "riemann",
    "recommendedSeconds": 60,
    "question": "가정상 ζ(0.3+8i)=0이다. 실수축과 직선 Re(s)=1/2에 대한 대칭으로 원래 점 외에 따라오는 서로 다른 영점은 몇 개일까?",
    "options": [
      "1개",
      "3개",
      "4개",
      "무한히 많다"
    ],
    "correctAnswer": 2,
    "explanation": "0.3−8i, 0.7+8i, 0.7−8i 세 점이다. 문제의 출발점은 대칭을 묻기 위한 가상 반례다.",
    "npcTaunt": "원래 점을 왜 또 세셨어요?",
    "sourceUrl": "https://dlmf.nist.gov/25.10"
  },
  {
    "id": "MA020",
    "category": "mathematics",
    "difficulty": "hard",
    "isBoss": true,
    "round": "riemann",
    "recommendedSeconds": 60,
    "question": "리만 가설의 임계선 위 점 s=1/2+ti가 |s|=13/2를 만족한다. 실수 t에 대해 t²은?",
    "options": [
      "42",
      "169/4",
      "41",
      "43"
    ],
    "correctAnswer": 1,
    "explanation": "임계선은 실수부가 1/2인 직선이다. |s|²=1/4+t²=169/4이므로 t²=42다. 임계선 위의 모든 점이 영점인 것은 아니다.",
    "npcTaunt": "제타 함수까지 왔는데 마지막 함정은 피타고라스였어요.",
    "sourceUrl": "https://dlmf.nist.gov/25.10"
  }
];

// 각 분야에서 하나씩. 보기 순서를 바꿀 때 정답 번호도 함께 갱신합니다.
export function drawMathematicsQuiz(): MathematicsQuestion[] {
  return rounds.map(round => {
    const pool = mathematicsQuestions.filter(item => item.round === round);
    const item = pool[Math.floor(Math.random() * pool.length)];
    if (!item) throw new Error("수학 퀴즈 분야 누락 " + round);
    const q = structuredClone(item);
    const choices = q.options.map((label, i) => ({label, correct: i+1 === q.correctAnswer}));
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j]!, choices[i]!];
    }
    q.options = choices.map(c => c.label) as MathematicsQuestion["options"];
    q.correctAnswer = (choices.findIndex(c => c.correct) + 1) as MathematicsQuestion["correctAnswer"];
    return q;
  });
}



