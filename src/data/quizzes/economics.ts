// src/data/quizzes/economics.ts
// Q04 가상 섬의 경제 퀴즈. 실제 게임의 시세 공식이나 투자 조언이 아닙니다.
// 서버 전용 데이터. 제출 전에는 id, category, difficulty, question, options만 전달하세요.
// npcTaunt는 오답 시 선택적으로 사용할 NPC 반응입니다.
import type { QuizQuestion } from "@/types/quiz";

const rounds = ["fire", "turnip", "market", "risk", "boss"] as const;

export type EconomicsQuestion = QuizQuestion & {
  round: (typeof rounds)[number];
  isBoss: boolean;
  npcTaunt: string;
};

export const economicsQuestions: EconomicsQuestion[] = [
  {
    "id": "EC001",
    "category": "economics",
    "difficulty": "easy",
    "isBoss": false,
    "round": "fire",
    "question": "“나 파이어족이라 레버리지도 거침없이 들어가는데?” 이 말만 듣고 알 수 있는 건?",
    "options": [
      "손실을 감수할 의향",
      "손실을 감당할 재정 여력",
      "생활비로 버틸 수 있는 기간",
      "대출이자 상환 능력"
    ],
    "correctAnswer": 1,
    "explanation": "의향은 말로 확인할 수 있지만 감당할 여력은 생활비·부채·보유 자산을 따져야 한다.",
    "npcTaunt": "배짱은 확인 완료. 잔고는요?",
    "sourceUrl": "https://syndication.finra.org/content/know-your-risk-tolerance"
  },
  {
    "id": "EC002",
    "category": "economics",
    "difficulty": "easy",
    "isBoss": false,
    "round": "fire",
    "question": "“나 파이어족이라 레버리지도 거침없이 들어가는데?” 은퇴 직후 급락을 버틸 여력을 보려면 뭘 먼저 물을까?",
    "options": [
      "단톡방 회원 수",
      "어제 수익률",
      "투자 앱 사용 기간",
      "투자금을 안 팔고 생활비를 댈 수 있는 기간"
    ],
    "correctAnswer": 4,
    "explanation": "조기 은퇴 후 필요한 현금과 다른 소득원이 손실을 버틸 여력에 영향을 준다.",
    "npcTaunt": "월세도 확신으로 내실 건가요?",
    "sourceUrl": "https://syndication.finra.org/content/know-your-risk-tolerance"
  },
  {
    "id": "EC003",
    "category": "economics",
    "difficulty": "easy",
    "isBoss": false,
    "round": "fire",
    "question": "“나 파이어족이라 레버리지도 거침없이 들어가는데?” 이때 레버리지란?",
    "options": [
      "수익을 전부 재투자하기",
      "차입 등으로 자기자본보다 큰 금액에 노출되기",
      "여러 업종에 나눠 투자하기",
      "정기적으로 같은 금액 사기"
    ],
    "correctAnswer": 2,
    "explanation": "레버리지는 같은 자기자본으로 더 큰 가격 변동에 노출되는 구조다. 손실도 확대된다.",
    "npcTaunt": "하락장에도 배율은 출근합니다.",
    "sourceUrl": "https://www.finra.org/sites/default/files/InvestorDocument/p005895.pdf#page=1"
  },
  {
    "id": "EC004",
    "category": "economics",
    "difficulty": "easy",
    "isBoss": false,
    "round": "fire",
    "question": "“나 파이어족이라 레버리지도 거침없이 들어가는데?” 다음 달 생활비까지 투자했다. 급락하면 가장 먼저 생길 문제는?",
    "options": [
      "대출금리가 자동으로 오른다",
      "투자 기간이 자동 연장된다",
      "생활비 때문에 손실 중에 팔 수도 있다",
      "다음 달 생활비도 배수로 늘어난다"
    ],
    "correctAnswer": 3,
    "explanation": "필요한 현금을 따로 확보하지 않으면 가격이 회복되기 전에 팔아야 할 수 있다.",
    "npcTaunt": "버티면 된다면서요. 월세가 기다려 준대요?",
    "sourceUrl": "https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/"
  },
  {
    "id": "EC005",
    "category": "economics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "turnip",
    "question": "무를 100벨에 사려는 수량은 900개, 팔려는 수량은 600개다. 지금 시장은?",
    "options": [
      "300개 초과공급",
      "600개 초과수요",
      "300개 초과수요",
      "균형 상태"
    ],
    "correctAnswer": 3,
    "explanation": "현재 가격에서 수요량이 공급량보다 300개 많다.",
    "npcTaunt": "줄 선 사람 수부터 세고 오세요.",
    "sourceUrl": "https://www.stlouisfed.org/publications/page-one-economics/2013/04/01/prices-the-marketplaces-communication-system"
  },
  {
    "id": "EC006",
    "category": "economics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "turnip",
    "question": "한 시간 동안 낚시로 800벨 또는 채집으로 600벨을 벌 수 있다. 그 시간에 무 시세만 봤다면 기회비용은?",
    "options": [
      "0벨",
      "600벨",
      "1400벨",
      "800벨"
    ],
    "correctAnswer": 4,
    "explanation": "동시에 할 수 없으므로 포기한 대안 중 가장 가치가 큰 낚시 수입 800벨이 기회비용이다.",
    "npcTaunt": "새로고침 한 시간에 800벨입니다.",
    "sourceUrl": "https://www.stlouisfed.org/~/media/Education/Curriculum/pdf/Making-Personal-Finance-Decisions-Lesson-1B.pdf#page=10"
  },
  {
    "id": "EC007",
    "category": "economics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "turnip",
    "question": "무 판매자가 갑자기 늘어 모든 가격에서 공급량이 증가했다. 수요는 그대로인 표준 시장 모형에서 균형가격은?",
    "options": [
      "내려간다",
      "올라간다",
      "항상 같다",
      "반드시 0벨이 된다"
    ],
    "correctAnswer": 1,
    "explanation": "통상적인 우하향 수요곡선에서 공급곡선이 오른쪽으로 이동하면 균형가격은 내려간다. 게임 속 실제 시세 공식과는 별개다.",
    "npcTaunt": "다 같이 무를 들고 오셨네요.",
    "sourceUrl": "https://www.stlouisfed.org/publications/page-one-economics/2013/04/01/prices-the-marketplaces-communication-system"
  },
  {
    "id": "EC008",
    "category": "economics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "turnip",
    "question": "통장 잔액은 2배, 무 한 개 가격도 2배가 됐다. 살 수 있는 무의 개수는?",
    "options": [
      "절반",
      "그대로",
      "2배",
      "4배"
    ],
    "correctAnswer": 2,
    "explanation": "구매력은 잔액을 가격으로 나눠 본다. 분자와 분모가 같은 배수로 늘어 비율은 같다.",
    "npcTaunt": "잔액은 떡상했는데 장바구니는 그대로죠?",
    "sourceUrl": "https://www.investor.gov/introduction-investing/investing-basics/glossary/real-return"
  },
  {
    "id": "EC009",
    "category": "economics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "market",
    "question": "“전 국민이 수익 인증 중! 나만 놓칠 순 없지.” 이 매수 충동을 가장 잘 설명하는 말은?",
    "options": [
      "기회비용",
      "복리",
      "FOMO",
      "분산투자"
    ],
    "correctAnswer": 3,
    "explanation": "FOMO는 기회를 놓칠까 두려운 심리다. 다른 사람의 수익 인증은 미래 수익의 증거가 아니다.",
    "npcTaunt": "단톡방 빨간 숫자가 사업보고서였어요?",
    "sourceUrl": "https://www.investor.gov/files/protect-your-money-how-avoid-investment-scams#page=1"
  },
  {
    "id": "EC010",
    "category": "economics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "market",
    "question": "“ETF 다섯 개니까 분산 끝!” 모두 같은 반도체 종목 위주다. 여전히 큰 위험은?",
    "options": [
      "산업 집중 위험",
      "ETF 개수가 홀수인 위험",
      "환율이 절대 안 변할 위험",
      "배당금이 무조건 사라질 위험"
    ],
    "correctAnswer": 1,
    "explanation": "상품이 여러 개라도 주요 편입 종목과 업종이 겹치면 같은 충격에 함께 하락할 수 있다.",
    "npcTaunt": "같은 무를 봉투 다섯 개에 담으셨네요.",
    "sourceUrl": "https://www.investor.gov/additional-resources/general-resources/publications-research/info-sheets/beginners-guide-asset"
  },
  {
    "id": "EC011",
    "category": "economics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "market",
    "question": "기존 고정금리 채권을 들고 있다. 만기와 신용위험이 비슷한 새 채권의 시장금리가 오르면 기존 채권 가격은 보통?",
    "options": [
      "액면가로 고정",
      "같이 상승",
      "쿠폰금리만 상승",
      "하락"
    ],
    "correctAnswer": 4,
    "explanation": "비교 가능한 새 채권의 수익률이 높아지면 기존 고정 현금흐름의 현재가치는 낮아진다.",
    "npcTaunt": "금리가 간다고 채권 가격도 따라가는 건 아니죠.",
    "sourceUrl": "https://www.stlouisfed.org/publications/regional-economist/april-2004/the-basics-of-bonds"
  },
  {
    "id": "EC012",
    "category": "economics",
    "difficulty": "normal",
    "isBoss": false,
    "round": "market",
    "question": "100벨을 연 10% 복리로 굴려 이자도 재투자했다. 세금 없이 2년 뒤 잔액은?",
    "options": [
      "120벨",
      "121벨",
      "122벨",
      "110벨"
    ],
    "correctAnswer": 2,
    "explanation": "첫해 말 110벨에 다시 10%가 붙어 121벨이 된다.",
    "npcTaunt": "이자도 출근시켜야 복리죠.",
    "sourceUrl": "https://www.investor.gov/introduction-investing/investing-basics/glossary/compound-interest"
  },
  {
    "id": "EC013",
    "category": "economics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "risk",
    "question": "“반토막 났으니 50%만 오르면 본전!” 100벨이 50벨이 됐다. 본전까지 필요한 상승률은?",
    "options": [
      "50%",
      "75%",
      "150%",
      "100%"
    ],
    "correctAnswer": 4,
    "explanation": "현재 50벨에서 50벨을 더 벌어야 한다. 50 ÷ 50은 100%다.",
    "npcTaunt": "반등은 반값 할인 안 됩니다.",
    "sourceUrl": "https://www.investor.gov/introduction-investing/investing-basics/glossary/compound-interest"
  },
  {
    "id": "EC014",
    "category": "economics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "risk",
    "question": "내 돈 100벨에 100벨을 빌려 무를 샀다. 무 가격이 30% 하락했다. 이자·비용 없이 빚을 갚고 남는 돈은?",
    "options": [
      "70벨",
      "40벨",
      "60벨",
      "140벨"
    ],
    "correctAnswer": 2,
    "explanation": "무의 가치는 200 × 0.7 = 140벨이다. 원금 100벨을 돌려주면 내 몫은 40벨이다.",
    "npcTaunt": "빚도 같이 30% 줄어들 줄 아셨어요?",
    "sourceUrl": "https://www.finra.org/sites/default/files/InvestorDocument/p005895.pdf#page=1"
  },
  {
    "id": "EC015",
    "category": "economics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "risk",
    "question": "한 해 투자 수익률은 10%, 물가 상승률도 10%다. 세금·비용을 뺄 필요가 없다면 실질 수익률은?",
    "options": [
      "0%",
      "1%",
      "10%",
      "−1%"
    ],
    "correctAnswer": 1,
    "explanation": "실질 수익률은 1.10 ÷ 1.10 − 1 = 0이다. 같은 물건을 살 수 있는 양은 그대로다.",
    "npcTaunt": "계좌는 빨간데 무는 한 개도 더 못 사네요.",
    "sourceUrl": "https://www.investor.gov/introduction-investing/investing-basics/glossary/real-return"
  },
  {
    "id": "EC016",
    "category": "economics",
    "difficulty": "hard",
    "isBoss": false,
    "round": "risk",
    "question": "“안 팔면 손실 아님.” 증권사에서 빌려 산 주식이 급락해 담보 기준에 못 미쳤다. 가능한 일은?",
    "options": [
      "빚이 주식으로 자동 전환",
      "본인 동의 전에는 어떤 매도도 불가",
      "약정에 따라 보유 자산이 강제 매도될 수 있음",
      "증권사가 손실을 전액 보전"
    ],
    "correctAnswer": 3,
    "explanation": "증거금 거래에서는 담보 부족으로 강제 매도가 발생할 수 있다. 구체적인 조건은 계좌 약정과 규정을 따른다.",
    "npcTaunt": "매도 버튼을 나만 누를 수 있는 게 아니에요.",
    "sourceUrl": "https://www.finra.org/sites/default/files/InvestorDocument/p005895.pdf#page=1"
  },
  {
    "id": "EC017",
    "category": "economics",
    "difficulty": "hard",
    "isBoss": true,
    "round": "boss",
    "question": "지수가 100 → 80 → 100으로 움직였다. 일일 수익률을 정확히 3배 추종하는 ETF에 100벨을 넣었다면? 비용은 0이다.",
    "options": [
      "100벨",
      "70벨",
      "80벨",
      "40벨"
    ],
    "correctAnswer": 2,
    "explanation": "지수는 −20% 후 +25%다. ETF는 −60% 후 +75%이므로 100 × 0.4 × 1.75 = 70벨이다.",
    "npcTaunt": "지수는 집에 왔는데 30벨은 길을 잃었네요.",
    "sourceUrl": "https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-alerts/sec"
  },
  {
    "id": "EC018",
    "category": "economics",
    "difficulty": "hard",
    "isBoss": true,
    "round": "boss",
    "question": "지수가 이틀 연속 10%씩 올랐다. 비용 없이 일일 수익률의 2배를 정확히 추종한 ETF의 누적 수익률은?",
    "options": [
      "40%",
      "42%",
      "44%",
      "21%"
    ],
    "correctAnswer": 3,
    "explanation": "매일 20%씩 오른다. 1.2 × 1.2 − 1 = 44%다. 지수 누적 수익률 21%를 단순히 두 배 하면 틀린다.",
    "npcTaunt": "이번엔 단순 두 배보다 더 올랐죠?",
    "sourceUrl": "https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-alerts/sec"
  },
  {
    "id": "EC019",
    "category": "economics",
    "difficulty": "hard",
    "isBoss": true,
    "round": "boss",
    "question": "은퇴 자금 100벨에서 매년 말 10벨씩 쓴다. 연 수익률이 A는 −20% 후 +25%, B는 +25% 후 −20%다. 2년 뒤 더 남는 쪽은?",
    "options": [
      "A가 4.5벨 더 많다",
      "둘 다 80벨이다",
      "둘 다 82벨이다",
      "B가 4.5벨 더 많다"
    ],
    "correctAnswer": 4,
    "explanation": "A는 (100 × 0.8 − 10) × 1.25 − 10 = 77.5벨, B는 (100 × 1.25 − 10) × 0.8 − 10 = 82벨이다. 인출 중에는 수익률 순서도 중요하다.",
    "npcTaunt": "은퇴 날짜는 똑같은데 통장 잔액은 왜 다르죠?",
    "sourceUrl": "https://www.schwab.com/learn/story/timing-matters-understanding-sequence-returns-risk"
  },
  {
    "id": "EC020",
    "category": "economics",
    "difficulty": "hard",
    "isBoss": true,
    "round": "boss",
    "question": "내 돈 100벨과 연 10%로 빌린 100벨을 1년간 투자했다. 다른 비용 없이 원리금을 갚고 내 돈 100벨을 지키려면 총자산 수익률이 최소 얼마여야 할까?",
    "options": [
      "5%",
      "10%",
      "15%",
      "20%"
    ],
    "correctAnswer": 1,
    "explanation": "이자 10벨을 총 투자금 200벨에서 벌면 된다. 10 ÷ 200 = 5%다. 수익을 내기 전에 이자부터 메워야 한다.",
    "npcTaunt": "너굴 말고 이자 받는 데서 빌리셨네요.",
    "sourceUrl": "https://www.finra.org/sites/default/files/InvestorDocument/p005895.pdf#page=1"
  }
];

// 각 분야에서 하나씩. 보기 순서를 바꿀 때 정답 번호도 함께 갱신합니다.
export function drawEconomicsQuiz(): EconomicsQuestion[] {
  return rounds.map(round => {
    const pool = economicsQuestions.filter(item => item.round === round);
    const item = pool[Math.floor(Math.random() * pool.length)];
    if (!item) throw new Error("경제 퀴즈 분야 누락 " + round);
    const q = structuredClone(item);
    const choices = q.options.map((label, i) => ({label, correct: i+1 === q.correctAnswer}));
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j]!, choices[i]!];
    }
    q.options = choices.map(c => c.label) as EconomicsQuestion["options"];
    q.correctAnswer = (choices.findIndex(c => c.correct) + 1) as EconomicsQuestion["correctAnswer"];
    return q;
  });
}


