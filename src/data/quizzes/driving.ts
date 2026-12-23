// src/data/quizzes/driving.ts
// Q03 창작 상황 퀴즈. 공식 기출문제가 아닙니다. 정답 포함, 서버에서만 사용하세요.
// 자료 확인일 2026-12-23. 배포 전 법령과 현지 운전 요건의 변경 여부를 확인하세요.
import type { QuizQuestion } from "@/types/quiz";

const rounds = ["manners", "korea", "abroad", "license", "machinery"] as const;

export type DrivingQuestion = QuizQuestion & {
  round: (typeof rounds)[number];
  isBoss: boolean;
};

export const drivingQuestions: DrivingQuestion[] = [
  {
    "id": "DR001",
    "category": "driving",
    "difficulty": "easy",
    "isBoss": false,
    "round": "manners",
    "question": "주차 후 내리려는데 뒤에서 자전거가 다가온다. 가장 안전한 행동은?",
    "options": [
      "문을 조금 열어 내릴 뜻을 알린다",
      "문을 닫고 있다가 자전거가 지난 뒤 사각지대까지 확인한다",
      "비상등을 켜고 바로 내린다",
      "옆 사람이 문을 열면 따라 내린다"
    ],
    "correctAnswer": 2,
    "explanation": "문을 열기 전 거울과 어깨 너머로 자전거와 보행자를 확인하자. 문에서 먼 손으로 손잡이를 잡으면 뒤를 돌아보기 쉽다.",
    "sourceUrl": "https://www.gov.uk/guidance/the-highway-code/waiting-and-parking-238-to-252"
  },
  {
    "id": "DR002",
    "category": "driving",
    "difficulty": "easy",
    "isBoss": false,
    "round": "manners",
    "question": "앞차가 주차를 한 번에 못 끝냈다. 당장 충돌 위험은 없다. 가장 적절한 대응은?",
    "options": [
      "짧게 경적을 반복한다",
      "후진할 공간을 바짝 좁힌다",
      "상향등으로 재촉한다",
      "차가 움직일 여유를 두고 기다린다"
    ],
    "correctAnswer": 4,
    "explanation": "주차 공간은 타임어택 코스가 아니다. 경적은 위험을 알릴 때 쓰고 상대를 재촉하는 데 쓰지 않는다.",
    "sourceUrl": "https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158"
  },
  {
    "id": "DR003",
    "category": "driving",
    "difficulty": "easy",
    "isBoss": false,
    "round": "manners",
    "question": "골목에서 나오는데 다른 차가 전조등을 깜빡였다. 무엇을 확신할 수 있을까?",
    "options": [
      "신호만으로 양보 여부를 단정할 수 없다",
      "상대가 반드시 정지한다",
      "반대편 차로도 비어 있다",
      "보행자가 없다는 뜻이다"
    ],
    "correctAnswer": 1,
    "explanation": "상대의 의도와 주변 안전은 별개다. 차량과 보행자의 움직임을 직접 확인한 뒤 판단한다.",
    "sourceUrl": "https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158"
  },
  {
    "id": "DR004",
    "category": "driving",
    "difficulty": "easy",
    "isBoss": false,
    "round": "manners",
    "question": "주차장에서 옆 차가 주차선에 바짝 붙어 있다. 내 차는 선 안에 들어가지만 옆 차 문이 안 열린다면?",
    "options": [
      "내 차만 선 안이면 끝",
      "거울만 접고 떠난다",
      "다시 맞추거나 여유 있는 칸을 찾는다",
      "비상등을 켜 두고 떠난다"
    ],
    "correctAnswer": 3,
    "explanation": "다른 이용자가 안전하게 타고 내릴 공간까지 고려하는 주차 매너 문제다.",
    "sourceUrl": "https://www.gov.uk/guidance/the-highway-code/waiting-and-parking-238-to-252"
  },
  {
    "id": "DR005",
    "category": "driving",
    "difficulty": "normal",
    "isBoss": false,
    "round": "korea",
    "question": "한국에서 신호등 없는 횡단보도에 보행자가 건너려고 한다. 정지선이 있다면?",
    "options": [
      "정지선에서 일시정지",
      "횡단보도 중간에서 정지",
      "보행자가 발을 내딛기 전 통과",
      "경적을 울리며 서행"
    ],
    "correctAnswer": 1,
    "explanation": "건너는 중이거나 건너려는 보행자가 있으면 횡단보도 앞에서 일시정지한다. 정지선이 있으면 그 선에서 멈춘다.",
    "sourceUrl": "https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1027503563"
  },
  {
    "id": "DR006",
    "category": "driving",
    "difficulty": "normal",
    "isBoss": false,
    "round": "korea",
    "question": "한국 회전교차로에 진입하는 차와 이미 돌고 있는 차가 만났다. 올바른 행동은?",
    "options": [
      "진입 차량이 먼저 진입한다",
      "회전 중인 차가 무조건 정지한다",
      "진입 차량이 서행하거나 일시정지하고 회전 차량에 양보한다",
      "차체가 긴 차가 우선이다"
    ],
    "correctAnswer": 3,
    "explanation": "한국 회전교차로는 반시계방향으로 돌며 진입하는 차가 회전 중인 차에 양보한다.",
    "sourceUrl": "https://www.law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1016969521"
  },
  {
    "id": "DR007",
    "category": "driving",
    "difficulty": "normal",
    "isBoss": false,
    "round": "korea",
    "question": "한국에서 교차로 부근에 긴급 출동 중인 구급차가 접근한다. 원칙은?",
    "options": [
      "교차로 한복판에 즉시 멈춘다",
      "교차로를 피하여 일시정지한다",
      "구급차 뒤에 붙어 따라간다",
      "교차로에 먼저 진입해 길을 막는다"
    ],
    "correctAnswer": 2,
    "explanation": "교차로나 그 부근에서는 교차로를 피해서 일시정지한다. 통행 경로를 막지 않는 것이 중요하다.",
    "sourceUrl": "https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1030974815"
  },
  {
    "id": "DR008",
    "category": "driving",
    "difficulty": "normal",
    "isBoss": false,
    "round": "korea",
    "question": "한국에서 주차 중 옆 차를 긁었다. 다친 사람은 없고 상대 차주가 현장에 있다. 해야 할 조치는?",
    "options": [
      "상대가 먼저 물어볼 때까지 떠난다",
      "차 번호만 보여 주고 간다",
      "내 차 사진만 찍고 떠난다",
      "즉시 정차하고 피해자에게 인적 사항을 제공한다"
    ],
    "correctAnswer": 4,
    "explanation": "물건만 손상된 사고에도 정차와 피해자에 대한 인적 사항 제공 의무가 있다. 신고 필요 여부와는 구분한다.",
    "sourceUrl": "https://www.law.go.kr/lsLinkCommonInfo.do?ancYnChk=&chrClsCd=010202&lsJoLnkSeq=1025451685"
  },
  {
    "id": "DR009",
    "category": "driving",
    "difficulty": "normal",
    "isBoss": false,
    "round": "abroad",
    "question": "일본 홋카이도에서 렌터카로 주차장을 나왔다. 일반 양방향 도로에서 어느 쪽으로 달릴까?",
    "options": [
      "핸들이 있는 쪽",
      "도로 오른쪽",
      "도로 왼쪽",
      "앞차가 정한 쪽"
    ],
    "correctAnswer": 3,
    "explanation": "일본은 좌측통행이다. 특히 주차장을 나오거나 회전한 직후 진입 차로를 확인한다.",
    "sourceUrl": "https://www.police.pref.hokkaido.lg.jp/foreign/01_english/english-3-3.html"
  },
  {
    "id": "DR010",
    "category": "driving",
    "difficulty": "normal",
    "isBoss": false,
    "round": "abroad",
    "question": "잉글랜드의 일반 회전교차로 진입 직전이다. 별도 신호·표지·노면 지시가 없으면 어느 쪽에서 오는 차에 양보할까?",
    "options": [
      "오른쪽",
      "왼쪽",
      "맞은편 진입로",
      "내 뒤쪽"
    ],
    "correctAnswer": 1,
    "explanation": "영국 도로교통규칙 제185조는 별도 지시가 없으면 오른쪽에서 접근하는 차에 우선권을 주도록 한다.",
    "sourceUrl": "https://www.gov.uk/guidance/the-highway-code/using-the-road-159-to-203"
  },
  {
    "id": "DR011",
    "category": "driving",
    "difficulty": "normal",
    "isBoss": false,
    "round": "abroad",
    "question": "미국 캘리포니아에서 우회전 신호가 빨간 화살표다. 횡단보도도 도로도 비었다면?",
    "options": [
      "일시정지 후 우회전",
      "서행하며 우회전",
      "뒤차가 오면 우회전",
      "우회전을 허용하는 신호까지 대기"
    ],
    "correctAnswer": 4,
    "explanation": "빨간 우회전 화살표에서는 우회전할 수 없다. 조건에 따라 정지 후 우회전할 수 있는 원형 적색등과 구분한다.",
    "sourceUrl": "https://qr.dmv.ca.gov/portal/handbook/california-driver-handbook/laws-and-rules-of-the-road/"
  },
  {
    "id": "DR012",
    "category": "driving",
    "difficulty": "normal",
    "isBoss": false,
    "round": "abroad",
    "question": "한국 여행자가 일본에서 국제운전면허증으로 운전하려 한다. 일본이 인정하는 국제운전면허증의 협약 기준은?",
    "options": [
      "1968년 빈 협약만",
      "1949년 제네바 협약",
      "영문으로 적혀 있으면 협약 무관",
      "렌터카 업체의 자체 번역본"
    ],
    "correctAnswer": 2,
    "explanation": "일본 경찰청이 명시한 국제운전면허증 기준은 1949년 제네바 협약이다. 발급국·서식·면허 종류·유효기간과 현지 운전 가능 기간도 확인해야 한다.",
    "sourceUrl": "https://www.npa.go.jp/english/bureau/traffic/r8_english.pdf.pdf#page=1"
  },
  {
    "id": "DR013",
    "category": "driving",
    "difficulty": "hard",
    "isBoss": false,
    "round": "license",
    "question": "한국 1종 보통으로 운전할 수 있는 일반 승합차의 승차정원 상한은?",
    "options": [
      "10명",
      "12명",
      "14명",
      "15명"
    ],
    "correctAnswer": 4,
    "explanation": "승차정원 15명 이하의 승합차가 해당한다. 당일 실제 탑승 인원으로 판단하지 않는다.",
    "sourceUrl": "https://www.law.go.kr/LSW/flDownload.do?flSeq=152755279#page=1"
  },
  {
    "id": "DR014",
    "category": "driving",
    "difficulty": "hard",
    "isBoss": false,
    "round": "license",
    "question": "한국 1종 보통으로 운전할 수 있는 일반 화물차의 적재중량 기준은?",
    "options": [
      "12톤 이하",
      "12톤 미만",
      "10톤 미만",
      "15톤 이하"
    ],
    "correctAnswer": 2,
    "explanation": "적재중량이 정확히 12톤이면 범위를 벗어난다. 실제 실은 화물의 무게와 구분한다.",
    "sourceUrl": "https://www.law.go.kr/LSW/flDownload.do?flSeq=152755279#page=1"
  },
  {
    "id": "DR015",
    "category": "driving",
    "difficulty": "hard",
    "isBoss": false,
    "round": "license",
    "question": "한국 1종 대형면허의 건설기계 운전 범위에 명시된 장비는?",
    "options": [
      "콘크리트믹서트럭",
      "일반 궤도식 굴착기",
      "타워크레인",
      "불도저"
    ],
    "correctAnswer": 1,
    "explanation": "도로교통법 시행규칙 별표 18은 콘크리트믹서트럭을 명시한다. 대형면허 하나로 모든 건설기계를 조종할 수는 없다.",
    "sourceUrl": "https://www.law.go.kr/LSW/flDownload.do?flSeq=152755279#page=1"
  },
  {
    "id": "DR016",
    "category": "driving",
    "difficulty": "hard",
    "isBoss": false,
    "round": "license",
    "question": "한국 1종 보통으로 견인차·구난차 등을 제외한 일반 특수자동차를 운전할 때 적용되는 무게 기준은?",
    "options": [
      "적재중량 10톤 미만",
      "총중량 10톤 이하",
      "총중량 10톤 미만",
      "적재중량 12톤 이하"
    ],
    "correctAnswer": 3,
    "explanation": "특수자동차는 총중량 10톤 미만이다. 대형견인차·소형견인차·구난차는 이 범위에서 제외한다.",
    "sourceUrl": "https://www.law.go.kr/LSW/flDownload.do?flSeq=152755279#page=1"
  },
  {
    "id": "DR017",
    "category": "driving",
    "difficulty": "hard",
    "isBoss": true,
    "round": "machinery",
    "question": "한국의 소형건설기계 교육 특례에서 지게차와 굴착기에 공통으로 적용하는 규격은?",
    "options": [
      "각각 3톤 미만",
      "각각 3톤 이하",
      "각각 5톤 미만",
      "각각 5톤 이하"
    ],
    "correctAnswer": 1,
    "explanation": "두 장비 모두 3톤 미만이다. 정확히 3톤인 장비는 이 특례에 포함되지 않는다. 두 장비의 조종 자격은 별개다.",
    "sourceUrl": "https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1030829703"
  },
  {
    "id": "DR018",
    "category": "driving",
    "difficulty": "hard",
    "isBoss": true,
    "round": "machinery",
    "question": "한국의 소형건설기계 교육 특례에서 규격이 ‘5톤 미만’인 장비끼리 짝지은 것은?",
    "options": [
      "지게차와 굴착기",
      "타워크레인과 지게차",
      "불도저와 로더",
      "굴착기와 로더"
    ],
    "correctAnswer": 3,
    "explanation": "불도저와 로더는 각각 5톤 미만이다. 굴착기·지게차·타워크레인의 해당 기준은 각각 3톤 미만이다.",
    "sourceUrl": "https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1030829703"
  },
  {
    "id": "DR019",
    "category": "driving",
    "difficulty": "hard",
    "isBoss": true,
    "round": "machinery",
    "question": "한국에서 건설기계로 분류되는 2.5톤 지게차를 조종하려 한다. 지정 교육 이수의 법적 효과는?",
    "options": [
      "자동차운전면허까지 자동 발급",
      "건설기계조종사면허 발급 절차 면제",
      "모든 규격의 지게차 조종 허용",
      "해당 면허의 국가기술자격 취득 요건을 대체"
    ],
    "correctAnswer": 4,
    "explanation": "지정 교육 이수는 해당 국가기술자격 취득을 대신한다. 지자체 조종사면허 발급이 필요하며 3톤 미만 지게차에는 적합한 자동차운전면허도 요구된다.",
    "sourceUrl": "https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1030975285"
  },
  {
    "id": "DR020",
    "category": "driving",
    "difficulty": "hard",
    "isBoss": true,
    "round": "machinery",
    "question": "한국 1종 보통의 도로 운전 범위에 명시된 건설기계는? 조종사면허 요건은 별도로 본다.",
    "options": [
      "도로를 운행하는 정확히 3톤인 지게차",
      "도로를 운행하는 3톤 미만 지게차",
      "도로를 운행하는 3톤 미만 굴착기",
      "도로를 운행하는 5톤 미만 로더"
    ],
    "correctAnswer": 2,
    "explanation": "별표 18은 도로를 운행하는 3톤 미만 지게차로 한정한다. 1종 보통만으로 현장 작업 자격까지 갖춘다는 뜻은 아니다.",
    "sourceUrl": "https://www.law.go.kr/LSW/flDownload.do?flSeq=152755279#page=1"
  }
];

// 각 분야에서 하나씩. 보기 순서를 바꿀 때 정답 번호도 함께 갱신합니다.
export function drawDrivingQuiz(): DrivingQuestion[] {
  return rounds.map(round => {
    const pool = drivingQuestions.filter(item => item.round === round);
    const item = pool[Math.floor(Math.random() * pool.length)];
    if (!item) throw new Error("운전 퀴즈 분야 누락 " + round);
    const q = structuredClone(item);
    const choices = q.options.map((label, i) => ({label, correct: i+1 === q.correctAnswer}));
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j]!, choices[i]!];
    }
    q.options = choices.map(c => c.label) as DrivingQuestion["options"];
    q.correctAnswer = (choices.findIndex(c => c.correct) + 1) as DrivingQuestion["correctAnswer"];
    return q;
  });
}

