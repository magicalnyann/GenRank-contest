// src/data/quizzes/psychology.ts
// Q07 심즈 역린. 서버에서만 사용하고 정답·해설·NPC 반응은 제출 후 공개합니다.
// 역사적 이론과 가상의 상황을 다루는 게임용 문항입니다.
import type { QuizQuestion } from "@/types/quiz";

const rounds = ["social", "theory", "philosophy", "concepts", "study"] as const;
export type PsychologyQuestion = QuizQuestion & {
  round: (typeof rounds)[number];
  isBoss: boolean;
  npcTaunt: string;
};

export const psychologyQuestions: PsychologyQuestion[] = [
  {
    "id": "PS001",
    "category": "psychology",
    "difficulty": "easy",
    "isBoss": false,
    "round": "social",
    "question": "레이드에서 이기면 “내가 캐리”, 지면 “팀 탓”. 자기 성과의 원인을 이렇게 나누는 편향은?",
    "options": [
      "자기고양적 귀인 편향",
      "확증 편향",
      "후광 효과",
      "최신 효과"
    ],
    "correctAnswer": 1,
    "explanation": "성공은 자신의 능력에, 실패는 외부 상황에 돌리는 자기편향적 귀인의 예다.",
    "npcTaunt": "승리 화면엔 혼자 계시고 패배 화면엔 다섯 명이네요.",
    "sourceUrl": "https://pressbooks.bccampus.ca/socialpsych/chapter/biases-in-attribution/"
  },
  {
    "id": "PS002",
    "category": "psychology",
    "difficulty": "easy",
    "isBoss": false,
    "round": "social",
    "question": "길드 채팅에 “누가 신고 좀!”이 올라왔다. 다들 다른 사람이 할 거라 생각해 아무도 신고하지 않았다. 어떤 과정일까?",
    "options": [
      "동조",
      "책임 분산",
      "사회적 촉진",
      "집단 극화"
    ],
    "correctAnswer": 2,
    "explanation": "주변 사람이 많아 각자 느끼는 개인적 책임이 줄어든 상황이다.",
    "npcTaunt": "‘누가’라는 닉네임은 접속 중이 아니네요.",
    "sourceUrl": "https://opentextbc.ca/socialpsychology/chapter/how-the-social-context-influences-helping/"
  },
  {
    "id": "PS003",
    "category": "psychology",
    "difficulty": "easy",
    "isBoss": false,
    "round": "social",
    "question": "혼자 지을 땐 열심이던 친구가 공동 건축에선 자기 기여도가 안 보이자 노력을 줄였다. 어떤 현상일까?",
    "options": [
      "사회적 촉진",
      "집단 극화",
      "사회적 태만",
      "권위에 대한 복종"
    ],
    "correctAnswer": 3,
    "explanation": "공동 과제에서 개인의 노력이나 기여가 잘 드러나지 않을 때 노력을 덜 기울이는 현상이다.",
    "npcTaunt": "집은 같이 지었는데 벽지는 저 혼자 발랐네요.",
    "sourceUrl": "https://openstax.org/books/psychology/pages/12-summary"
  },
  {
    "id": "PS004",
    "category": "psychology",
    "difficulty": "easy",
    "isBoss": false,
    "round": "social",
    "question": "팀원이 지각했다. 지하철이 멈췄다는 설명을 듣고도 상황은 무시한 채 “원래 게으른 사람”이라 단정했다. 가장 가까운 개념은?",
    "options": [
      "자기충족적 예언",
      "책임 분산",
      "단순 노출 효과",
      "기본적 귀인 오류"
    ],
    "correctAnswer": 4,
    "explanation": "타인의 행동을 설명할 때 상황의 영향은 작게 보고 개인의 성향을 지나치게 강조했다.",
    "npcTaunt": "지하철도 그분이 운전했대요?",
    "sourceUrl": "https://pressbooks.bccampus.ca/socialpsych/chapter/biases-in-attribution/"
  },
  {
    "id": "PS005",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "round": "theory",
    "question": "상사에게 화가 났지만 말은 못 했다. 집에 와서 엉뚱하게 룸메이트에게 화를 냈다. 정신역동 이론에서 이 방어기제는?",
    "options": [
      "승화",
      "전치",
      "투사",
      "합리화"
    ],
    "correctAnswer": 2,
    "explanation": "화가 향하는 대상이 상사에서 상대적으로 덜 위협적인 룸메이트로 옮겨갔다.",
    "npcTaunt": "분노 배송지가 틀렸습니다.",
    "sourceUrl": "https://openstax.org/books/psychology/pages/11-2-freud-and-the-psychodynamic-perspective"
  },
  {
    "id": "PS006",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "round": "theory",
    "question": "내가 친구의 승진을 질투한다는 감정은 인정하지 못하고 “쟤가 날 질투해”라고 믿는다. 정신역동 이론의 어떤 예일까?",
    "options": [
      "투사",
      "퇴행",
      "승화",
      "전치"
    ],
    "correctAnswer": 1,
    "explanation": "자신이 받아들이기 힘든 감정을 다른 사람의 감정으로 돌리는 것을 투사라고 한다.",
    "npcTaunt": "거울 보고 계신 건 아니죠?",
    "sourceUrl": "https://openstax.org/books/psychology/pages/11-2-freud-and-the-psychodynamic-perspective"
  },
  {
    "id": "PS007",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "round": "theory",
    "question": "동아리 면접에 떨어져 상처받았지만 “어차피 회비가 아까워서 안 갈 생각이었어”라며 그럴듯한 이유를 붙였다. 방어기제는?",
    "options": [
      "억압",
      "동일시",
      "전치",
      "합리화"
    ],
    "correctAnswer": 4,
    "explanation": "받아들이기 힘든 결과에 그럴듯한 이유를 덧붙여 자신을 보호하는 예다.",
    "npcTaunt": "합격 발표 전엔 회비 입금 계좌까지 물어보셨잖아요.",
    "sourceUrl": "https://openstax.org/books/psychology/pages/11-2-freud-and-the-psychodynamic-perspective"
  },
  {
    "id": "PS008",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "round": "theory",
    "question": "정신역동 이론에서 공격적 충동을 규칙이 있는 스포츠 훈련에 쏟아 사회적으로 인정받는 성취로 바꾸는 방어기제는?",
    "options": [
      "반동 형성",
      "부정",
      "승화",
      "투사"
    ],
    "correctAnswer": 3,
    "explanation": "충동의 에너지를 사회적으로 받아들여지는 활동으로 전환하는 사례다.",
    "npcTaunt": "현피 신청서 대신 대회 신청서를 내셨네요.",
    "sourceUrl": "https://openstax.org/books/psychology/pages/11-2-freud-and-the-psychodynamic-perspective"
  },
  {
    "id": "PS009",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "round": "theory",
    "question": "파블로프식 실험에서 소리 다음에 먹이를 반복해서 줬더니 소리만 들어도 개가 침을 흘린다. 학습 후 소리의 역할은?",
    "options": [
      "무조건 반응",
      "조건 반응",
      "조건 자극",
      "무조건 자극"
    ],
    "correctAnswer": 3,
    "explanation": "학습 후 소리는 조건 자극이다. 그 소리에 침을 흘리는 행동이 조건 반응이다.",
    "npcTaunt": "소리가 침을 흘리진 않잖아요.",
    "sourceUrl": "https://pressbooks.bccampus.ca/discoverpsychology2/chapter/conditioning-and-learning/"
  },
  {
    "id": "PS010",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "round": "theory",
    "question": "게임에서 일일 퀘스트를 끝내면 성가신 알림음이 멈춘다. 이후 퀘스트를 더 자주 완료했다. 어떤 학습인가?",
    "options": [
      "정적 처벌",
      "부적 처벌",
      "정적 강화",
      "부적 강화"
    ],
    "correctAnswer": 4,
    "explanation": "불쾌한 자극이 사라지고 행동 빈도가 증가했다. 부적은 제거, 강화는 행동 증가를 뜻한다.",
    "npcTaunt": "마이너스인데 행동은 플러스예요.",
    "sourceUrl": "https://openstax.org/books/psychology-2e/pages/6-3-operant-conditioning"
  },
  {
    "id": "PS011",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "round": "theory",
    "question": "낚시 미니게임에서 물고기를 몇 마리 잡아야 보상이 나올지 매번 달라진다. 시간은 상관없다. 어떤 강화 계획일까?",
    "options": [
      "변동 비율",
      "고정 비율",
      "변동 간격",
      "고정 간격"
    ],
    "correctAnswer": 1,
    "explanation": "반응 횟수가 기준이면 비율, 필요한 횟수가 달라지면 변동 비율이다.",
    "npcTaunt": "시계 보지 말고 잡은 마릿수를 세세요.",
    "sourceUrl": "https://openstax.org/books/psychology-2e/pages/6-3-operant-conditioning"
  },
  {
    "id": "PS012",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "round": "theory",
    "question": "먹이 없이 소리만 반복하니 개의 침 분비 반응이 거의 사라졌다. 하루 쉬고 같은 소리를 들려주니 반응이 잠깐 돌아왔다. 무엇일까?",
    "options": [
      "자극 일반화",
      "자발적 회복",
      "새로운 조건 형성",
      "자극 변별"
    ],
    "correctAnswer": 2,
    "explanation": "소거된 조건 반응이 휴식 후 추가 짝짓기 없이 다시 나타나는 현상이다.",
    "npcTaunt": "세이브 파일이 완전히 지워진 건 아니었네요.",
    "sourceUrl": "https://pressbooks.bccampus.ca/discoverpsychology2/chapter/conditioning-and-learning/"
  },
  {
    "id": "PS013",
    "category": "psychology",
    "difficulty": "hard",
    "isBoss": false,
    "round": "social",
    "question": "“과금은 절대 안 해”라고 믿던 내가 스킨에 20만 원을 썼다. 기존 신념과 실제 행동이 충돌해 느끼는 불편함은?",
    "options": [
      "인지부조화",
      "확증 편향",
      "사회적 태만",
      "후광 효과"
    ],
    "correctAnswer": 1,
    "explanation": "스스로 가진 신념과 실제 행동이 일치하지 않을 때 느끼는 심리적 불편함이다.",
    "npcTaunt": "무과금 선언문이랑 카드 명세서가 싸우고 있어요.",
    "sourceUrl": "https://opentextbc.ca/introconsumerbehaviour/chapter/key-terms-and-concepts-6/"
  },
  {
    "id": "PS014",
    "category": "psychology",
    "difficulty": "hard",
    "isBoss": false,
    "round": "social",
    "question": "“내 콘솔이 최고”라며 유리한 벤치마크만 저장하고 불리한 결과는 근거 없이 배제했다. 어떤 편향일까?",
    "options": [
      "생존자 편향",
      "기준점 효과",
      "확증 편향",
      "자기고양적 귀인"
    ],
    "correctAnswer": 3,
    "explanation": "이미 믿는 결론을 지지하는 자료만 선택적으로 수용했다.",
    "npcTaunt": "검색 결과도 취향 맞춤으로 조립하셨네요.",
    "sourceUrl": "https://openstax.org/books/psychology/pages/2-key-terms"
  },
  {
    "id": "PS015",
    "category": "psychology",
    "difficulty": "hard",
    "isBoss": false,
    "round": "social",
    "question": "중고 콘솔 가격을 추정하기 직전 무작위로 90만 원을 본 집단이 20만 원을 본 집단보다 높게 추정했다. 어떤 효과일까?",
    "options": [
      "최신 효과",
      "기준점 효과",
      "방관자 효과",
      "단순 노출 효과"
    ],
    "correctAnswer": 2,
    "explanation": "판단과 무관한 숫자도 추정의 출발점인 기준점으로 작용할 수 있다.",
    "npcTaunt": "그 숫자 주사위로 뽑은 건데요.",
    "sourceUrl": "https://pressbooks.bccampus.ca/socialpsychben/chapter/how-we-use-our-expectations/"
  },
  {
    "id": "PS016",
    "category": "psychology",
    "difficulty": "hard",
    "isBoss": false,
    "round": "social",
    "question": "콘솔 고장 영상을 연달아 본 뒤, 사례가 쉽게 떠오른다는 이유로 실제 고장 확률을 높게 추정했다. 어떤 판단 방식일까?",
    "options": [
      "대표성 휴리스틱",
      "후광 효과",
      "손실 회피",
      "가용성 휴리스틱"
    ],
    "correctAnswer": 4,
    "explanation": "사례가 머릿속에 얼마나 쉽게 떠오르는지를 빈도나 확률 판단의 단서로 사용했다.",
    "npcTaunt": "추천 영상 열 개가 판매량 통계는 아니죠.",
    "sourceUrl": "https://opentextbc.ca/psychologymtdi/chapter/problem-solving/"
  },
  {
    "id": "PS017",
    "category": "psychology",
    "difficulty": "hard",
    "isBoss": true,
    "round": "study",
    "question": "애시의 선분 판단 실험에서 참가자가 정답을 알면서도 “나만 튀기 싫어서” 다수의 오답을 골랐다면 가장 적절한 해석은?",
    "options": [
      "정보적 사회 영향",
      "권위에 대한 복종",
      "규범적 사회 영향",
      "조작적 조건 형성"
    ],
    "correctAnswer": 3,
    "explanation": "정확한 정보를 얻기 위해서가 아니라 집단에서 거부당하지 않으려고 맞춘 경우다. 모든 참가자의 동기가 같았다는 뜻은 아니다.",
    "npcTaunt": "눈금자는 맞았는데 눈치를 보셨네요.",
    "sourceUrl": "https://pressbooks.bccampus.ca/psychologyh5p/chapter/conformity-compliance-and-obedience/"
  },
  {
    "id": "PS018",
    "category": "psychology",
    "difficulty": "hard",
    "isBoss": true,
    "round": "study",
    "question": "밀그램의 고전적 복종 실험에서 연구자가 관찰한 주요 행동은?",
    "options": [
      "학습자의 실제 통증 강도",
      "참가자가 지시에 따라 올린 가짜 전기 충격의 최고 단계",
      "참가자의 선분 길이 추정 오차",
      "학습자가 자발적으로 고른 전압"
    ],
    "correctAnswer": 2,
    "explanation": "학습자에게 실제 충격이 전달되지는 않았다. 연구자는 참가자가 권위자의 지시를 어디까지 따르는지 관찰했다.",
    "npcTaunt": "선분 들고 옆 실험실로 가셨어요.",
    "sourceUrl": "https://pressbooks.bccampus.ca/psychologyh5p/chapter/conformity-compliance-and-obedience/"
  },
  {
    "id": "PS019",
    "category": "psychology",
    "difficulty": "hard",
    "isBoss": true,
    "round": "study",
    "question": "1999년 크루거·더닝 연구에서 하위 25% 참가자의 실제 성적은 평균 12백분위였다. 스스로 추정한 평균 위치는?",
    "options": [
      "22백분위",
      "42백분위",
      "82백분위",
      "62백분위"
    ],
    "correctAnswer": 4,
    "explanation": "원 논문 초록의 보고값은 실제 12백분위, 자기평가 62백분위다. 정답률 62%라는 뜻이 아니다.",
    "npcTaunt": "자기평가에 랭크 보정이 좀 세게 들어갔네요.",
    "sourceUrl": "https://pubmed.ncbi.nlm.nih.gov/10626367/"
  },
  {
    "id": "PS020",
    "category": "psychology",
    "difficulty": "hard",
    "isBoss": true,
    "round": "study",
    "question": "길드원이 “자신감이 높으니 실력이 낮겠네. 더닝·크루거 효과잖아”라고 했다. 원 연구 결과만으로 결론을 내릴 수 없는 이유는?",
    "options": [
      "낮은 성적 집단의 과대평가 경향을 뒤집어 개인의 실력을 단정했기 때문",
      "원 연구는 자기평가를 조사하지 않았기 때문",
      "실제 점수가 높은 사람만 조사했기 때문",
      "자신감과 능력은 언제나 완벽히 일치하기 때문"
    ],
    "correctAnswer": 1,
    "explanation": "특정 과제의 하위 집단이 자신을 과대평가한 결과만으로 자신감이 높은 개인을 저성과자로 판정할 수는 없다.",
    "npcTaunt": "논문 한 줄 읽고 길드원 전원 감정하실 뻔했네요.",
    "sourceUrl": "https://pubmed.ncbi.nlm.nih.gov/10626367/"
  },
  {
    "id": "PS021",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "question": "“쇼펜하우어가 개 이름을 헤겔로 지었다던데?” 케임브리지 출판부 전기 연표에 기록된 흰 푸들의 이름은?",
    "options": [
      "헤겔",
      "칸트",
      "아트마",
      "피히테"
    ],
    "correctAnswer": 3,
    "explanation": "전기 연표에는 흰 푸들도, 뒤에 데려온 갈색 푸들도 아트마라고 적혀 있다. 헤겔이라는 인터넷 일화와 기록을 구분하자.",
    "npcTaunt": "헤겔 찍으셨죠? 저도 그 썰 읽었어요.",
    "sourceUrl": "https://assets.cambridge.org/97805218/25986/frontmatter/9780521825986_frontmatter.pdf#page=19",
    "round": "philosophy"
  },
  {
    "id": "PS022",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "question": "쇼펜하우어의 대표작 제목을 완성하라. 《○○와 표상으로서의 세계》",
    "options": [
      "의지",
      "이성",
      "정신",
      "감각"
    ],
    "correctAnswer": 1,
    "explanation": "쇼펜하우어는 세계를 의지와 표상이라는 두 측면에서 다뤘다.",
    "npcTaunt": "강아지 이름보다 책 제목이 어려워요?",
    "sourceUrl": "https://plato.stanford.edu/entries/Schopenhauer/",
    "round": "philosophy"
  },
  {
    "id": "PS023",
    "category": "psychology",
    "difficulty": "hard",
    "isBoss": false,
    "question": "칸트에게 “호감도 보상을 받든 말든 무조건 따라야 하는 도덕 명령”은?",
    "options": [
      "가언명령",
      "쾌락 원리",
      "조건 반사",
      "정언명령"
    ],
    "correctAnswer": 4,
    "explanation": "정언명령은 어떤 목표를 원한다는 조건에 매이지 않는다. 호감도를 올리려면 선물하라는 지시는 조건부다.",
    "npcTaunt": "호감도 두 배 이벤트 끝나면 예의도 끝나요?",
    "sourceUrl": "https://plato.stanford.edu/entries/kant/",
    "round": "philosophy"
  },
  {
    "id": "PS024",
    "category": "psychology",
    "difficulty": "hard",
    "isBoss": false,
    "question": "헤겔의 《정신현상학》에서 주인과 노예의 관계를 다루는 대목은 흔히 어떤 문제와 연결될까?",
    "options": [
      "감각 역치",
      "자기의식과 인정",
      "집단 무의식",
      "자유연상"
    ],
    "correctAnswer": 2,
    "explanation": "주인과 노예의 관계를 통해 타자의 인정과 자기의식의 관계를 살피는 대목이다.",
    "npcTaunt": "여기서 인정은 ‘ㅇㅈ’ 한 줄로 안 끝나요.",
    "sourceUrl": "https://plato.stanford.edu/archives/spr2024/entries/hegel/",
    "round": "philosophy"
  },
  {
    "id": "PS025",
    "category": "psychology",
    "difficulty": "hard",
    "isBoss": false,
    "question": "길드에서 ‘라이트 유저’의 뜻을 서로 다르게 쓰며 싸운다. 프랜시스 베이컨의 네 우상 중 언어의 혼란에 해당하는 것은?",
    "options": [
      "종족의 우상",
      "시장의 우상",
      "동굴의 우상",
      "극장의 우상"
    ],
    "correctAnswer": 2,
    "explanation": "시장의 우상은 사람들이 주고받는 말과 그 부정확한 사용에서 생기는 오류다.",
    "npcTaunt": "일단 하루 8시간이 라이트인지부터 합의하시죠.",
    "sourceUrl": "https://plato.stanford.edu/entries/fallacies/",
    "round": "philosophy"
  },
  {
    "id": "PS026",
    "category": "psychology",
    "difficulty": "hard",
    "isBoss": false,
    "question": "“유명한 학파의 이론이니까 검토할 필요가 없어.” 베이컨이 비판한 기존 철학 체계의 권위에 사로잡히는 오류는?",
    "options": [
      "극장의 우상",
      "동굴의 우상",
      "시장의 우상",
      "종족의 우상"
    ],
    "correctAnswer": 1,
    "explanation": "극장의 우상은 무대에 올린 연극처럼 꾸며진 철학 체계나 잘못된 논증을 그대로 받아들이는 오류다.",
    "npcTaunt": "구독자 몇 명부터 진리가 되나요?",
    "sourceUrl": "https://plato.stanford.edu/entries/fallacies/",
    "round": "philosophy"
  },
  {
    "id": "PS027",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "question": "프로이트의 고전적 심리성적 발달 이론에서 구강기 바로 다음 단계는?",
    "options": [
      "잠복기",
      "생식기",
      "남근기",
      "항문기"
    ],
    "correctAnswer": 4,
    "explanation": "이 이론의 순서는 구강기 → 항문기 → 남근기 → 잠복기 → 생식기다. 역사적 이론의 내용을 묻는 문제다.",
    "npcTaunt": "스킬 트리 한 칸씩만 찍어 주세요.",
    "sourceUrl": "https://openstax.org/books/psychology/pages/11-2-freud-and-the-psychodynamic-perspective",
    "round": "concepts"
  },
  {
    "id": "PS028",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "question": "프로이트의 발달 이론에서 남근기와 생식기 사이에 놓인 단계는?",
    "options": [
      "구강기",
      "항문기",
      "잠복기",
      "감각운동기"
    ],
    "correctAnswer": 3,
    "explanation": "프로이트의 모형에서는 잠복기가 두 단계 사이다. 감각운동기는 피아제의 인지 발달 이론 용어다.",
    "npcTaunt": "다른 학자 스킬 트리를 펴셨네요.",
    "sourceUrl": "https://openstax.org/books/psychology/pages/11-2-freud-and-the-psychodynamic-perspective",
    "round": "concepts"
  },
  {
    "id": "PS029",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "question": "칼 융이 개인의 경험을 넘어 인류가 공유한다고 제안한 무의식의 층은?",
    "options": [
      "집단 무의식",
      "초자아",
      "작업 기억",
      "집단 극화"
    ],
    "correctAnswer": 1,
    "explanation": "집단 무의식은 융의 분석심리학 개념이다. 단체 채팅방에서 다수가 같은 의견을 내는 현상을 뜻하지 않는다.",
    "npcTaunt": "길드 공용 창고랑은 달라요.",
    "sourceUrl": "https://openstax.org/books/psychology-2e/pages/11-3-neo-freudians-adler-erikson-jung-and-horney",
    "round": "concepts"
  },
  {
    "id": "PS030",
    "category": "psychology",
    "difficulty": "normal",
    "isBoss": false,
    "question": "융의 분석심리학에서 사회에 보여 주는 가면 같은 면모를 가리키는 말은?",
    "options": [
      "그림자",
      "페르소나",
      "이드",
      "리비도"
    ],
    "correctAnswer": 2,
    "explanation": "융의 페르소나는 사회적 상황에서 타인에게 드러내는 모습이다.",
    "npcTaunt": "게임 제목으로 먼저 외우셨죠?",
    "sourceUrl": "https://openstax.org/books/psychology-2e/pages/11-3-neo-freudians-adler-erikson-jung-and-horney",
    "round": "concepts"
  },
  {
    "id": "PS031",
    "category": "psychology",
    "difficulty": "easy",
    "isBoss": false,
    "question": "항우울제 성분 플루옥세틴의 상품명으로 알려진 것은?",
    "options": [
      "졸로프트",
      "렉사프로",
      "프로작",
      "팍실"
    ],
    "correctAnswer": 3,
    "explanation": "프로작은 플루옥세틴의 상품명 중 하나다. 인지도 순위나 치료 효과를 비교하는 문제는 아니다.",
    "npcTaunt": "상품명이랑 성분명 매칭 퀘스트였어요.",
    "sourceUrl": "https://medlineplus.gov/druginfo/meds/a689006.html",
    "round": "concepts"
  },
  {
    "id": "PS032",
    "category": "psychology",
    "difficulty": "hard",
    "isBoss": false,
    "question": "“설탕·마약·담배·알코올 중 중독성이 제일 낮은 건?” 이 질문에 과학적으로 답하려면 먼저 무엇을 해야 할까?",
    "options": [
      "합법 여부로 순위를 정한다",
      "금단만 보고 모든 위험을 판단한다",
      "동물 실험 결과를 그대로 사람에게 적용한다",
      "물질과 중독의 비교 기준을 구체화한다"
    ],
    "correctAnswer": 4,
    "explanation": "‘마약’은 여러 물질을 묶은 표현이다. 의존·금단 등 어떤 지표를 볼지도 정해야 한다. 2016년 문헌 검토에서는 사람의 설탕 중독을 뒷받침할 근거가 부족하다고 봤다.",
    "npcTaunt": "이번 함정은 보기보다 질문에 있었어요.",
    "sourceUrl": "https://pubmed.ncbi.nlm.nih.gov/27372453/",
    "round": "concepts"
  }
];

// 각 분야에서 하나씩. 보기 순서를 바꿀 때 정답 번호도 함께 갱신합니다.
export function drawPsychologyQuiz(): PsychologyQuestion[] {
  return rounds.map(round => {
    const pool = psychologyQuestions.filter(item => item.round === round);
    const item = pool[Math.floor(Math.random() * pool.length)];
    if (!item) throw new Error("심리학 퀴즈 분야 누락 " + round);
    const q = structuredClone(item);
    const choices = q.options.map((label, i) => ({label, correct: i+1 === q.correctAnswer}));
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j]!, choices[i]!];
    }
    q.options = choices.map(c => c.label) as PsychologyQuestion["options"];
    q.correctAnswer = (choices.findIndex(c => c.correct) + 1) as PsychologyQuestion["correctAnswer"];
    return q;
  });
}



