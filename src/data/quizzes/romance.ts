// src/data/quizzes/romance.ts
// Q05 미연시 역린. 정답과 오답 대사가 포함된 서버 전용 데이터입니다.
// perspective는 상황 속 화자의 시점입니다. 플레이어 성별을 입력받지 않습니다.
import type { QuizQuestion } from "@/types/quiz";

export type RomanceQuestion = QuizQuestion & {
  perspective: "female" | "male";
  isBoss: boolean;
  npcTaunt: string;
};

export const romanceQuestions: RomanceQuestion[] = [
  {
    "id": "RO001",
    "category": "romance",
    "difficulty": "easy",
    "isBoss": false,
    "perspective": "female",
    "question": "남친이 “오늘 진짜 롤 막판이야”라고 했다. 이 말로 확정된 사실은?",
    "options": [
      "5분 안에 끝난다",
      "이기면 무조건 끈다",
      "본인이 마지막 판이라고 말했다",
      "이미 로그아웃했다"
    ],
    "correctAnswer": 3,
    "explanation": "종료 시각이나 다음 행동은 아직 정해지지 않았다.",
    "npcTaunt": "막판이라는 말에 시간 보증은 안 붙어요."
  },
  {
    "id": "RO002",
    "category": "romance",
    "difficulty": "easy",
    "isBoss": false,
    "perspective": "female",
    "question": "남친이 FPS에서 “오늘 에임이 왜 이래”라고 한다. 뭐가 안 된다는 뜻일까?",
    "options": [
      "조준",
      "음성 채팅",
      "캐릭터 꾸미기",
      "매칭 대기"
    ],
    "correctAnswer": 1,
    "explanation": "에임은 게임에서 목표를 겨누는 조준을 가리킨다.",
    "npcTaunt": "마이크 바꿔 줘도 안 맞아요."
  },
  {
    "id": "RO003",
    "category": "romance",
    "difficulty": "normal",
    "isBoss": false,
    "perspective": "female",
    "question": "다음 대한민국 육군 계급 중 계급이 가장 높은 사람은?",
    "options": [
      "이병",
      "병장",
      "원사",
      "소령"
    ],
    "correctAnswer": 4,
    "explanation": "군대는 짬순이랍니다.",
    "npcTaunt": "행보관한테 엎드려뻗쳐 시키는 쏘가리가 있다니까요? 풉ㅋㅋㅋㅋㅋ"
  },
  {
    "id": "RO004",
    "category": "romance",
    "difficulty": "normal",
    "isBoss": false,
    "perspective": "female",
    "question": "남친이 축구 보다가 “또 옵사야?”라고 했다. 무슨 판정을 말할까?",
    "options": [
      "오버헤드킥",
      "오프사이드",
      "오프닝 세리머니",
      "옵션 계약"
    ],
    "correctAnswer": 2,
    "explanation": "축구 팬들이 오프사이드를 줄여서 부르는 말이다.",
    "npcTaunt": "옵션 계약은 이적시장 열리면 얘기해요."
  },
  {
    "id": "RO005",
    "category": "romance",
    "difficulty": "normal",
    "isBoss": false,
    "perspective": "female",
    "question": "남친이 게임 총기 분류표에서 DMR을 골랐다. 어떤 분류일까?",
    "options": [
      "기관단총",
      "지정사수소총",
      "경기관총",
      "산탄총"
    ],
    "correctAnswer": 2,
    "explanation": "DMR은 Designated Marksman Rifle의 약자다.",
    "npcTaunt": "세 글자라고 다 같은 총은 아니죠."
  },
  {
    "id": "RO006",
    "category": "romance",
    "difficulty": "normal",
    "isBoss": false,
    "perspective": "female",
    "question": "남친이 “첫 휴가 때보다 말년이 더 길었어”라고 한다. 여기서 말년은?",
    "options": [
      "입대 직전",
      "첫 훈련이 끝난 날",
      "복무가 끝나 갈 무렵",
      "전역 다음 해"
    ],
    "correctAnswer": 3,
    "explanation": "군대 이야기에서 말년은 보통 전역이 가까워진 복무 막바지를 가리킨다.",
    "npcTaunt": "전역하고도 복무시킬 생각이세요?"
  },
  {
    "id": "RO007",
    "category": "romance",
    "difficulty": "hard",
    "isBoss": false,
    "perspective": "female",
    "question": "남친이 북런던 더비를 같이 보자고 한다. 어느 두 팀이 붙을까?",
    "options": [
      "아스널과 토트넘",
      "첼시와 리버풀",
      "맨유와 맨시티",
      "아스널과 뉴캐슬"
    ],
    "correctAnswer": 1,
    "explanation": "아스널과 토트넘 홋스퍼가 맞붙는 경기를 북런던 더비라고 한다.",
    "npcTaunt": "맨체스터까지 가면 오늘 경기 못 봐요.",
    "sourceUrl": "https://www.premierleague.com/en/news/4777985/report"
  },
  {
    "id": "RO008",
    "category": "romance",
    "difficulty": "hard",
    "isBoss": false,
    "perspective": "female",
    "question": "남친이 “쟤 옵사 위치잖아!”라고 했다. 동료가 패스할 때 그 위치에 있었다는 사실만으로 반칙일까?",
    "options": [
      "항상 반칙이다",
      "공격수가 아니면 무조건 아니다",
      "공을 직접 만져야만 반칙이다",
      "위치만으로 부족하고 플레이 관여 등을 봐야 한다"
    ],
    "correctAnswer": 4,
    "explanation": "상대 선수를 방해하는 등 공을 직접 만지지 않고도 반칙이 될 수 있다. 위치만으로는 반칙이 아니다.",
    "npcTaunt": "정지 화면 하나로 주심까지 하시네.",
    "sourceUrl": "https://www.theifab.com/laws/latest/offside/"
  },
  {
    "id": "RO009",
    "category": "romance",
    "difficulty": "easy",
    "isBoss": false,
    "perspective": "male",
    "question": "여친이 “오늘 네일은 프렌치로 했어”라고 한다. 기본 프렌치 네일의 포인트는?",
    "options": [
      "손톱 끝에 띠처럼 색을 넣는다",
      "손톱 전체에 자석 무늬를 낸다",
      "손톱을 무조건 길게 연장한다",
      "손톱 뿌리에만 보석을 붙인다"
    ],
    "correctAnswer": 1,
    "explanation": "기본 프렌치 네일은 손톱 끝을 따라 다른 색을 넣는 디자인이다.",
    "npcTaunt": "프랑스 국기 찾고 계셨죠?"
  },
  {
    "id": "RO010",
    "category": "romance",
    "difficulty": "easy",
    "isBoss": false,
    "perspective": "male",
    "question": "여친이 “오늘 립은 매트 말고 글로시하게”라고 한다. 어떤 마무리를 원할까?",
    "options": [
      "보송한 무광",
      "입술 색을 완전히 가리기",
      "각질만 제거하기",
      "빛이 반사되는 촉촉한 광택"
    ],
    "correctAnswer": 4,
    "explanation": "글로시는 광택감이 있는 마무리를 뜻한다.",
    "npcTaunt": "색상 말고 광택 얘기였어요."
  },
  {
    "id": "RO011",
    "category": "romance",
    "difficulty": "normal",
    "isBoss": false,
    "perspective": "male",
    "question": "여친이 “오빠, 나 앞머리만 시스루로 할까?”라고 한다. 어떤 느낌일까?",
    "options": [
      "이마를 빈틈없이 덮는다",
      "이마가 비치도록 숱을 가볍게 낸다",
      "앞머리만 탈색한다",
      "앞머리를 전부 뒤로 넘긴다"
    ],
    "correctAnswer": 2,
    "explanation": "시스루 뱅은 이마가 살짝 보이는 가벼운 앞머리다.",
    "npcTaunt": "탈색약은 내려놓으세요."
  },
  {
    "id": "RO012",
    "category": "romance",
    "difficulty": "normal",
    "isBoss": false,
    "perspective": "male",
    "question": "여친이 “둘 다 21호인데 얼굴에 올리면 왜 다르지?”라고 한다. 가장 정확한 설명은?",
    "options": [
      "21호는 전 세계 공통 색상이다",
      "비싼 제품일수록 더 밝다",
      "브랜드·라인별로 밝기나 색조가 다를 수 있다",
      "호수는 제품 용량이다"
    ],
    "correctAnswer": 3,
    "explanation": "같은 호수여도 브랜드와 제품별 색상 기준이 다를 수 있다.",
    "npcTaunt": "21호가 국제표준인 줄 아셨죠?"
  },
  {
    "id": "RO013",
    "category": "romance",
    "difficulty": "normal",
    "isBoss": false,
    "perspective": "male",
    "question": "여고에서 ‘회전초밥’이란?",
    "options": [
      "급식 메뉴 순위 매기기",
      "매점 줄 번갈아 서기",
      "반별로 급식 시간 바꾸기",
      "밥 먹고 친구들과 수다 떨며 운동장을 천천히 걷는 것"
    ],
    "correctAnswer": 4,
    "explanation": "식사 후 친구들과 수다를 떨며 운동장을 천천히 산책하는 모습을 가리키는 별명이다. 학교마다 쓰는 표현은 다를 수 있다.",
    "npcTaunt": "간장 챙겨 온 사람 님밖에 없어요."
  },
  {
    "id": "RO014",
    "category": "romance",
    "difficulty": "normal",
    "isBoss": false,
    "perspective": "male",
    "question": "여친이 쌍꺼풀 수술 후기를 보며 “매몰이랑 절개는 뭐가 달라?”라고 한다. 두 이름이 구분하는 기준은?",
    "options": [
      "수술 방식",
      "완성된 눈의 크기",
      "쌍꺼풀 선의 높이",
      "눈썹과 눈 사이 거리"
    ],
    "correctAnswer": 1,
    "explanation": "매몰법과 절개법은 수술 방식에 관한 용어다. 인라인·아웃라인 같은 선 모양의 분류와 구별한다.",
    "npcTaunt": "인라인은 여기서 스케이트가 아니에요."
  },
  {
    "id": "RO015",
    "category": "romance",
    "difficulty": "hard",
    "isBoss": false,
    "perspective": "male",
    "question": "여친이 “내가 여름 쿨이라니까 왜 자꾸 7월 얘기를 해?”라고 한다. 여기서 여름은?",
    "options": [
      "화장품 출시 계절",
      "태어난 계절",
      "퍼스널컬러에서 색감의 특성을 나눈 유형",
      "피부가 가장 밝아지는 계절"
    ],
    "correctAnswer": 3,
    "explanation": "여름 쿨은 퍼스널컬러 분류에서 쓰는 색감 유형이다. 생일과는 관계없다.",
    "npcTaunt": "그 논리면 12월생은 전부 겨울 쿨이겠네요."
  },
  {
    "id": "RO016",
    "category": "romance",
    "difficulty": "hard",
    "isBoss": false,
    "perspective": "male",
    "question": "여친이 “뿌리는 매직, 끝은 C컬로 해 달라고 했어”라고 한다. 요청한 모양은?",
    "options": [
      "뿌리 볼륨을 살리고 끝은 곧게",
      "뿌리 쪽은 펴고 끝은 한 방향으로 둥글게",
      "뿌리부터 끝까지 나선형",
      "전체를 일자로 펴기"
    ],
    "correctAnswer": 2,
    "explanation": "매직은 곱슬 등을 펴는 시술이고 C컬은 끝이 C자처럼 휘는 디자인이다.",
    "npcTaunt": "알파벳 문제까지 나올 줄은 몰랐죠?"
  },
  {
    "id": "RO017",
    "category": "romance",
    "difficulty": "hard",
    "isBoss": true,
    "perspective": "male",
    "question": "여친이 “오빠 나 화났어. 집에 갈래”라고 한다. 감정을 인정하고 귀가 의사를 존중하는 답은?",
    "options": [
      "“화 풀릴 때까진 못 가.”",
      "“많이 속상했구나. 알겠어. 혼자 갈래, 같이 갈까?”",
      "“데려다줄 테니까 차에서 결론 내자.”",
      "“일단 친구들한테 누가 잘못했는지 물어보자.”"
    ],
    "correctAnswer": 2,
    "explanation": "속상함을 인정하고 귀가를 막지 않으면서 동행 여부도 상대가 선택할 수 있게 한다.",
    "npcTaunt": "여기엔 숨겨진 붙잡기 버튼 없어요."
  },
  {
    "id": "RO018",
    "category": "romance",
    "difficulty": "hard",
    "isBoss": true,
    "perspective": "male",
    "question": "여친이 “해결책 말고 5분만 내 얘기 들어줘”라고 했다. 요청에 가장 잘 맞는 첫마디는?",
    "options": [
      "“그 팀장 번호 좀 줘.”",
      "“나도 더 심한 적 있어.”",
      "“퇴사하면 해결되잖아.”",
      "“응, 듣고 있어. 오늘 무슨 일 있었어?”"
    ],
    "correctAnswer": 4,
    "explanation": "지금 요청한 건 경청이다. 조언은 나중에 원할 때 건네도 된다.",
    "npcTaunt": "공략집 잠깐 덮고 대사를 읽어 주세요."
  },
  {
    "id": "RO019",
    "category": "romance",
    "difficulty": "hard",
    "isBoss": true,
    "perspective": "female",
    "question": "남친과 8시 약속인데 7시 55분에 “랭크 한 판만 더”라는 연락이 왔다. 8시 반에는 꼭 떠나야 한다. 가장 분명한 답은?",
    "options": [
      "“난 8시 반에 가야 해. 8시까지 올 수 있어? 어렵다면 날짜 다시 잡자.”",
      "“그래, 알아서 해.”",
      "“몇 판을 하든 난 상관없어.”",
      "“나도 한 판 할게.”"
    ],
    "correctAnswer": 1,
    "explanation": "제약과 필요한 답을 말하고 불가능할 때의 대안도 제시했다.",
    "npcTaunt": "약속 시간은 매칭 대기 시간이 아니죠."
  },
  {
    "id": "RO020",
    "category": "romance",
    "difficulty": "hard",
    "isBoss": true,
    "perspective": "female",
    "question": "남친이 “결승 녹화해 뒀어. 결과는 말하지 마”라고 했다. 승패를 전혀 암시하지 않는 답은?",
    "options": [
      "“끝까지 보면 기분 풀릴걸?”",
      "“승부차기만 꼭 봐.”",
      "“알겠어. 다 보고 나면 얘기하자.”",
      "“오늘은 위로가 필요하겠네.”"
    ],
    "correctAnswer": 3,
    "explanation": "경기 흐름이나 감정도 결과를 짐작하게 할 수 있다. 다 본 뒤 이야기하자는 답은 단서를 주지 않는다.",
    "npcTaunt": "스포 금지에 예고편 허용은 없어요."
  }
];

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

function pick(pool: RomanceQuestion[]): RomanceQuestion {
  const item = pool[Math.floor(Math.random() * pool.length)];
  if (!item) throw new Error("연애 퀴즈 후보 부족");
  const q = structuredClone(item);
  const indices = shuffle([0, 1, 2, 3]);
  q.options = indices.map(i => item.options[i]!) as QuizQuestion["options"];
  q.correctAnswer = (indices.indexOf(item.correctAnswer - 1) + 1) as QuizQuestion["correctAnswer"];
  return q;
}

// 양쪽 시점에서 각각 두 문제를 뽑고 마지막은 상황 판단 한 문제로 구성합니다.
export function drawRomanceQuiz(): RomanceQuestion[] {
  const regular = romanceQuestions.filter(q => !q.isBoss);
  const pairs = (["female", "male"] as const).flatMap(p => {
    const pool = regular.filter(q => q.perspective === p);
    return [
      pick(pool.filter(q => q.difficulty !== "hard")),
      pick(pool.filter(q => q.difficulty === "hard")),
    ];
  });
  return [...shuffle(pairs), pick(romanceQuestions.filter(q => q.isBoss))];
}

