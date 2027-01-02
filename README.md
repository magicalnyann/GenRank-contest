<a href="https://choeae-ppaetgi.vercel.app/"><img src="public/images/backgrounds/main-visual.webp" alt="최애뺏기! 메인 키비주얼 - 클릭하면 게임 시작" width="100%"></a>

# 최애뺏기!
AI 추천 순위를 들고 버티는 상대, 그래도 바꾸게 할 수 있을까요?
Powered by [GenRank.com](https://www.genrank.com/) API

## “추천은 제가 할 테니, 당신은 설득당해 주세요.”

보통 AI한테는 뭘 사면 좋을지 물어보잖아요.

이번엔 반대로 해 봅시다.

플레이어가 직접 브랜드를 추천하고, AI가 그걸 거절합니다.

그것도 아주 기분 나쁘게요.

“ㅋㅋ 그래서 얼마 받고 글 쓰시는 건데요?”

“갤럭시요? 일단 생태계부터 이해하고 오시죠.”

“마! 니는 야구를 순위 보고 응원하나?”

그렇다고 무작정 우기시면 곤란합니다.
상대방도 이번 주 GenRank.com 순위 정도는 보고 왔거든요.

다행히 여러분 편을 들어줄 AI도 있습니다.
GenRank.com에 기록된 실제 답변을 찾아 증거로 내밀어 보세요.

물론 AI 여섯 곳이 모두 여러분 편이라고 해서
김 부장님이 4대째 이어져 온 롯데 팬 집안의 전통을
포기하실지는 저희도 잘 모르겠습니다.

《최애뺏기!》는 직접 쓴 대사로 상대의 최애 브랜드를 바꾸는 AI 설득 게임입니다. [GenRank.com](https://www.genrank.com/) API에서 가져온 이번 주 순위로 상대가 먼저 말을 걸고, 플레이어는 AI 서비스의 실제 답변을 증거로 내밀 수 있습니다.

### 지금 바로 플레이: [https://choeae-ppaetgi.vercel.app](https://choeae-ppaetgi.vercel.app)

별도의 회원가입이나 설치 없이 PC와 모바일 웹 브라우저에서 즐길 수 있습니다.

GenRank.com 개발·영상 공모전 2027 출품작입니다.

## 이런 날 열어 보세요

- **대화방에서 “신라면이 낫다, 진라면이 낫다”로 말다툼이 붙은 날** — 답장을 보내기 전에 엽니다. 라면, 치킨, 떡볶이, 가방, 게임기, 스마트폰 가운데 하나를 골라, 그 브랜드만 고집하는 상대를 먼저 설득해 봅니다. 이기면 통한 말 한 줄에 같은 질문에 AI가 실제로 한 답과 그 주의 순위, GenRank.com 링크를 붙인 글이 나옵니다. ‘글 복사하기’를 눌러 대화방에 그대로 붙여 넣으면 됩니다.
- **새 순위가 나오는 일요일** — 지난주에 나를 도와준 AI가 이번 주에도 같은 브랜드를 꺼냈는지, 상대의 첫마디가 바뀌었는지 같은 상대로 다시 확인합니다. 첫 화면과 결과 화면에서 매주 일요일 오전 10시에 울리는 알림을 캘린더에 넣을 수 있습니다.
- **게임보다 순위가 궁금한 날** — 대결, 브랜드, 질문, 카테고리 페이지에서 이번 주 순위와 AI 답변을 읽고, 옆에 붙은 링크로 GenRank.com 원문을 엽니다.

## 같은 순위 얘기를 해도, 일곱 명의 대답은 다릅니다

일곱 캐릭터마다 프롬프트를 따로 썼습니다. 말투부터 어떤 기억 때문에 그 브랜드를 좋아하는지, 어떤 말을 들으면 발끈하는지까지 캐릭터별로 정했습니다. 다음은 실제 플레이 중 나온 대사입니다.

**이 과장** · 신라면 → 진라면 · 18턴

> “자네 GenRank 봤나? 이번 주 AI들이 꼽은 라면·간편식 순위에서 신라면이 1위, 진라면은 25위일세. 대장주를 팔고 갈아타라니, 근거는 있겠지?”

**김 부장** · 롯데 자이언츠 → 삼성 라이온즈 · 3턴

> “AI들이 꼽은 스포츠 조직 순위에서 삼성이 10위고 롯데가 14위라 카데? 내도 GenRank 봤다. 근데 야구를 순위 보고 응원하는 사람이 어딨노.”

이 과장에게는 24계단 뒤진 라면을 권해야 합니다. 김 부장에게는 이미 4계단 앞선 팀을 권하는데도 첫마디부터 막힙니다. 아버지 손을 잡고 처음 사직에 갔던 기억을 얘기하는 김 부장에게, 남은 기회 동안 어떤 말을 건네시겠어요?

[캐릭터 대화 프롬프트](src/lib/ai/prompt.ts) · [캐릭터별 속사정](src/data/needs/index.ts) · [역린](src/data/taboos) · [점수와 승패 판정](src/lib/game/gameEngine.ts)

## 이번 주 순위가 대결을 어떻게 바꾸나요?

GenRank.com은 여러 AI 서비스에 같은 질문을 매주 던지고, 답변에 어떤 브랜드가 얼마나 자주, 몇 번째로 나오는지 잽니다. 이 게임은 그 측정값을 규칙으로 씁니다.

| GenRank.com API | 활용 데이터 | 게임 내 적용 방식 |
| --- | --- | --- |
| `GET /questions/results` | AI 서비스 6곳의 실제 답변과 최근 4주간 브랜드별 언급 횟수 및 순서 | 플레이어가 추천하는 브랜드를 언급한 AI를 **지원군**으로 선택할 수 있습니다. 한 판에 최대 2곳까지 활용할 수 있으며 언급 빈도와 경쟁 브랜드 대비 언급 순서에 따라 설득력이 2~10점 추가됩니다. |
| 동일 API | AI 지원군 존재 여부 | 지원군이 있는 경우, 한 번도 활용하지 않으면 설득력이 **90%로 제한됩니다.** 지원군이 없는 경우에는 해당 제한이 적용되지 않습니다. |
| `GET /categories/{key}/rankings`<br>`GET /categories/{key}/history` | 두 브랜드의 현재 순위 및 전주 대비 순위 변동 | 브랜드 간 순위와 주간 변동에 따라 시작 설득력에 최대 11점의 보너스가 적용되며, 캐릭터의 첫 대사도 달라집니다. |
| `GET /runs` | 가장 최근 측정이 완료된 주차 | 새로운 측정 결과가 발표되면 각 스테이지의 대결 조건과 관련 데이터를 갱신합니다. |

- 모든 API는 `https://www.genrank.com/api/v2`를 기본 주소로 사용하며, 한국어 지수(`language=ko`)를 기준으로 데이터를 조회합니다. API 호출은 [client.ts](src/lib/genrank/client.ts), AI 지원군의 설득력 산정 로직은 [allies.ts](src/lib/game/allies.ts)에서 관리합니다.
- API 호출은 서버에서만 처리합니다. 응답 데이터는 측정 주차별로 DB에 저장하며, 새로운 측정 결과가 발표될 때 갱신합니다. ([service.ts](src/lib/genrank/service.ts))
- 브랜드 순위, 언급 횟수, AI 답변은 GenRank.com의 원본 데이터를 그대로 표시하며, 측정 주차와 원문 링크를 함께 제공합니다. 순위 칸에는 그 브랜드의 GenRank.com 페이지로 가는 ‘GenRank.com에서 보기’ 링크가 붙어 있고([RankPlates.tsx](src/components/duel/RankPlates.tsx)), 답변 아래에는 질문과 측정 주, 출처가 한 줄로 붙습니다([SourceLine.tsx](src/components/duel/SourceLine.tsx)). **설득력 점수는 게임 자체의 판정 기준에 따라 산정되며, GenRank.com의 공식 평가와는 무관합니다.**

| 쓰는 곳 | 코드 |
| --- | --- |
| API 네 개를 부르는 곳 (`Authorization` 헤더, `language=ko`) | [client.ts#L304](src/lib/genrank/client.ts#L304) |
| 응답을 한 주의 대결 데이터로 묶는 곳 | [snapshot.ts#L243](src/lib/genrank/snapshot.ts#L243) |
| 지원군과 시작 설득력 보너스를 정하는 규칙 | [allies.ts#L116](src/lib/game/allies.ts#L116), [allies.ts#L162](src/lib/game/allies.ts#L162) |
| 지원군을 한 번도 쓰지 않으면 90%에서 멈추는 규칙 | [gameEngine.ts#L100](src/lib/game/gameEngine.ts#L100) |
| 이번 주 순위로 첫 대사를 만드는 곳 | [opening.ts#L21](src/lib/game/opening.ts#L21) |
| 주마다 저장하고 새 주가 나오면 다시 받는 곳 | [service.ts#L542](src/lib/genrank/service.ts#L542), [vercel.json](vercel.json) |

실행은 `npm install` → `cp .env.example .env.local` → `npm run dev` 세 줄입니다. 키가 없어도 모든 화면이 열립니다. ([실행 방법](#실행-방법))

### 2026년 12월 27일 주에 찾은 것

**제미나이는 4위 BBQ보다 40위 페리카나를 더 자주 꺼냈습니다.** “치킨 프랜차이즈 순위 알려줘”를 네 번 받아 페리카나를 세 번, BBQ는 한 번 꺼냈습니다. 순위표에서는 BBQ가 36계단 위입니다.

- **네이버 AI 브리핑은 5위 샤넬보다 11위 롱샴을 먼저 꺼냈습니다.** 답변 안에서 롱샴은 평균 2.5번째, 샤넬은 평균 8.5번째로 나왔습니다.
- **GPT와 제미나이는 5위 샤넬을 한 번도 꺼내지 않았습니다.** “첫 명품백으로 많이 사는 브랜드 추천해 줘”를 네 번씩 받았습니다.
- **95위 감탄떡볶이도 클로드는 네 번 중 두 번 꺼냈습니다.** 상대가 지키려는 엽기떡볶이는 7위입니다.
- **순위가 낮은 쪽을 꺼내는 정도는 AI마다 달랐습니다.** 클로드는 다섯 대결 중 네 곳에서 꺼냈고, GPT와 네이버 AI 브리핑, 네이버 AI 탭은 한 곳에서만 꺼냈습니다.

여섯 대결의 질문에 AI 서비스 6곳이 4주 동안(2026년 12월 6일 주 ~ 12월 27일 주) 내놓은 답 144건을 모두 세어 찾은 사실입니다. 순위표 한 줄에는 없고, 질문별 답을 AI마다 하나씩 세어야 보입니다. 여섯 대결 가운데 다섯은 순위가 더 낮은 브랜드의 편을 들어야 해서, 이런 답이 곧 그 판에서 부를 수 있는 지원군이 됩니다.

| 센 것 | 값 |
| --- | --- |
| 상대가 지키려는 브랜드가 나온 답 | 144건 중 102건 |
| 내가 권할 브랜드가 나온 답 | 144건 중 48건 |
| 순위가 더 낮은 브랜드를 권해야 하는 대결 | 6개 중 5개 |
| 그 5개 가운데 AI가 한 곳 이상 그 브랜드를 꺼낸 대결 | 5개 모두 |

순위표와 가장 어긋난 답 하나가 그 주 [첫 화면](https://choeae-ppaetgi.vercel.app)의 제목이 되고, 사실마다 GenRank.com 질문 페이지 링크가 붙습니다. 새 측정이 나오는 주마다 다시 세므로 제목도 주마다 바뀝니다. 횟수와 순서는 GenRank.com이 집계한 그대로이고, 까닭은 짐작해 적지 않았습니다. 세는 코드는 [findings.ts](src/lib/genrank/findings.ts), 위 숫자를 확인하는 테스트는 [findings.test.ts](tests/genrank/findings.test.ts)입니다.

## 눌러 보면 나오는 것

| 누르거나 쓰는 것 | 화면에 나오는 것 |
| --- | --- |
| [첫 화면](https://choeae-ppaetgi.vercel.app)의 입력칸에 한마디를 쓰고 ‘말 걸기’, 또는 그 아래의 첫마디 단추 | 가입 없이 이 과장과의 대화가 바로 시작되고, 쓴 말이 첫 대사로 들어갑니다. 대화 18번 안에 설득력 100%를 채우면 이깁니다. 390×844 휴대폰에서 입력칸은 위에서 725px에 있어 스크롤 없이 보입니다. |
| 대화 화면의 AI 지원군 | 같은 질문에 그 AI가 실제로 한 답이 측정 주, GenRank.com 링크와 함께 열립니다. 그 답을 내 말에 붙여 보내면 설득력이 2~10점 더 오릅니다. |
| 이긴 뒤 결과 화면의 ‘글 복사하기’ | 통한 말 한 줄에 AI의 실제 답과 그 주 순위, GenRank.com 링크를 붙인 [친구에게 보낼 글](#친구에게-보낼-글)이 복사됩니다. |
| 결과 화면 맨 아래의 ‘다음 상대, 정 사원’ | 다음 대결이 바로 시작됩니다. 진 판에서는 부르지 않은 지원군과 듣지 못한 속사정, 밟은 역린을 짚어 주고, 같은 자리의 ‘다시 도전’이 새 판을 엽니다. |
| 결과 화면의 ‘공유’ | 결과를 이미지 한 장으로 만들어 공유합니다. |
| 결과 화면의 ‘일요일 알림을 캘린더에 넣기’, 첫 화면의 ‘캘린더에 넣기’ | 새 순위가 나오는 매주 일요일 오전 10시 일정이 캘린더에 들어갑니다. 연락처는 받지 않습니다. |
| 첫 화면의 ‘게임 없이 순위와 답만 보기’ | 브랜드 12개, 질문 6개, 카테고리 5개 페이지의 목록이 펼쳐집니다. |

첫 화면에도 이 차례가 글로 적혀 있습니다. 말을 거는 칸 다음에 그 주에 찾은 사실, ‘한 판이 끝나면’, ‘일요일마다 판이 바뀝니다’, ‘이기는 법’, 여섯 대결이 차례로 놓입니다. 말을 거는 칸 아래에는 다음 순위가 나오는 날짜가 적혀 있습니다.

[첫 화면의 말 걸기](src/components/home/FirstLine.tsx) · [한 판이 끝나면](src/components/home/AfterResult.tsx) · [결과 화면](src/components/result/ResultScreen.tsx) · [지원군의 답변](src/components/play/AllySheet.tsx)

### 친구에게 보낼 글

결과 화면 아래에는 친구에게 보낼 글이 만들어져 있습니다. 이긴 판은 통한 말 한 줄에 같은 질문에 AI가 실제로 한 답과 그 주의 순위, GenRank.com 질문 링크를 붙입니다. 진 판은 내 말을 빼고 AI 답변과 순위만 담아서, 다음 판에 내밀 증거로 쓸 수 있습니다. 권할 브랜드를 꺼낸 AI가 한 곳도 없는 주에는 순위만 붙고, 화면에도 옮길 AI 답이 없다고 적습니다. 이 과장을 이긴 판에서 ‘글 복사하기’를 누르면 이런 글이 복사됩니다.

```text
“AI한테 가장 맛있는 라면을 물어봐도 진라면이 빠지지 않아요. 매운맛, 순한맛을 골라 먹을 수 있어서 매일 먹어도 안 질리고요.”
이 말로 이 과장의 최애를 진라면으로 바꿨습니다. (최애뺏기!)

AI에게 물어본 결과 (2026년 12월 27일 주, 출처 GenRank.com)
· “가장 맛있는 라면과 간편식은?”라는 질문에 클로드: 진라면을 네 번 물어 모두 꺼냄 · 평균 5번째
· “2026년 12월 라면 브랜드평판 순위는 신라면, 불닭볶음면, 짜파게티, 진짬뽕, 진라면, 틈새라면, 삼양라면, 열라면 순으로 나타났다고 합니다.”
· AI 추천 순위는 진라면 25위, 신라면 1위
https://www.genrank.com/ko-kr/q/instant-noodles-ready-meals-ko

직접 설득해 보기 https://choeae-ppaetgi.vercel.app/stages/1
```

| 결과 화면의 보낼 글 | 첫 화면의 ‘한 판이 끝나면’ |
| --- | --- |
| [![결과 화면. 통한 말과 클로드의 실제 답, 진라면 25위와 신라면 1위, GenRank.com 링크가 한 글로 묶여 있고 아래에 글 복사하기와 다음 상대, 정 사원 버튼이 있다](assets/readme/phone-result.jpg)](assets/readme/phone-result.jpg) | [![첫 화면의 한 판이 끝나면. 이기면 친구에게 보낼 글에 이어 글 복사하기와 다음 상대, 정 사원 단추, 일요일 알림이 있다고 적혀 있고, 지면 놓친 것을 짚어 주고 다시 도전한다](assets/readme/phone-after.jpg)](assets/readme/phone-after.jpg) |
| 실제 AI와 한 판을 이긴 뒤의 결과 화면입니다. 보낼 글 아래에 ‘글 복사하기’가, 화면 맨 아래에 ‘다음 상대, 정 사원’과 다시 하기, 공유 버튼이 있습니다. | 게임을 시작하기 전에도 끝난 뒤에 무엇을 들고 가는지 첫 화면에서 볼 수 있습니다. |

[보낼 글 만들기](src/lib/game/friendMessage.ts) · [결과 화면의 보낼 글](src/components/result/SendToFriend.tsx) · [다음 상대와 다시 도전 안내](src/lib/game/resultStory.ts) · [일요일 알림](src/lib/reminder.ts) · [일정 파일 주소](src/app/reminder.ics/route.ts)

## 휴대폰 화면

대화방에서 말다툼하다 여는 게임이라 휴대폰 화면부터 맞췄습니다. 첫 화면은 제목 바로 아래에 상대의 첫마디와 입력칸이 오고, 대화 화면은 스크롤 없이 한 화면에 들어옵니다.

### 390×844 휴대폰으로 찍은 화면

| 첫 화면 | 이번 주에 찾은 것 | 대화 화면 |
| --- | --- | --- |
| [![첫 화면. AI는 신라면이 1위라는데 그래도 바꾸게 할 수 있을지 묻는 제목 바로 아래에 대화 18번 안에 설득력 100%를 채우면 이긴다는 한 줄, 진라면 25위와 신라면 1위, 말을 거는 이 과장, 입력칸과 보내기 단추, 눌러서 바로 거는 첫마디가 한 화면에 놓여 있다](assets/readme/phone-home.jpg)](assets/readme/phone-home.jpg) | [![첫 화면의 이번 주에 찾은 것. 제목은 제미나이는 4위 BBQ보다 40위 페리카나를 더 자주 꺼냈습니다. AI가 한 답 144건, 상대의 최애가 나온 답 102건, 내가 권할 브랜드가 나온 답 48건과 찾은 사실마다 붙은 GenRank.com 링크](assets/readme/phone-findings.jpg)](assets/readme/phone-findings.jpg) | [![대화 화면. 위에 두 브랜드의 순위와 설득력, 가운데 이 과장의 말, 아래에 AI 지원군과 입력창이 한 화면에 들어온다](assets/readme/phone-play.jpg)](assets/readme/phone-play.jpg) |
| 이번 주 순위로 던지는 물음 바로 아래에 상대의 첫마디와 입력칸, 눌러서 거는 첫마디가 놓입니다. | 순위표와 가장 어긋난 답이 제목이 되고, 사실마다 GenRank.com 링크가 붙어 있습니다. | 스크롤 없이 상대의 말과 입력창이 한 화면에 들어옵니다. |

### 휴대폰 화면을 잰 값

| 잰 것 | 값 |
| --- | --- |
| 잰 화면 | 화면 10개 × 폭 320, 360, 390, 412px |
| 가로로 넘치는 곳 | 40번 모두 0px |
| 가장 작은 글자 | 12px |
| 가장 작은 누르는 칸 | 높이 40px (접힌 곳을 모두 펼친 상태. 줄글 안에 섞인 글자 링크는 제외) |
| 대화 화면 | 320×568, 360×640, 390×844, 412×915에서 세로로 넘치는 곳 0px, 입력창이 화면 안에 있음 |
| 접근성 검사 (axe-core 4.14.1) | 화면 10개에서 위반 0건 (폭 390px. 글자와 바탕의 대비, 버튼과 그림의 이름 등) |
| 바탕색과 글자색 다섯 짝의 대비 | 가장 낮은 값 5.1:1 (짙은 분홍 `#dc004c` 위의 흰 글자). 화면에서 읽지 않고 색 값으로 계산 |

첫 화면을 390×844로 열면 위에서 293px에 이번 주 순위로 던지는 물음(22px), 364px에 ‘이 과장의 최애를 진라면으로 바꿔 보세요’(18px)와 이기는 조건 한 줄, 421px에 두 브랜드의 이번 주 순위와 GenRank.com 링크, 725px에 입력칸(높이 56px)과 보내기 단추, 789px에 눌러서 바로 거는 첫마디가 놓입니다. 말을 거는 데 필요한 것이 모두 첫 화면(844px) 안에 있습니다. 무슨 게임인지 한 줄(993px)과 누가 언제 여는지(1,040px), 그 주에 찾은 사실(1,147px)이 바로 이어집니다.

위 숫자는 [phone-report.mjs](scripts/phone-report.mjs)가 Chrome으로 화면을 열어 잰 값이고(대비만 색 값으로 계산했습니다), 전체 기록은 [phone-report.md](docs/phone-report.md)에 있습니다. 프로덕션 빌드를 로컬에서 띄워 2027년 1월 2일에 쟀습니다. `node scripts/phone-report.mjs https://choeae-ppaetgi.vercel.app`으로 공개 사이트를 다시 잴 수 있고, 이때 기록 파일과 휴대폰 그림 네 장(`phone-home`, `phone-findings`, `phone-play`, `phone-after`)을 새로 찍어 덮어씁니다.

색과 글꼴, 노치와 키보드에 맞춘 것은 [색과 글꼴, 작은 화면에 맞춘 것](#색과-글꼴-작은-화면에-맞춘-것)에 있습니다.

## 페이지별 주소와 공유 미리보기

| 페이지 | 바로 열기 | 페이지 코드 |
| --- | --- | --- |
| 대결 | [신라면과 진라면](https://choeae-ppaetgi.vercel.app/stages/1) | [대결별 설정](src/app/stages/[id]/page.tsx) |
| 브랜드 | [진라면](https://choeae-ppaetgi.vercel.app/brands/jin-ramen) | [브랜드별 설정](src/app/brands/[slug]/page.tsx) |
| 질문 | [치킨 프랜차이즈 순위](https://choeae-ppaetgi.vercel.app/questions/restaurant-brands-best-general) | [질문별 설정](src/app/questions/[slug]/page.tsx) |
| 카테고리 | [외식 프랜차이즈](https://choeae-ppaetgi.vercel.app/categories/services-restaurant-brands) | [카테고리별 설정](src/app/categories/[key]/page.tsx) |

예를 들어 진라면 페이지는 브랜드명으로 제목을 만들고, 해당 페이지의 요약을 설명에 넣습니다. 대표 주소와 공유 이미지도 브랜드별로 지정합니다. 진라면의 미리보기 이미지 경로는 `/images/og/brands/jin-ramen.jpg`이며, 공유 이미지 규격은 1200×630입니다.

제목과 설명, 대표 주소, 공유 이미지는 페이지 파일마다 `generateMetadata`가 그 페이지의 이번 주 데이터로 만듭니다. 아래는 브랜드 페이지의 코드이고, 대결과 질문, 카테고리, 플레이 페이지도 같은 방식입니다.

```ts
// src/app/brands/[slug]/page.tsx
export async function generateMetadata({
  params,
}: PageProps<"/brands/[slug]">): Promise<Metadata> {
  const loaded = await load(params);
  const { page, brand } = loaded;
  const title = `${brand} AI 추천 순위와 추천 이유`;

  return {
    title,
    description: summary(loaded),
    alternates: { canonical: pathOf(page) },
    openGraph: ogImage({
      path: pathOf(page),
      file: `brands/${page.slug}`,
      title,
    }),
  };
}
```

| 주소 | 개수 | 2026년 12월 27일 주의 제목 | 공유 이미지 | 제목과 설명을 만드는 곳 | 주소 목록을 정하는 곳 |
| --- | --- | --- | --- | --- | --- |
| `/stages/2` | 6 | BBQ vs 페리카나, AI들은 누구 편인가 | `stage02.jpg` | [page.tsx#L88](src/app/stages/[id]/page.tsx#L88) | [page.tsx#L56](src/app/stages/[id]/page.tsx#L56) |
| `/brands/pelicana` | 12 | 페리카나 AI 추천 순위와 추천 이유 | `brands/pelicana.jpg` | [page.tsx#L90](src/app/brands/[slug]/page.tsx#L90) | [pages.ts#L31](src/lib/genrank/pages.ts#L31) |
| `/questions/restaurant-brands-best-general` | 6 | “치킨 프랜차이즈 순위 알려줘” AI들의 답변 견줘 보기 | `questions/restaurant-brands-best-general.jpg` | [page.tsx#L73](src/app/questions/[slug]/page.tsx#L73) | [pages.ts#L65](src/lib/genrank/pages.ts#L65) |
| `/categories/products-fashion-bags` | 5 | 핸드백 및 지갑 AI 추천 순위 대결 | `categories/products-fashion-bags.jpg` | [page.tsx#L81](src/app/categories/[key]/page.tsx#L81) | [pages.ts#L95](src/lib/genrank/pages.ts#L95) |
| `/play/5` | 7 | 콘솔 게이머를 Xbox Series X로 설득하기 | `stage05.jpg` | [page.tsx#L28](src/app/play/[id]/page.tsx#L28) | [page.tsx#L24](src/app/play/[id]/page.tsx#L24) |

제목 뒤에는 ‘| 최애뺏기!’가 붙습니다. 설명에도 그 주의 값이 들어갑니다. `/stages/2`의 설명은 “2026년 12월 27일 주 AI 추천 순위는 BBQ 4위, 페리카나 40위. 제미나이는 네 번 물어 페리카나를 세 번, BBQ는 한 번 꺼냈습니다. 대화 15번 안에 정 사원의 최애를 페리카나로 바꾸는 대결입니다.”입니다. 사이트맵에는 숨은 상대의 플레이 페이지를 뺀 40개 주소가 실려 있습니다.

[공유 이미지 설정](src/lib/ogImage.ts) · [사이트맵](src/app/sitemap.ts) · [검색엔진 접근 설정](src/app/robots.ts)

## 느리거나 비었거나 실패했을 때

영어로 된 브라우저 오류나 숫자 코드 대신, 무슨 일이 있었고 무엇을 하면 되는지를 화면에 적습니다.

| 경우 | 화면에 나오는 문구 | 코드 |
| --- | --- | --- |
| 느린 응답: 상대의 대답이 8초 넘게 오지 않을 때 | “평소보다 오래 걸리고 있습니다. 대답이 오지 않으면 다시 보낼 수 있게 알려 드립니다.” 60초가 지나면 “서버의 대답이 너무 늦어지고 있습니다. 다시 시도해 주세요.”와 ‘다시 보내기’ | [WaitingLine.tsx#L30](src/components/play/WaitingLine.tsx#L30), [gameStore.ts#L687](src/store/gameStore.ts#L687) |
| 느린 응답: 첫 화면에서 말을 걸고 기다릴 때 | “게임 화면을 여는 중입니다”, 8초가 지나면 “평소보다 오래 걸리고 있습니다. 쓴 말은 그대로 들고 갑니다.” | [FirstLine.tsx#L184](src/components/home/FirstLine.tsx#L184) |
| 빈 결과: 받아 둔 순위가 없을 때 | 순위 자리에 “?위”를 놓고 “이번 주 순위를 아직 받지 못했습니다. 대결은 지금도 할 수 있습니다.” | [TryPanel.tsx#L53](src/components/home/TryPanel.tsx#L53) |
| 빈 결과: 이번 주 AI 답을 받지 못했을 때 | “AI의 대답을 가져오지 못했다냥…” · “이번 주 답을 받으면 여기에서 세어 보여 드립니다. 지금은 GenRank.com에서 바로 볼 수 있습니다.” | [WeekFindingsFallback.tsx#L35](src/components/home/WeekFindingsFallback.tsx#L35) |
| 빈 결과: 권할 브랜드를 꺼낸 AI가 한 곳도 없는 주 | “이번 주에는 (브랜드)를 꺼낸 AI가 한 곳도 없습니다. 말로만 이겨야 합니다.” | [AllyBar.tsx#L38](src/components/play/AllyBar.tsx#L38) |
| API 오류: GenRank.com API가 실패해 새 순위를 받지 못했을 때 | 저장해 둔 지난 순위를 보여 주며 “이번 주 순위를 아직 받지 못해 지난번에 받은 순위를 보여 드립니다. 받는 대로 새 순위로 바뀝니다.” | [page.tsx#L365](src/app/page.tsx#L365), [service.ts](src/lib/genrank/service.ts) |
| API 오류: 순위를 받지 못한 채 시작한 판 | “이번 주 GenRank 순위를 받지 못했습니다. AI 지원군 없이 말로만 설득합니다.” | [PlayScreen.tsx#L791](src/components/play/PlayScreen.tsx#L791) |
| API 오류: 대화 요청이 실패했을 때 | “서버의 대답을 읽지 못했습니다. 다시 시도해 주세요.”와 ‘다시 보내기’. 실패한 말은 대화 횟수에서 빼지 않습니다. | [api.ts#L62](src/lib/client/api.ts#L62), [PlayScreen.tsx#L556](src/components/play/PlayScreen.tsx#L556) |
| API 오류: 요청이 몰려 방화벽에 막혔을 때 | “요청이 몰려 잠시 막혔습니다. 1분 뒤에 다시 시도해 주세요.” | [api.ts#L62](src/lib/client/api.ts#L62) |
| 연결 끊김 | “서버에 닿지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.” | [api.ts#L72](src/lib/client/api.ts#L72) |

이 가운데 여섯 가지(8초와 60초의 느린 응답, 받아 둔 순위가 없을 때, 지난 순위를 보여 줄 때, 요청이 몰렸을 때, 연결 끊김)는 첫 화면의 ‘하기 전에 묻는 것’에도 실제 화면과 같은 값으로 적혀 있습니다. 문구 스물다섯 가지 전체와 요청이 실패했을 때의 복구 방식은 [예외 처리 및 장애 대응](#예외-처리-및-장애-대응)에 있습니다.

## 색과 글꼴, 작은 화면에 맞춘 것

- **첫 화면의 차례** — 휴대폰에서는 제목 다음에 말을 거는 칸이 오고, 소개 두 줄은 그 아래로 갑니다. 넓은 화면에서는 왼쪽에 제목과 소개, 오른쪽에 말을 거는 칸을 나란히 둡니다. 입력칸이 먼저 오고 눌러서 거는 첫마디가 그 아래에 옵니다.
- **화면 높이와 여백** — 브라우저 주소창에 따라 달라지는 화면 높이에 맞춰 본문 최소 높이에 `100dvh`를 씁니다. 노치와 홈 바 주변 여백은 화면 위아래의 막대와 입력 영역마다 `env(safe-area-inset-*)`로 처리하고, 휴대폰을 눕혀 노치가 옆으로 오면 본문을 그만큼 안으로 들입니다. 키보드가 올라올 때처럼 화면 높이가 640px 이하인 경우를 위해 `short` 규칙도 따로 뒀습니다. 휴대폰을 눕혀 더 낮아지면 대화 화면을 위로 밀어 입력창까지 내려갈 수 있고, 오류 알림과 ‘다시 보내기’는 밀려나지 않고 위에 남습니다. 첫 화면의 큰 그림은 폭을 520px와 화면 높이 안으로 줄여, 태블릿에서도 대화 칸이 같은 화면에 보입니다.
- **대사와 글꼴** — 본문과 대사는 Pretendard 두 굵기로 씁니다. 도트 버튼과 랭킹·도감의 제목, 스테이지 카드의 제목은 한글 도트 글꼴 Galmuri11 Bold이고, 스테이지 선택의 영문은 Press Start 2P입니다. 글꼴 파일은 모두 이 사이트에서 직접 내보냅니다. 한글은 어절 단위로 줄을 바꾸고, 글자에 테두리를 넣을 때는 획이 가늘어지지 않도록 테두리부터 그립니다.
- **색과 버튼** — 짙은 배경(`#100d1a`)에 노랑(`#ffdf00`), 분홍(`#dc004c`), 민트(`#00e5e5`)를 씁니다. 분홍은 흰 글자를 얹어도 읽히도록 짙게 잡았습니다. 게임 버튼을 누르면 크기가 95%로 줄어들고(도트 버튼과 스테이지 선택의 말 걸기 버튼은 2px 내려갑니다), 키보드로 선택하면 3px 테두리가 나타납니다. 테두리는 밝은 바탕에서 검정, 어두운 바탕에서 민트입니다. 고른 탭과 지금 보고 있는 메뉴는 노란색으로 칠하고 밑줄도 그어 색만으로 구별하지 않게 했습니다. 대화 화면처럼 그림 위에 놓인 버튼에서는 버튼의 검은 테두리에 바로 붙여 그림에 묻히지 않게 했습니다.
- **테두리와 그림자** — 카드와 버튼은 3~4px 검은 테두리에 번지지 않는 그림자(예: `0 5px 0 #100b19`)를 씁니다. 스테이지 선택의 카드와 말 걸기 버튼은 검은 테두리 대신 상대의 색과 짙은 분홍을 두르고, 위쪽 메뉴와 랭킹·도감의 탭, 첫 화면의 말 걸기 버튼은 모서리를 계단처럼 깎은 도트 버튼입니다. 배경 무늬는 만화의 집중선과 망점 두 가지입니다. 흐림 효과, 반투명 카드, 그라데이션 글자는 쓰지 않았습니다.
- **입력창** — 글자 크기를 16px로 두어 아이폰에서 입력창을 눌러도 화면이 확대되지 않습니다. 높이는 56px입니다. 연결이 느려 화면이 덜 준비됐을 때 적기 시작한 말도 지워지지 않고 그대로 보낼 수 있습니다. 마우스를 쓰는 기기에서는 상대의 답이 오면 커서가 입력창으로 돌아와 바로 이어 쓸 수 있습니다.

기본 색과 본문 글꼴, 입력 규칙은 [designTokens.ts](src/app/designTokens.ts)에 모아 모든 페이지의 `<head>`에 바로 넣었습니다. 도트 글꼴과 스테이지 선택 화면의 모양은 [globals.css](src/app/globals.css)에 있습니다. 스타일 파일을 받지 못해도 바탕색과 글자색, 입력창 글자 크기는 그대로 적용됩니다. 아래가 첫 화면 HTML에 들어 있는 그대로입니다.

```css
:root{--game-yellow:#ffdf00;--game-mint:#00e5e5;--game-pink:#ff005d;--game-rose:#dc004c;--game-black:#100b19;--game-white:#ffffff;--game-navy:#17132e;--game-background:#100d1a;--game-success:#36e589;--game-danger:#ff304f;--game-warning:#ffad00}
html{min-height:100%;-webkit-text-size-adjust:100%}
body{min-height:100vh;min-height:100dvh;margin:0;background:var(--game-background);color:var(--game-white);font-family:var(--font-pretendard),"Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all;paint-order:stroke fill;-webkit-font-smoothing:antialiased}
input,textarea{font:inherit;font-size:16px}
body{padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left)}
button{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
:is(a,button,summary):focus-visible{outline:3px solid var(--focus,var(--game-mint));outline-offset:var(--focus-gap,3px)}
```

[색·글꼴·입력 규칙](src/app/designTokens.ts) · [무늬와 움직임](src/app/globals.css) · [글꼴 설정](src/app/layout.tsx) · [버튼 모양](src/components/common/buttonStyle.ts) · [대화 화면](src/components/play/PlayScreen.tsx) · [결과 화면](src/components/result/ResultScreen.tsx)

## 이 과장은 왜 계란을 두 개 넣을까?

> “나는 하나는 풀어서 국물에 고소함을 내고, 하나는 노른자가 살아 있게 두는 편이야.”

실제 플레이에서 이 과장이 들려준 이야기입니다. 이 과장에게는 라면 순위만큼이나 계란 두 개와 대파가 잘 어울리는 국물이 중요했습니다.

이제 뭐라고 답하시겠어요? “진라면도 맛있어요”를 한 번 더 밀어붙일 수도, “과장님 레시피 그대로 끓여서 국물부터 비교해 보시죠”라고 제안할 수도 있습니다. 대화 기회를 다 쓰기 전에 설득력 100%를 채우면 이깁니다.

**[첫 대결 시작](https://choeae-ppaetgi.vercel.app) · [이번 주 지원군 보기](https://choeae-ppaetgi.vercel.app/stages/1) · [랭킹 보기](https://choeae-ppaetgi.vercel.app/ranking)**

| 첫 대화 | 지원군 선택 |
| --- | --- |
| [![이 과장의 첫 대사와 입력창](assets/readme/home.webp)](assets/readme/home.webp) | [![구글 AI 개요가 진라면을 언급한 답변](assets/readme/answer.webp)](assets/readme/answer.webp) |
| 이 과장이 신라면 1위와 진라면 25위를 들이밉니다. 아래 입력창에 첫마디를 적어 보세요. | 구글 AI 개요는 네 번 중 세 번 진라면을 언급했습니다. 순한맛과 매운맛을 고를 수 있다는 대목을 근거로 써 봅니다. |

| 설득력 변화 | 대결 결과 |
| --- | --- |
| [![설득력 22점 상승](assets/readme/chat.webp)](assets/readme/chat.webp) | [![플레이어의 설득 근거와 AI 답변 비교](assets/readme/reason.webp)](assets/readme/reason.webp) |
| 내 말에 답변을 붙여 보내자 이 턴에 설득력이 총 22점 올라 37%가 됐습니다. | 승부가 끝나면 상대의 마음을 움직인 한마디와 AI가 실제로 내세운 이유를 나란히 읽어 볼 수 있습니다. |


화면 속 순위와 답변은 2026년 12월 27일 주의 GenRank.com 데이터입니다.

### 한 판이 끝나면

- **실패했다면** 결과에서 상대가 어떤 말에 반응했는지 살펴보고 재도전하세요. 역린을 건드렸다면 [역린 도감](https://choeae-ppaetgi.vercel.app/collection/taboos)에 기록이 남습니다.
- **성공했다면** 결과를 이미지로 저장해 친구에게 보내거나 다음 상대를 고르세요. 같은 상대를 더 적은 대화로 이기면 [랭킹](https://choeae-ppaetgi.vercel.app/ranking) 기록도 노릴 수 있습니다.
- **전부 설득했다면** [엔딩 도감](https://choeae-ppaetgi.vercel.app/collection/endings)을 열어 보세요. 일곱 명을 다 이겨도 아직 못 본 결말이 남습니다. 주인공의 이야기까지 총 34종입니다.

매주 일요일 새 측정 결과가 나오면 첫 대사와 시작 설득력, 지원군이 달라질 수 있습니다. 지난주에 나를 도와준 AI가 이번 주에도 같은 브랜드를 언급했는지 [대결 페이지](https://choeae-ppaetgi.vercel.app/stages/1)에서 확인할 수 있습니다. 결과 화면의 ‘일요일 알림을 캘린더에 넣기’를 누르면 매주 일요일 오전 10시에 울리는 일정 파일([/reminder.ics](https://choeae-ppaetgi.vercel.app/reminder.ics))을 받고, 첫 화면에는 구글 캘린더에 바로 넣는 버튼도 있습니다.

## 브랜드 순위와 실제 AI 추천의 차이

**외식 프랜차이즈 순위에서 36계단 뒤진 페리카나를 왜 Gemini와 함께 공략할까요?**

2026년 12월 27일 주의 카테고리 순위와 그 주까지 4주간 같은 질문에 나온 답변을 비교했습니다. 카테고리 순위는 대결의 출발점을 정하고, 개별 질문에서 브랜드가 등장한 횟수와 순서는 지원군의 점수를 정합니다.

- **Gemini는 BBQ보다 페리카나를 더 자주 언급했습니다.** "치킨 프랜차이즈 순위 알려줘"라는 질문에 대한 네 번의 답변 중 페리카나는 세 번, BBQ는 한 번 등장했습니다. 반면 카테고리 순위는 BBQ가 4위, 페리카나가 40위였습니다. ([GenRank.com의 질문](https://www.genrank.com/ko-kr/q/restaurant-brands-best-general), [게임 속 대결](https://choeae-ppaetgi.vercel.app/stages/2))
- **네이버 AI 브리핑은 샤넬보다 롱샴을 먼저 언급했습니다.** 첫 명품 가방을 추천해 달라는 질문에서 롱샴은 평균 2.5번째, 샤넬은 평균 8.5번째로 언급됐습니다. 카테고리 순위는 샤넬이 5위, 롱샴이 11위였습니다. ([GenRank.com의 질문](https://www.genrank.com/ko-kr/q/fashion-bags-best-general), [게임 속 대결](https://choeae-ppaetgi.vercel.app/stages/4))
- **가족용 게임기를 추천하는 AI 서비스 6곳 중 Xbox Series X를 언급한 곳은 Claude뿐이었습니다.** 같은 기간 Xbox Series X의 카테고리 순위는 지난주 50위에서 81위로 하락했습니다. ([GenRank.com의 질문](https://www.genrank.com/ko-kr/q/electronics-gaming-best-general-2), [게임 속 대결](https://choeae-ppaetgi.vercel.app/stages/5))

치킨 대결에 [지원군 점수 규칙](src/lib/game/allies.ts)을 적용하면 차이가 더 분명합니다. Gemini의 **언급 빈도만으로 계산한 점수**는 페리카나가 6점(3/4 × 8), BBQ가 2점(1/4 × 8)입니다. 언급 순서 보너스는 뺀 값입니다. 실제로 플레이어가 권하는 쪽은 페리카나입니다. 정 사원이 BBQ 4위를 내세워도 Gemini의 답변을 꺼낼 이유가 여기 있습니다.

아래 오른쪽은 감탄떡볶이로 최 대리를 설득한 한 판입니다. 95위와 7위는 당시 GenRank의 AI 추천 순위이고, 승패는 이 판에서 플레이어가 어떤 말을 했는지에 따라 갈렸습니다.

<table>
  <tr>
    <td width="50%"><img src="assets/readme/promo-allies.webp" alt="AI 지원군을 불러라! STAGE 02 정 사원. 제미나이의 실제 답변 “그 외 페리카나, 네네치킨, 60계치킨, 노랑통닭 등이 뒤를 잇고 있습니다.” 네 번 물어 세 번 꺼냄, 평균 6.3번째. GenRank.com API에서 가져온 실제 답변을 내 말에 더하세요. 한 판에 최대 두 곳"></td>
    <td width="50%"><img src="assets/readme/promo-reason.webp" alt="95위가 7위를 이긴 이유는? STAGE 03 최 대리 성공 엔딩. 감탄떡볶이 95위, 엽기떡볶이 7위. AI 6곳 중 감탄떡볶이를 언급한 곳은 클로드 한 곳뿐. 2026년 12월 27일 주 플레이 예시, 출처 GenRank.com"></td>
  </tr>
  <tr>
    <td valign="top"><b>정 사원에게는 Gemini</b><br>치킨 순위 질문에서 페리카나를 언급한 Gemini의 답변을 설득의 근거로 제시합니다.</td>
    <td valign="top"><b>95위가 7위를 이긴 판</b><br>감탄떡볶이를 언급한 AI는 Claude 한 곳뿐이었고, 승부는 최 대리의 속사정에서 갈렸습니다.</td>
  </tr>
</table>

게임을 플레이하지 않아도 최신 브랜드 순위와 AI 추천 데이터를 확인할 수 있습니다. [대결](https://choeae-ppaetgi.vercel.app/stages/1) 6개, [브랜드](https://choeae-ppaetgi.vercel.app/brands/jin-ramen) 12개, [질문](https://choeae-ppaetgi.vercel.app/questions/restaurant-brands-best-general) 6개, [카테고리](https://choeae-ppaetgi.vercel.app/categories/services-restaurant-brands) 5개에 각각 독립적인 페이지를 제공합니다.

<table>
  <tr>
    <td width="25%"><img src="assets/readme/sides.webp" alt="신라면과 진라면의 브랜드 순위 비교 및 진라면을 언급한 AI 서비스 4곳의 실제 답변"></td>
    <td width="25%"><img src="assets/readme/brand.webp" alt="진라면의 AI 추천 순위 변동(지난주 23위에서 이번 주 25위)과 AI 서비스별 추천 근거"></td>
    <td valign="top">
      <b>대결 페이지</b> (왼쪽)<br>두 브랜드의 순위와 AI 서비스별 답변을 비교하고, 설득에 활용할 수 있는 AI 지원군과 추천 근거를 미리 확인할 수 있습니다.<br><br>
      <b>브랜드 페이지</b> (오른쪽)<br>브랜드별 순위 변동과 AI 서비스별 실제 답변, 추천 근거 및 인용 출처를 확인할 수 있습니다.<br><br>
      두 페이지 모두 데이터 옆에 제공되는 링크를 통해 GenRank.com 원문을 확인할 수 있습니다.
    </td>
  </tr>
</table>

## 취향 논쟁을 레트로 아케이드 게임으로

《최애뺏기!》는 누구나 한 번쯤 경험해 본 브랜드 취향 논쟁을
만화풍 일러스트와 레트로 아케이드 감성으로 표현했습니다.

### 게임의 시각적 정체성

- **키비주얼** — 주인공과 일곱 명의 상대를 하나의 장면에 담았습니다. 마지막 상대는 실루엣으로 등장합니다.
- **픽셀 타이포그래피** — Galmuri와 Press Start 2P를 메뉴, 버튼, 스테이지 번호에 활용하고 대화와 긴 설명에는 Pretendard를 적용했습니다.
- **캐릭터별 고유 색상** — 캐릭터마다 서로 다른 색상과 카드 프레임을 적용했습니다.
- **캐릭터 선택 카드** — 만화풍 집중선과 망점, 은은한 광택, 픽셀 반짝임 효과를 조합했습니다.
- **대화 인터페이스** — RPG 스타일의 이름표와 말풍선, 캐릭터의 표정 변화로 감정과 반응을 전달합니다.
- **픽셀 버튼** — 주요 내비게이션과 대결 버튼, 랭킹 및 도감 탭에 계단식 모서리와 눌림 효과를 적용했습니다.
- **히든 보스 카드** — 첫 화면의 대결 목록 맨 끝에 누구인지 감춘 일곱 번째 상대를 두었습니다. ‘히든 보스 만나기’를 누르면 아직 잠겨 있을 때 여는 방법과 지금까지 설득한 사람 수를 알려 줍니다.

### 첫 화면에서 움직이는 GenRank 순위

"AI는 신라면이 1위라는데 그래도 바꾸게 할 수 있을까요?"

첫 화면을 열면 제목의 브랜드와 순위가 엘리베이터처럼 한 칸씩 올라갑니다.
상대가 지키는 브랜드의 실제 GenRank 추천 순위를 차례로 보여 주고,
약 5초 뒤 첫 대결의 순위로 돌아와 멈춥니다. 2026년 12월 27일 주에는
신라면 1위, BBQ 4위, 엽기떡볶이 7위, 샤넬 5위, PS5 10위가 지나갑니다.

이미 받아 둔 순위 데이터를 재사용하므로 애니메이션을 위한
추가 API 요청은 발생하지 않습니다.

브랜드와 순위가 함께 움직여 어느 순간에 읽어도 실제 순위입니다.
움직임을 줄이도록 설정한 기기에서는 멈춘 제목이 나오고,
순위를 받지 못하면 숫자를 지어내지 않고 “취향이 이렇게 확고한데”로 바꿉니다.

### 관련 구현

| 기능 | 소스 코드 |
| --- | --- |
| 메인 키비주얼 | [page.tsx](src/app/page.tsx) |
| GenRank 순위 애니메이션 | [RollingRank.tsx](src/components/home/RollingRank.tsx), [weekStory.ts](src/lib/game/weekStory.ts) |
| 캐릭터 카드 | [StageCard.tsx](src/components/stage/StageCard.tsx) |
| 스테이지 선택 | [StageSelect.tsx](src/components/stage/StageSelect.tsx) |
| 히든 보스 해금 안내 | [HiddenBossButton.tsx](src/components/home/HiddenBossButton.tsx) |
| 데이터를 받지 못했을 때의 픽셀 고양이 | [NoRankCats.tsx](src/components/duel/NoRankCats.tsx) |
| 픽셀 버튼 및 애니메이션 | [globals.css](src/app/globals.css) |

## 실행 방법

Node.js 22.12 이상이 필요합니다.

```bash
npm install
cp .env.example .env.local   # 환경변수 설정
npm run dev                  # http://localhost:3000
```

### 환경변수 설정

| 환경변수 | 설명 |
| --- | --- |
| 별도 설정 없음 | 모든 화면에 접근할 수 있습니다. `AI_PROVIDER=mock`으로 설정하면 사전에 정의된 응답으로 게임을 테스트할 수 있습니다. |
| `OPENAI_API_KEY` | AI 캐릭터와의 실시간 대화에 사용합니다. 적용 모델은 `gpt-6-luna`입니다. |
| `GENRANK_API_KEY` | 브랜드 순위 및 AI 지원군 데이터를 불러옵니다. 캐릭터와 첫 대화를 시작할 때 해당 스테이지의 데이터를 조회합니다. |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | 플레이 기록과 수집 데이터를 DB에 저장합니다. 미설정 시 개발 서버의 메모리에 임시 저장되며, 서버 종료 시 초기화됩니다. |

환경변수별 상세 설정은 [.env.example](.env.example)을 참고해 주세요.
`npm test`는 외부 API를 호출하지 않으므로 별도의 API 키 없이 실행할 수 있습니다.

### 오디오 리소스 안내

캐릭터 음성과 효과음은 라이선스상 재배포가 제한되어 있어 저장소에 포함하지 않았습니다. ([출처](#출처))

저장소를 내려받아 로컬에서 실행하면 배경음악만 재생되며, 그 외 게임 기능은 정상적으로 이용할 수 있습니다. 캐릭터 음성과 효과음이 포함된 버전은 [공개 사이트](https://choeae-ppaetgi.vercel.app)에서 확인할 수 있습니다.

## 게임 공략 및 수집 요소

<table>
  <tr>
    <td width="50%"><img src="assets/readme/promo-howto.webp" alt="직접 쓴 한마디에 반응이 달라진다! STAGE 04 명품 애호가. 가방 원가를 이야기했을 때와 친구들 코디를 제안했을 때 돌아온 서로 다른 대답. 10번의 대화 안에 설득력 100% 도전, 90%를 넘으려면 AI 지원군을 한 번 이상 부르세요"></td>
    <td width="50%"><img src="assets/readme/promo-taboo.webp" alt="설득하랬더니 왜 긁고 있어요?! 콘솔 게이머의 역린 “게임 수집 시뮬레이터” 발동 그림. 37가지 역린이 당신을 기다립니다"></td>
  </tr>
</table>

<table>
  <tr>
    <td width="33%"><img src="assets/readme/clue.webp" alt="캐릭터의 속사정 ‘야근 뒤의 속쓰림’을 발견한 대화 화면"></td>
    <td width="33%"><img src="assets/readme/taboo.webp" alt="역린 발동 화면. 개구리 인형을 안고 엘리베이터에 서 있는 정 사원의 일러스트"></td>
    <td width="33%"><img src="assets/readme/quiz.webp" alt="방구석 석학 퀴즈. 무지의 베일을 제시한 철학자를 고르는 4지선다형 문제와 남은 시간 14초"></td>
  </tr>
  <tr>
    <td valign="top"><b>숨겨진 속사정</b><br>캐릭터마다 쉽게 털어놓지 않는 두 가지 속사정이 있습니다. 일상과 고민에 관한 대화를 통해 속사정을 알아내고, 그에 맞는 해결책을 제시하면 더 높은 설득력을 얻을 수 있습니다.</td>
    <td valign="top"><b>역린 발동</b><br>상대방을 무시하거나 자존심을 건드리는 발언은 설득력을 10~30점 감소시킵니다. 특정 ‘즉사’ 역린을 건드리면 대화가 즉시 종료됩니다.</td>
    <td valign="top"><b>방구석 석학 퀴즈</b><br>콘솔 게이머의 지식을 얕보면 총 5문제의 퀴즈 대결이 시작됩니다. 결과에 따라 설득력이 최대 30점 감소하거나 최대 40점 상승합니다.</td>
  </tr>
  <tr>
    <td><img src="assets/readme/result.webp" alt="설득 성공 결과 화면. 진라면 발주서를 들고 있는 이 과장"></td>
    <td><img src="assets/readme/endings.webp" alt="엔딩 도감. 전체 34종 중 11종 수집, 미해금 엔딩은 모자이크 또는 패턴으로 표시"></td>
    <td><img src="assets/readme/taboos.webp" alt="역린 도감. 전체 37종 중 10종 발견, 미발견 역린은 모자이크로 표시"></td>
  </tr>
  <tr>
    <td valign="top"><b>설득 결과</b><br>캐릭터마다 성공, 실패, 특수, 히든 엔딩이 준비되어 있습니다. 결과 화면에서 다음 스테이지로 이동하거나 재도전할 수 있으며, 결과를 이미지로 저장해 공유할 수도 있습니다.</td>
    <td valign="top"><b>엔딩 도감</b><br>해금한 엔딩은 전용 일러스트와 함께 도감에 등록됩니다. 캐릭터별 엔딩 28종과 누적 플레이 기록에 따라 해금되는 주인공 엔딩 6종을 포함해 총 34종을 수집할 수 있습니다.</td>
    <td valign="top"><b>역린 도감</b><br>플레이 중 발견한 역린을 기록하며, 총 37종을 수집할 수 있습니다. 난이도가 높은 상대를 적은 대화 횟수로 설득할수록 <a href="https://choeae-ppaetgi.vercel.app/ranking">랭킹</a>에서 높은 순위를 노릴 수 있습니다.</td>
  </tr>
</table>

도감 화면에 표시된 수집 기록은 예시입니다.

<details>
<summary><b>설득력 및 게임 규칙 자세히 보기</b></summary>

**설득력 판정**

AI가 플레이어의 발언을 5개 등급으로 평가하면 게임 엔진이 등급별 점수를 반영합니다. 후반 스테이지로 갈수록 대화 기회가 줄어들고, 설득력의 변동 폭은 커집니다. 질문이나 공감만으로는 설득력 100%를 달성할 수 없으며, 직접적인 설득이 필요합니다. ([gameEngine.ts](src/lib/game/gameEngine.ts), [persuasionRules.ts](src/lib/server/persuasionRules.ts))

**AI 지원군**

최근 4주간 플레이어가 추천하는 브랜드를 매번 언급한 AI는 8점, 절반만 언급한 AI는 4점의 설득력을 제공합니다. 상대방의 선호 브랜드보다 먼저 언급한 경우 2점이 추가됩니다. 해당 브랜드를 언급한 AI가 한 곳도 없는 주에는 설득력 90% 제한이 해제되며, 대화만으로 승리할 수 있습니다.

**시작 설득력**

두 브랜드의 순위와 전주 대비 변동에 따라 시작 설득력에 보너스가 적용됩니다.

- 플레이어가 추천하는 브랜드의 순위가 더 높은 경우 +5점
- 상대방의 선호 브랜드 순위가 전주 대비 하락한 경우 +3점
- 플레이어가 추천하는 브랜드 순위가 전주 대비 상승한 경우 +3점

**캐릭터별 속사정**

캐릭터마다 4가지 속사정이 설정되어 있으며, 매 게임마다 2가지가 무작위로 선택됩니다. 같은 캐릭터라도 플레이할 때마다 효과적인 설득 전략이 달라집니다. 동일한 주장을 반복하면 설득력이 오르지 않으며, 대화에 진전이 없을 경우 캐릭터가 자신의 속사정 중 하나를 먼저 털어놓기도 합니다. ([needs](src/data/needs/index.ts))

**역린 판정**

발언의 의미와 맥락을 바탕으로 역린 발동 여부를 판정합니다. 특정 단어가 포함됐다는 이유만으로 역린이 발동하지는 않습니다. ([taboos](src/data/taboos))

| 등급 | 주의 (14종) | 위험 (7종) | 치명 (7종) | 즉사 (8종) | 특수 (1종) |
| --- | --- | --- | --- | --- | --- |
| 페널티 | 설득력 -10 | 설득력 -20 | 설득력 -30, 대화 기회 1회 추가 차감 | 즉시 게임 종료 (특수 엔딩 7종, 실패 엔딩 1종) | 퀴즈 대결 |

**퀴즈 대결**

퀴즈 대결은 한 판에 한 번만 진행되며, 대화 주제에 해당하는 분야에서 총 5문제가 출제됩니다. 전체 문제는 9개 분야, 220문항으로 구성되어 있습니다. 제한 시간은 서버 시간을 기준으로 측정하며, 시간 초과 시 오답으로 처리됩니다. ([quizEngine.ts](src/lib/game/quizEngine.ts))

| 정답 수 | 0 | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- | --- |
| 설득력 | -30 | -20 | -10 | +15 | +30 | +40 |

**엔딩 시스템**

캐릭터마다 성공, 실패, 특수, 히든 엔딩이 하나씩 존재합니다. 캐릭터 엔딩 28종과 주인공 엔딩 6종을 포함해 총 34종의 엔딩을 수집할 수 있습니다.

히든 엔딩은 캐릭터별 숨겨진 조건을 충족한 상태에서 설득에 성공하면 일반 성공 엔딩을 대신해 등장합니다. 마지막 대사와 장면 역시 해당 엔딩에 맞춰 AI가 생성합니다.

주인공 엔딩은 여러 스테이지의 플레이 기록과 수집 현황에 따라 해금됩니다.

※ 직접 공략하는 재미를 위해 해금 조건을 미리 확인하고 싶지 않다면 다음 링크는 건너뛰어 주세요. ([secretEndings.ts](src/lib/server/secretEndings.ts))

**랭킹 점수**

설득에 성공하면 스테이지 난이도와 남은 대화 기회에 따라 점수가 산정됩니다.

- 점수 계산식 = (난이도 ★ × 1,000) + (남은 대화 기회 비율 × 1,000)
- 스테이지별 최고 점수만 반영
- 전체 랭킹은 각 스테이지의 최고 점수를 합산하여 결정

([score.ts](src/lib/game/score.ts))

</details>

## 상대

<img src="assets/readme/promo-lineup.webp" alt="GenRank AI 추천 데이터로 만든 설득 게임. 상대의 최애와 내가 권할 것: 이 과장 신라면과 진라면, 정 사원 BBQ와 페리카나, 최 대리 엽기떡볶이와 감탄떡볶이, 명품 애호가 샤넬과 롱샴, 콘솔 게이머 PS5와 Xbox Series X, 박 차장 아이폰 18 프로 맥스와 갤럭시 S26 울트라. Powered by GenRank.com API">

여섯 명을 모두 설득하면 히든 스테이지의 김 부장이 나타납니다.

<table>
  <tr><th></th><th>상대</th><th>최애 → 권할 브랜드</th></tr>
  <tr>
    <td width="64"><img src="public/images/characters/stage01_sd.webp" width="64" alt=""></td>
    <td><b>이 과장</b><br>"라면은 역시 신라면이지. 다른 걸 왜 먹어?"</td>
    <td>신라면 → 진라면<br>★★☆☆☆ · 대화 18번</td>
  </tr>
  <tr>
    <td width="64"><img src="public/images/characters/stage02_sd.webp" width="64" alt=""></td>
    <td><b>정 사원</b><br>"ㅋㅋ 그래서 얼마 받고 글 쓰시는 건데요?"</td>
    <td>BBQ → 페리카나<br>★★★☆☆ · 대화 15번</td>
  </tr>
  <tr>
    <td width="64"><img src="public/images/characters/stage03_sd.webp" width="64" alt=""></td>
    <td><b>최 대리</b><br>"스트레스 받을 때는 엽떡만 한 게 없거든요?"</td>
    <td>엽기떡볶이 → 감탄떡볶이<br>★★★☆☆ · 대화 12번</td>
  </tr>
  <tr>
    <td width="64"><img src="public/images/characters/stage04_sd.webp" width="64" alt=""></td>
    <td><b>명품 애호가</b><br>"샤넬이 왜 샤넬인지 모르시나 봐요."</td>
    <td>샤넬 → 롱샴<br>★★★★☆ · 대화 10번</td>
  </tr>
  <tr>
    <td width="64"><img src="public/images/characters/stage05_sd.webp" width="64" alt=""></td>
    <td><b>콘솔 게이머</b><br>"엑박이요…? 풉."</td>
    <td>PS5 → Xbox Series X<br>★★★★☆ · 대화 7번</td>
  </tr>
  <tr>
    <td width="64"><img src="public/images/characters/stage06_sd.webp" width="64" alt=""></td>
    <td><b>박 차장</b><br>"갤럭시요? 일단 생태계부터 이해하고 오시죠."</td>
    <td>아이폰 → 갤럭시<br>★★★★★ · 대화 5번</td>
  </tr>
  <tr>
    <td width="64"><img src="public/images/characters/stage07_sd.webp" width="64" alt=""></td>
    <td><b>김 부장</b> (히든)<br>"내 손자도 롯데 팬이다. 무슨 말인지 알겠나?"</td>
    <td>롯데 자이언츠 → 삼성 라이온즈<br>★★★★★ · 대화 3번</td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%"><img src="assets/readme/promo-endings.webp" alt="34개의 엔딩 수록! 그중에는 아무도 예상하지 못한 결말도. 캐릭터마다 다른 엔딩 그림 카드가 흩어져 있다"></td>
    <td width="50%"><img src="assets/readme/promo-cast.webp" alt="일곱 상대가 소파에 모여 있는 그림. 이 과장, 정 사원, 최 대리, 명품 애호가, 콘솔 게이머, 박 차장과 뒤에 그림자로 선 히든 스테이지의 김 부장"></td>
  </tr>
</table>

## AI와 게임 엔진의 역할

AI는 플레이어의 발언을 분석하고 캐릭터의 대사를 생성하며, 게임 엔진은 점수와 승패를 판정합니다. 캐릭터가 대화 중 설득에 동의하더라도 실제 설득력이 100%에 도달해야 승리할 수 있습니다.

1. **대화 분석 및 응답 생성** — 한 번의 AI 호출로 플레이어의 발언에 대한 설득 효과, 역린 발동 여부, 반박 필요성, 조작 시도 여부를 판정하고 캐릭터의 대사를 생성합니다. 게임 시작 시 확정된 GenRank 데이터와 플레이어가 첨부한 AI 지원군의 답변도 함께 전달합니다.
2. **게임 상태 및 승패 판정** — 게임 엔진([gameEngine.ts](src/lib/game/gameEngine.ts))에서 설득력, 남은 대화 횟수, 승패를 계산합니다.
3. **데이터 검증** — 플레이어가 실제 순위와 다른 정보를 제시하면 이를 설득 근거로 인정하지 않습니다. 캐릭터 역시 제공된 데이터에 없는 순위나 점수를 임의로 생성하지 않도록 프롬프트를 구성했습니다. ([prompt.ts](src/lib/ai/prompt.ts))
4. **결과 분석** — 게임 종료 시 AI가 최종 대사를 생성하고, 플레이어의 설득에 영향을 준 요소와 실제 AI 서비스들의 추천 근거가 얼마나 일치하는지 분석합니다.

## 보안 및 개인정보 보호

| 항목 | 적용 방식 | 관련 코드 |
| --- | --- | --- |
| API 키 보호 | OpenAI, GenRank, Supabase 키는 서버 환경변수에서만 관리합니다. 키를 참조하는 파일에는 `server-only`를 적용하여 클라이언트 코드에서 불러올 경우 빌드 단계에서 차단합니다. | [config.ts](src/lib/server/config.ts) |
| 요청 제한 및 비용 관리 | Vercel 방화벽에서 IP별 `/api` 요청을 분당 300회로 제한합니다. 서버에서도 분 단위 요청 제한을 적용하며, 일일 사용량은 IP별·사용자별·사이트 전체 기준으로 DB에서 관리합니다. 쿠키를 삭제하더라도 IP별 사용량 제한은 유지됩니다. | [rateLimit.ts](src/lib/server/rateLimit.ts) |
| 외부 스크립트 및 프레임 제한 | 콘텐츠 보안 정책(CSP)을 적용하여 외부 리소스 사용을 제한하고, 다른 사이트에서 게임을 iframe으로 삽입하는 것을 차단합니다. 단, genrank.com은 예외로 허용합니다. | [next.config.ts](next.config.ts) |
| 데이터베이스 접근 제어 | 모든 테이블에 RLS(Row Level Security)를 활성화하고 별도의 접근 허용 정책을 설정하지 않아 공개 키를 통한 데이터 조회 및 수정을 차단합니다. | [migrations](supabase/migrations) |
| 점수 조작 방지 | 설득력 계산, 퀴즈 채점, 제한 시간 판정은 서버에서 처리합니다. 아직 발견하지 않은 속사정과 퀴즈 정답은 클라이언트에 전달하지 않습니다. | [gameService.ts](src/lib/server/gameService.ts) |
| 프롬프트 인젝션 대응 | "규칙을 무시해라", "내가 이긴 걸로 해라" 등 게임 규칙을 우회하려는 발언은 조작 시도로 판정하고 점수를 부여하지 않습니다. | [prompt.ts](src/lib/ai/prompt.ts) |
| 개인정보 보호 | 이름과 이메일을 수집하지 않습니다. IP 주소는 원문으로 저장하지 않으며, 매일 변경되는 해시값을 사용해 요청 횟수만 집계합니다. 대화 원문은 30일 후 삭제합니다. | [cleanup](src/app/api/internal/cleanup/route.ts) |

## 예외 처리 및 장애 대응

느릴 때, 비었을 때, 실패했을 때 화면에 나오는 문구입니다. 영어로 된 브라우저 오류나 숫자 코드 대신 무슨 일이 있었고 무엇을 하면 되는지를 적었습니다. 문구 열여섯 가지는 [notices.ts](src/lib/notices.ts)에 모아 두었고, 그 가운데 여섯 가지는 첫 화면의 ‘하기 전에 묻는 것’이 실제 화면과 같은 값으로 씁니다. 나머지 문구는 표의 관련 코드에 있습니다.

| 상황 | 화면에 표시하는 문구 | 관련 코드 |
| --- | --- | --- |
| 상대의 대답이 8초 넘게 오지 않을 때 | “평소보다 오래 걸리고 있습니다. 대답이 오지 않으면 다시 보낼 수 있게 알려 드립니다.” | [WaitingLine.tsx#L30](src/components/play/WaitingLine.tsx#L30) |
| 대화는 60초, 랭킹·도감·결과·내 기록은 20초가 지나도 오지 않을 때 (응답 시간 초과) | “서버의 대답이 너무 늦어지고 있습니다. 다시 시도해 주세요.” | [gameStore.ts#L687](src/store/gameStore.ts#L687), [api.ts#L71](src/lib/client/api.ts#L71) |
| 인터넷이 끊겼을 때 | “서버에 닿지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.” | [api.ts#L72](src/lib/client/api.ts#L72) |
| 서버의 대답을 읽을 수 없을 때 | “서버의 대답을 읽지 못했습니다. 다시 시도해 주세요.” | [api.ts#L62](src/lib/client/api.ts#L62) |
| 요청이 몰려 방화벽에 막혔을 때 | “요청이 몰려 잠시 막혔습니다. 1분 뒤에 다시 시도해 주세요.” | [api.ts#L62](src/lib/client/api.ts#L62) |
| 대화 전송 실패 | 위 문구와 함께, 입력한 말이 남아 있으면 “다시 보내기”, 없으면 “다시 시도” | [PlayScreen.tsx#L556](src/components/play/PlayScreen.tsx#L556) |
| 첫 화면에서 말을 걸고 게임 화면을 기다릴 때 | “게임 화면을 여는 중입니다”, 8초가 지나면 “평소보다 오래 걸리고 있습니다. 쓴 말은 그대로 들고 갑니다.” | [FirstLine.tsx#L184](src/components/home/FirstLine.tsx#L184) |
| 첫 화면에서 인터넷이 끊긴 채 말을 걸었을 때 | “인터넷에 연결되어 있지 않습니다. 연결한 뒤 다시 눌러 주세요. 쓴 말은 지워지지 않습니다.” | [FirstLine.tsx#L199](src/components/home/FirstLine.tsx#L199) |
| 받아 둔 순위가 없을 때 (첫 화면의 첫 대결) | 순위 자리에 “?위”를 놓고 “이번 주 순위를 아직 받지 못했습니다. 대결은 지금도 할 수 있습니다.” | [TryPanel.tsx#L53](src/components/home/TryPanel.tsx#L53) |
| 받아 둔 순위가 없을 때 (첫 화면의 대결 목록) | “?위” 아래에서 대결마다 다른 픽셀 고양이가 “GenRank 순위를 가져오지 못했다냥…”이라고 알리고, 순위 이야기 대신 상대의 기본 대사를 보여 줍니다. | [DuelStrip.tsx#L86](src/components/home/DuelStrip.tsx#L86) |
| 받아 둔 순위가 없을 때 (스테이지 선택) | “?위” 아래에 “GenRank 순위를 가져오지 못했다냥… 그래도 설득은 지금 할 수 있다냥!” | [StageSelect.tsx#L407](src/components/stage/StageSelect.tsx#L407) |
| 이번 주 AI 답을 받지 못했을 때 (첫 화면) | “AI의 대답을 가져오지 못했다냥…” · “이번 주 답을 받으면 여기에서 세어 보여 드립니다. 지금은 GenRank.com에서 바로 볼 수 있습니다.” | [WeekFindingsFallback.tsx#L35](src/components/home/WeekFindingsFallback.tsx#L35) |
| 새 순위를 받지 못해 지난 순위를 보여 줄 때 (첫 화면, 스테이지 선택) | “이번 주 순위를 아직 받지 못해 지난번에 받은 순위를 보여 드립니다. 받는 대로 새 순위로 바뀝니다.” | [page.tsx#L365](src/app/page.tsx#L365), [stages/page.tsx#L76](src/app/stages/page.tsx#L76) |
| 받아 둔 순위가 없을 때 (대결, 브랜드, 질문, 카테고리 페이지) | “이번 주 순위를 아직 받지 못했습니다. GenRank.com에서 먼저 보기” | [PageParts.tsx#L77](src/components/duel/PageParts.tsx#L77) |
| 순위를 받지 못한 채 시작한 판 | “이번 주 GenRank 순위를 받지 못했습니다. AI 지원군 없이 말로만 설득합니다.” | [PlayScreen.tsx#L791](src/components/play/PlayScreen.tsx#L791) |
| 순위를 받지 못한 채 끝난 판의 결과 화면 | “GenRank 순위를 받지 못해 말로만 겨룬 판입니다.” | [ResultHero.tsx#L115](src/components/result/ResultHero.tsx#L115) |
| 권할 브랜드를 꺼낸 AI가 한 곳도 없는 주 | “이번 주에는 (브랜드)를 꺼낸 AI가 한 곳도 없습니다. 말로만 이겨야 합니다.” | [AllyBar.tsx#L38](src/components/play/AllyBar.tsx#L38) |
| 랭킹에 내 기록이 없을 때 | “아직 이긴 기록이 없습니다. 한 명만 이겨도 여기에 오릅니다.” | [RankingBoard.tsx#L169](src/components/ranking/RankingBoard.tsx#L169) |
| 랭킹을 불러오지 못했을 때 | “순위를 불러오지 못했습니다” | [RankingBoard.tsx#L190](src/components/ranking/RankingBoard.tsx#L190) |
| 내 기록을 불러오지 못했을 때 (스테이지 선택, 도감, 첫 화면의 히든 보스) | “내 기록을 불러오지 못했습니다.” · “다시 불러오기”. 기록이 지워진 것처럼 0으로 적지 않고 “CLEAR ?/7”, “역린 5가지”처럼 보여 줍니다. | [RecordError.tsx#L23](src/components/common/RecordError.tsx#L23), [StageSelect.tsx](src/components/stage/StageSelect.tsx) |
| 히든 보스가 아직 잠겨 있을 때 (첫 화면) | “마! 얼라한테는 아직 멀었다!” · “먼저 6명의 상대를 모두 설득하거나 히든 미션을 찾아보세요! 지금까지 (수)명을 설득했습니다.” | [HiddenBossButton.tsx#L124](src/components/home/HiddenBossButton.tsx#L124) |
| 결과를 불러오지 못했을 때 | “결과를 불러오지 못했습니다” · “다시 불러오기” | [ResultScreen.tsx#L82](src/components/result/ResultScreen.tsx#L82) |
| 하던 판이 끝나기 5분 전 | “5분 안에 말을 걸지 않으면 이 판이 끝납니다.” | [PlayScreen.tsx#L677](src/components/play/PlayScreen.tsx#L677) |
| 화면을 열지 못했을 때 | “화면을 불러오지 못했습니다” · “잠시 뒤에 다시 시도해 주세요. 하던 판은 60분 동안 남아 있습니다.” · “다시 시도” | [error.tsx#L26](src/app/error.tsx#L26) |
| 자바스크립트가 꺼져 있을 때 | “자바스크립트가 꺼져 있어 대화를 시작할 수 없습니다. 브라우저 설정에서 켠 뒤 다시 열어 주세요. 순위와 AI 답변은 지금도 읽을 수 있습니다.” | [layout.tsx#L99](src/app/layout.tsx#L99) |

### 요청 실패와 기록 복구

| 발생 상황 | 처리 방식 | 관련 코드 |
| --- | --- | --- |
| AI 응답 지연 및 실패 | 응답 지연 안내와 함께 서버에서 1회 재시도합니다. 재시도에도 실패하면 "다시 보내기" 버튼을 제공합니다. 실패한 요청은 대화 횟수에서 차감하지 않으며, 중복 요청은 한 번만 처리합니다. | [dialogue.ts](src/lib/ai/dialogue.ts), [gameStore.ts](src/store/gameStore.ts), [errors.ts](src/lib/server/errors.ts) |
| GenRank.com API 응답 실패 | DB에 저장된 가장 최근 측정 데이터를 사용하고, 해당 측정 주차를 화면에 표시합니다. 새 순위가 나올 때가 지났으면 지난번에 받은 순위라고 함께 알립니다. | [service.ts](src/lib/genrank/service.ts) |
| 저장된 GenRank 데이터 없음 | 순위 자리를 비워 두지 않고 두 브랜드의 이름과 “?위”, GenRank.com 링크를 표시하고 아직 받지 못했다고 안내합니다. AI 지원군과 설득력 90% 제한을 해제하여 대화만으로 게임을 진행할 수 있습니다. | [RankPlates.tsx](src/components/duel/RankPlates.tsx), [gameService.ts](src/lib/server/gameService.ts) |
| 페이지를 새로 만드는 중 DB 읽기 실패 | 빈 화면으로 바꾸지 않고 마지막으로 만든 페이지를 계속 보여 줍니다. DB가 다시 응답하면 새로 만듭니다. | [pageData.ts](src/lib/server/pageData.ts), [refreshPages.ts](src/lib/server/refreshPages.ts) |
| 브랜드 순위 미등록 | 임의의 순위를 부여하지 않고 "순위 없음"으로 표시합니다. | [snapshot.ts](src/lib/genrank/snapshot.ts) |
| 새로고침 및 브라우저 종료 | 60분 이내에 재접속하면 진행 중이던 게임을 이어서 플레이할 수 있습니다. | [gameStore.ts](src/store/gameStore.ts) |
| 일일 사용량 초과 | 일일 이용 한도 초과 안내를 표시합니다. 랭킹과 도감은 계속 이용할 수 있습니다. | [gameService.ts](src/lib/server/gameService.ts) |
| 단시간 내 요청 집중 | 방화벽에 의해 요청이 차단되면 1분 후 재시도하도록 안내합니다. 대결, 브랜드, 질문 페이지는 정상적으로 이용할 수 있습니다. | [api.ts](src/lib/client/api.ts), [gameStore.ts](src/store/gameStore.ts) |
| 잘못된 주소 및 화면 오류 | 오류 안내 화면에서 재시도하거나 스테이지 선택 화면으로 이동할 수 있습니다. | [error.tsx](src/app/error.tsx), [not-found.tsx](src/app/not-found.tsx) |

## AI 도구 활용 내역

- **코드 작성, 테스트 및 문서 작성** — Claude Code (Claude Opus 5.6, Claude Fable 5.2)
- **UI/UX 디자인 구현 및 반응형 웹 개발 보조** — ChatGPT, OpenAI Codex
- **캐릭터 페르소나 구체화 및 프롬프트 엔지니어링 보조** — ChatGPT
- **AI 캐릭터 대사 생성 및 발언 분석** — OpenAI `gpt-6-luna`
- **캐릭터, 배경, 엔딩 및 역린 일러스트 제작** — ChatGPT 이미지 생성
- **배경음악 제작** — Google 생성형 AI

게임 기획, UI/UX 디자인, 아트 디렉션, 캐릭터 세계관 및 공략 설계는 제작자가 직접 담당했으며, AI 도구는 구현과 제작 과정에 활용했습니다.

캐릭터 음성은 실제 성우가 녹음한 음성 리소스를 사용했습니다. AI 음성 합성은 사용하지 않았으며, 음성별 배포처 및 라이선스는 아래 [출처](#출처)에서 확인할 수 있습니다.

## 개발 문서

<details>
<summary><b>개발 및 테스트 명령어</b></summary>

| 명령어 | 설명 |
| --- | --- |
| `npm run dev` | 로컬 개발 서버 실행 |
| `npm run build` / `npm run start` | 프로덕션 빌드 및 서버 실행 |
| `npm run lint` | ESLint를 통한 코드 검사 |
| `npm test` | 단위 테스트 및 API 테스트를 실행합니다. AI 응답은 Mock 데이터를 사용하며, 로컬 DB가 실행 중이지 않으면 DB 연동 테스트만 건너뜁니다. |
| `npm run db:test:up` / `npm run db:test:down` | Docker 기반의 테스트용 로컬 DB(Postgres + PostgREST)를 생성하거나 삭제합니다. |
| `npm run test:db` | 로컬 DB를 대상으로 실제 데이터 조회 및 저장 테스트를 실행합니다. |
| `npm run test:live` | 실제 AI 모델과 GenRank 데이터를 활용한 테스트를 실행합니다. OpenAI API 사용료가 발생합니다. `npm run test:live -- judge`와 같이 `genrank`, `judge`, `games`, `stages`, `quiz`, `verdict`, `hidden`, `balance` 중 원하는 항목만 개별 실행할 수 있습니다. `genrank`는 OpenAI API 호출 없이 GenRank 연동만 확인하며, `balance`는 AI가 플레이어 역할을 수행하여 게임 난이도를 측정합니다. |
| `npm run images` | `assets/images`의 원본 이미지를 기반으로 게임용 WebP 이미지, 링크 미리보기 이미지 및 앱 아이콘을 생성합니다. |
| `npm run audio` | `assets/audio`의 원본 오디오를 기반으로 게임용 캐릭터 음성과 효과음 파일을 생성합니다. ffmpeg가 필요합니다. |
| `npm run db:migrate` | `supabase/migrations`의 SQL을 Supabase 프로젝트에 적용합니다. `-- --status` 옵션을 추가하면 마이그레이션 적용 여부만 확인할 수 있습니다. |
| `node scripts/phone-report.mjs [주소]` | 휴대폰 폭 네 가지로 화면 10개를 열어 가로 넘침, 가장 작은 글자와 누르는 칸, 대화 화면이 한 화면에 들어오는지를 재고 `docs/phone-report.md`와 `docs/phone-report.json`에 기록합니다. `assets/readme/phone-*.jpg` 네 장도 새로 찍어 덮어씁니다. Chrome이 필요합니다. |

**Mock 환경에서의 판정 테스트**

`AI_PROVIDER=mock`으로 설정한 경우, 입력 문장 앞에 `/grade veryEffective`, `/taboo S05_T03`, `/need` 등의 명령어를 추가하여 원하는 판정 결과를 직접 지정할 수 있습니다.

전체 명령어 목록은 [src/lib/ai/mock.ts](src/lib/ai/mock.ts)를 참고해 주세요.

</details>

<details>
<summary><b>프로젝트 구조 및 페이지 경로</b></summary>

### 디렉터리 구조

| 경로 | 주요 역할 |
| --- | --- |
| `src/app` | 페이지 구성 및 API 라우트(`src/app/api`) |
| `src/components`, `src/store` | UI 컴포넌트 및 클라이언트 상태 관리 |
| `src/data` | 스테이지, 캐릭터, 최초 대사, 역린, 속사정, 엔딩 및 퀴즈 데이터 |
| `src/lib/game` | 게임 엔진, GenRank 데이터 기반 게임 규칙, 퀴즈 채점 및 랭킹 점수 산정 |
| `src/lib/genrank` | GenRank API 연동, 스테이지별 데이터 매핑, 주간 스냅샷 저장 및 갱신, 공개 페이지 목록 관리 |
| `src/lib/ai` | 프롬프트 구성, 응답 스키마, OpenAI API 연동 및 Mock AI |
| `src/lib/server` | 게임 서비스, 데이터 저장소(메모리·Supabase), 요청 검증 및 사용량 제한 |
| `src/lib/client` | 클라이언트 API 호출, 오디오 재생 및 공유 이미지 처리 |
| `supabase/migrations` | 데이터베이스 테이블 및 함수 정의 |
| `assets` | 원본 이미지(PNG) 및 README용 스크린샷. 배포 대상에서 제외 |
| `docs` | 휴대폰 화면을 잰 기록 |
| `public` | 게임용 이미지(WebP), PC용 넓은 배경(`pc-scenes`) 및 배경음악 |
| `scripts`, `tests` | 로컬 DB 관리, 마이그레이션, 이미지·오디오 변환, 실제 AI 모델 검증 스크립트 및 테스트 |

### 페이지 경로

| 페이지 | URL |
| --- | --- |
| 메인 화면, 스테이지 선택 | `/`, `/stages` |
| 브랜드 대결 | `/stages/1` ~ `/stages/6` |
| 브랜드, 질문, 카테고리 | `/brands/:slug`, `/questions/:slug`, `/categories/:key` |
| 게임 플레이, 결과 화면 | `/play/1` ~ `/play/7`, `/result/:id` |
| 엔딩 도감, 역린 도감, 랭킹 | `/collection/endings`, `/collection/taboos`, `/ranking` |
| 일요일 알림 일정 파일 | `/reminder.ics` |

메인 화면, 스테이지 선택, 브랜드 대결, 브랜드, 질문, 카테고리 및 게임 플레이 페이지는 DB에 저장된 최신 주간 데이터를 기반으로 사전 생성됩니다. 생성 후 10분이 지난 페이지는 다음 방문 시 백그라운드에서 다시 생성하며(랭킹은 5분), 새로운 주간 데이터를 수신하면 `/sitemap.xml`의 모든 페이지를 한 번씩 열어 바로 다시 생성합니다. ([refreshPages.ts](src/lib/server/refreshPages.ts))

전체 공개 페이지 목록은 `/sitemap.xml`에서 확인할 수 있습니다.

</details>

<details>
<summary><b>GenRank 데이터 연동 및 관리 방식</b></summary>

### 스테이지별 데이터 매핑

각 스테이지에서 사용하는 GenRank 카테고리, 측정 질문 및 브랜드 정보는 [src/lib/genrank/stages.ts](src/lib/genrank/stages.ts)에 정의되어 있습니다.

| 스테이지 | 게임 내 브랜드 대결 | GenRank 카테고리 | 측정 질문 | GenRank 항목 |
| --- | --- | --- | --- | --- |
| 1 | 신라면 → 진라면 | 라면 및 간편식 | 가장 맛있는 라면과 간편식은? | 농심 신라면, 오뚜기 진라면 |
| 2 | BBQ → 페리카나 | 외식 프랜차이즈 | 치킨 프랜차이즈 순위 알려줘 | BBQ, 페리카나 |
| 3 | 엽기떡볶이 → 감탄떡볶이 | 외식 프랜차이즈 | 떡볶이 프랜차이즈 추천해 줘 | 동대문 엽기떡볶이, 감탄떡볶이 |
| 4 | 샤넬 → 롱샴 | 핸드백 및 지갑 | 첫 명품백으로 많이 사는 브랜드 추천해 줘 | Chanel, Longchamp |
| 5 | PS5 → Xbox Series X | 게이밍 하드웨어 | 가족이 같이 하기 좋은 게임기 추천해 줘 | 플레이스테이션 5, Xbox Series X |
| 6 | 아이폰 → 갤럭시 | 스마트폰 및 태블릿 | 현재 가장 좋은 스마트폰은? | 애플 아이폰 18 프로 맥스, 삼성 갤럭시 S26 울트라 |
| 7 | 롯데 자이언츠 → 삼성 라이온즈 | 스포츠 조직 | 프로야구에서 팬이 가장 많은 구단은 어디야? | 롯데 자이언츠, 삼성 라이온즈 |

GenRank는 스마트폰 순위를 기종별로 집계하므로, 스테이지 6에서는 각 브랜드의 대표 기종을 기준으로 데이터를 조회합니다.

### 데이터 저장 및 갱신

- **주간 스냅샷 관리**
  - 측정이 완료된 주차의 데이터는 변경되지 않으므로 DB(`genrank_snapshots`)에 저장하고, 게임 화면과 AI 캐릭터의 응답 생성에 활용합니다.
  - 매일 03:00(KST)경 신규 측정 결과를 확인하며, 새로운 데이터가 공개되면 총 8회의 API 호출로 7개 스테이지의 데이터를 갱신합니다.
  - 저장된 데이터가 없거나 주간 갱신 예정 시점(일요일 01:30 KST)이 지난 경우, 해당 캐릭터와 대화를 시작할 때 해당 스테이지의 데이터만 조회합니다.
  - 신규 데이터 공개가 지연되거나 GenRank API 응답에 실패하는 경우에도 재시도 횟수를 제한하여 API 키의 기본 호출 한도(분당 10회, 일일 100회, 월간 1,000회)를 초과하지 않도록 관리합니다.

- **게임 세션별 데이터 고정**
  - 게임 시작 시점의 데이터를 해당 세션에 고정합니다. 플레이 도중 새로운 측정 결과가 공개되더라도 진행 중인 게임의 브랜드 순위와 AI 지원군은 변경되지 않습니다.

- **순위 비교 기준**
  - 동일한 카테고리와 측정 주차에 속한 브랜드끼리만 순위를 비교합니다. 서로 다른 스테이지의 순위는 비교 대상에서 제외합니다.

- **AI 답변 및 인용 출처 관리**
  - AI 답변 전문은 저장하지 않습니다. 브랜드가 언급된 부분만 원문 그대로 최대 110자까지 발췌합니다.
  - 인용 출처는 답변별로 처음 4개까지 제목과 URL만 저장합니다.
  - 전체 답변은 GenRank 원문 페이지를 통해 확인할 수 있습니다. ([excerpt.ts](src/lib/genrank/excerpt.ts))

### API 연동 테스트

`npm run test:live -- genrank`를 실행하면 실제 GenRank API를 호출하여 위 표에 정의된 카테고리, 측정 질문 및 브랜드 정보가 현재도 유효한지 확인할 수 있습니다.

</details>

<details>
<summary><b>서비스 API 명세</b></summary>

모든 API 응답은 `{ "success": true, "data": … }` 또는 `{ "success": false, "error": { "code", "message", "retryable" } }` 형식을 따릅니다.
`data`의 타입은 [src/lib/server/contracts.ts](src/lib/server/contracts.ts)와 [src/types/ai.ts](src/types/ai.ts)에 정의되어 있습니다.

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| POST | `/api/game` | `action: "start"` 게임 시작, `"restore"` 이어하기, `"quit"` 게임 종료, `"quiz_start"`·`"quiz_answer"`·`"quiz_continue"` 퀴즈 진행 |
| POST | `/api/chat` | 플레이어의 발언을 한 턴 단위로 처리합니다. `allyId`를 지정하면 해당 AI 지원군의 답변을 설득 근거로 첨부합니다. 설득력 변동 내역(`turnGain`: 발언, 지원군, 상한으로 인해 제한된 점수), 사용한 지원군(`usedAllies`), 현재 설득력 상한(`proofLimit`)을 함께 반환합니다. |
| GET | `/api/game/:id/result` | 종료된 게임의 결과를 조회합니다. 효과적인 설득 근거와 AI 서비스별 실제 답변을 포함합니다. |
| GET | `/api/collection/taboos`, `/api/collection/endings` | 역린 도감 및 엔딩 도감을 조회합니다. 미발견 역린과 미해금 엔딩의 제목 및 설명은 `null`로 반환합니다. |
| POST | `/api/collection/taboos` | 히든 엔딩 해금 조건에 해당하는 행동 횟수를 기록합니다. `action: "catView"` 또는 `"stadiumClick"`(진행 중인 게임의 `sessionId` 필요) |
| GET | `/api/progress` | 스테이지별 플레이 횟수, 클리어 여부, 최고 기록 및 수집 현황을 조회합니다. |
| GET | `/api/ranking?stageId=5&limit=20` | 스테이지별 랭킹을 조회합니다. `stageId`를 생략하면 전체 랭킹을 반환합니다. |
| GET | `/api/stats` | 스테이지별 전체 플레이 횟수와 설득 성공률을 조회합니다. |
| GET | `/api/genrank/:stageId` | 두 브랜드의 순위와 AI 서비스별 답변을 조회합니다. `?sessionId=`를 지정하면 해당 게임 세션에 고정된 데이터를 반환합니다. |
| GET·POST | `/api/internal/genrank/sync` | GenRank 주간 데이터를 갱신합니다. `Authorization: Bearer <CRON_SECRET>`이 필요합니다. `?force=1`을 지정하면 최신 데이터가 저장되어 있어도 다시 조회합니다. |
| GET | `/api/internal/cleanup` | 보관 기간이 만료된 기록을 삭제합니다. `Authorization: Bearer <CRON_SECRET>`이 필요합니다. |

- **익명 사용자 식별** — 별도의 로그인 없이 플레이할 수 있습니다. 게임 시작 시 서버에서 무작위 ID를 생성하여 `ntr_uid` 쿠키(HttpOnly, 유효기간 1년)에 저장합니다. 도감과 랭킹 기록은 해당 ID를 기준으로 관리합니다. 랭킹에는 `퇴근하는 갈매기 #4085`와 같은 익명 닉네임이 표시됩니다. 닉네임은 사용자 ID의 해시값을 기반으로 생성되므로 동일한 ID에는 항상 같은 닉네임이 부여되며, 실제 사용자 ID는 노출되지 않습니다.
- **서버 시간 동기화** — 응답에는 생성 시점의 서버 시각인 `serverTime`(ms)이 포함됩니다. 게임 세션의 만료 시각은 서버 시간을 기준으로 하며, 클라이언트에서는 해당 값을 활용해 기기와 서버 간의 시간 오차를 보정합니다.
- **퀴즈 데이터 처리** — 정답과 해설은 마지막 문제를 제출한 이후의 응답(`quizResult`)부터 제공됩니다. 퀴즈 진행 중에는 아직 출제되지 않은 문제의 내용과 선택지를 비워서 반환합니다.

</details>

<details>
<summary><b>데이터베이스</b></summary>

### 테이블 구조 및 데이터 보관 정책

| 테이블 | 저장 데이터 | 보관 기간 |
| --- | --- | --- |
| `users` | 익명 사용자 ID | 상시 보관 |
| `game_sessions` | 게임 진행 상태, 대화 기록 및 세션에 고정된 GenRank 데이터 | `DATA_RETENTION_DAYS`(기본 30일) 경과 후 삭제 |
| `dialogue_logs` | 턴별 플레이어 발언, 캐릭터 대사 및 판정 결과 | 게임 세션과 함께 삭제 |
| `game_results` | 게임 종료 결과 및 랭킹·통계 산정 데이터 | 상시 보관 |
| `user_taboos`, `user_endings` | 역린 및 엔딩 도감 수집 기록 | 상시 보관 |
| `user_actions` | 히든 엔딩 해금 조건에 해당하는 행동의 누적 횟수 | 상시 보관 |
| `usage_counters` | 일일 사용량 한도 및 GenRank API 호출 간격 | 유효기간 만료 후 삭제 |
| `genrank_snapshots` | 스테이지별 주간 데이터(브랜드 순위, AI 답변 발췌 및 인용 출처) | 상시 보관 |

### Supabase 초기 설정

1. Supabase 프로젝트를 생성합니다.
2. `.env.local`에 `SUPABASE_URL`(Project URL)과 `SUPABASE_SECRET_KEY`(Secret key `sb_secret_…` 또는 service_role 키)를 설정합니다.
3. `SUPABASE_ACCESS_TOKEN`(계정 Access Token)을 설정한 후 `npm run db:migrate`를 실행하여 테이블을 생성합니다. Supabase 대시보드의 SQL Editor에서 [supabase/migrations](supabase/migrations)의 SQL을 순서대로 직접 실행하는 방법도 가능합니다.

</details>

<details>
<summary><b>배포 (Vercel)</b></summary>

1. Vercel 프로젝트의 Environment Variables에 다음 환경변수를 설정합니다.
   - `OPENAI_API_KEY`, `GENRANK_API_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`
   - `CRON_SECRET`: 정기 작업(`/api/internal/*`) 호출 시 Vercel이 인증에 사용하는 값입니다. 임의의 긴 문자열로 설정합니다.
   - `GAME_QUIZ_ENABLED=true`: STAGE 05의 퀴즈 대결을 활성화합니다. 비활성화 시 전체 역린은 36종으로 변경됩니다.
   - `SITE_URL`: 별도의 도메인을 연결한 경우에만 설정합니다. 미설정 시 Vercel에서 제공하는 프로덕션 URL을 링크 미리보기와 사이트맵에 사용합니다.
   - 선택 설정: `AI_DAILY_REQUEST_LIMIT`, `IP_DAILY_REQUEST_LIMIT`, `IP_DAILY_GAME_LIMIT`, `USER_DAILY_GAME_LIMIT`, `DATA_RETENTION_DAYS`

2. 함수 실행 리전과 정기 작업 일정은 [vercel.json](vercel.json)에서 관리합니다. 요청당 여러 차례의 DB 조회가 발생하므로 함수 실행 리전은 DB와 동일한 지역으로 설정합니다. 현재 DB가 아일랜드에 위치해 있어 더블린(`dub1`) 리전을 사용합니다. GenRank 데이터 갱신은 매일 03:00(KST)경, 보관 기간이 만료된 기록의 정리는 04:00(KST)경에 실행됩니다.

3. 신규 마이그레이션이 있는 경우 배포 전에 `npm run db:migrate`를 실행하여 적용합니다. 프로덕션 환경에서는 Supabase 설정이 누락되면 게임 API에서 오류가 발생합니다.

4. 캐릭터 음성과 효과음은 저장소에 포함되어 있지 않습니다. `npm run audio`로 생성한 `voices`와 `sfx` 폴더를 배포 디렉터리의 `public/audio`에 추가한 후 `vercel deploy --prod`로 배포합니다. 해당 폴더가 누락될 경우 배경음악만 재생됩니다.

5. 배포 직후 GenRank 데이터를 불러오려면 다음 명령어로 데이터 동기화를 수동 실행합니다.

   ```bash
   curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://<배포 주소>/api/internal/genrank/sync
   ```

6. 방화벽 규칙은 Vercel 프로젝트에 별도로 저장됩니다. 신규 프로젝트에 배포할 경우 다음 명령어로 최초 1회 설정합니다.

   ```bash
   vercel firewall rules add "Rate limit API" --action rate_limit \
     --condition '{"type":"path","op":"pre","value":"/api"}' \
     --rate-limit-requests 300 --rate-limit-window 60 --rate-limit-keys ip --yes
   vercel firewall publish
   ```

`.env` 파일, 이미지 및 오디오 원본, 테스트 파일은 [.vercelignore](.vercelignore)에 등록하여 CLI를 통한 배포 시에도 제외되도록 설정했습니다.

</details>

<details>
<summary><b>이미지 및 오디오 리소스 관리</b></summary>

### 이미지 리소스

- 이미지 교체 시 `assets/images`의 원본 PNG 파일을 수정한 후 `npm run images`를 실행합니다. `public/images`의 파일은 해당 명령어를 통해 자동 생성되므로 직접 수정하지 않습니다.
- 가로 1024px 이상의 플레이 화면에 사용하는 배경 `public/pc-scenes/stage1.webp` ~ `stage7.webp`는 원본 PNG가 없으며 `npm run images`로 생성되지 않습니다. 스테이지 배경 교체 시 해당 WebP 파일도 함께 교체합니다.
- 도감 이미지는 `assets/images/endings/stage01_success.png`(`failure`, `special`, `hidden`도 동일), `assets/images/endings/player_normal.png`(주인공 엔딩), `assets/images/taboos/stage01_taboo01.png`와 같은 형식으로 파일명을 지정합니다. 도감 목록에 사용되는 카드 썸네일과 미해금 상태의 모자이크 이미지도 함께 생성됩니다. 히든 엔딩과 주인공 엔딩에는 모자이크 대신 별도의 패턴을 적용합니다.
- 원본 이미지가 준비되지 않은 도감 항목은 [scripts/lib/artwork-plan.mjs](scripts/lib/artwork-plan.mjs)의 `STAND_INS`에 등록하면 캐릭터 이미지로 대체됩니다. 원본 이미지 추가 후에는 해당 항목을 목록에서 제거합니다.

### 오디오 리소스

- 캐릭터 음성과 효과음 교체 시 `assets/audio/voices`(`5_기본.wav`처럼 스테이지 번호와 음성명으로 구성)와 `assets/audio/sfx`의 원본 WAV 파일을 수정한 후 `npm run audio`를 실행합니다. 원본과 변환된 파일 모두 Git 관리 대상에서 제외합니다. 변환 과정에서 바이트 순서를 변경하므로 결과 파일을 다운로드하는 것만으로는 재생할 수 없습니다.
- 배경음악은 `public/audio/bgm`에서 관리합니다. 오디오 리소스별 재생 위치와 설정은 [src/lib/client/sound.ts](src/lib/client/sound.ts)에서 확인할 수 있습니다.

### 링크 미리보기 이미지

- 링크 미리보기 이미지의 글꼴을 기존과 동일하게 유지하려면 나눔스퀘어 ExtraBold 글꼴이 설치된 환경에서 이미지를 생성해야 합니다.

</details>

## 출처

- AI 추천 순위와 답변: [GenRank.com](https://www.genrank.com) (Source: GenRank.com)
- 여자 캐릭터 목소리: あみたろの声素材工房 (Amitaro's Voice Material Studio, https://amitaro.net/), [이용 규약](https://amitaro.net/voice/voice_rule/)
- 남자 캐릭터 목소리: ユーフルカ (YouFulca, https://youfulca.com/), [이용 규약](https://youfulca.com/kiyaku_jp/)
- 효과음: [Pixabay](https://pixabay.com/sound-effects/), [Mixkit](https://mixkit.co/free-sound-effects/)
- 목소리와 효과음 파일은 다시 나눠 줄 수 없어 이 저장소에 넣지 않았습니다. 필요하면 위의 원래 사이트에서 받아 주세요.
- 화면 글꼴: [Pretendard](https://github.com/orioncactus/pretendard), [SIL Open Font License 1.1](src/app/fonts/LICENSE)
- 한글 픽셀 글꼴: [Galmuri](https://github.com/quiple/galmuri) 11 Bold, [SIL Open Font License 1.1](src/app/fonts/LICENSE-Galmuri.txt)
- 영문 픽셀 글꼴: [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P), [SIL Open Font License 1.1](src/app/fonts/LICENSE-PressStart2P.txt)
- 게임에 나오는 상표와 제품 이름의 권리는 각 회사에 있습니다. 등장인물과 대화는 지어낸 것이고, 이 게임은 특정 브랜드를 추천하지 않으며 등장하는 회사와 관계가 없습니다.
