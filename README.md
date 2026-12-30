<a href="https://choeae-ppaetgi.vercel.app"><img src="public/images/og/default.jpg" alt="최애뺏기! 말로 최애를 바꾸는 설득 게임. 상대는 GenRank.com 순위로 버팁니다. 일곱 캐릭터와 주인공이 모여 있는 그림"></a>

# 최애뺏기!

**취향 확고한 상대를 말로 설득해 최애 브랜드를 바꾸는 AI 대화 게임**입니다.
이기려면 이번 주에 AI 서비스들이 실제로 한 답변을 증거로 내밀어야 합니다. 그 답변과 순위는 [GenRank.com](https://www.genrank.com) API에서 매주 새로 받아 옵니다.

### 바로 하기: https://choeae-ppaetgi.vercel.app

가입이나 설치 없이 휴대폰과 PC 브라우저에서 열립니다. GenRank.com 개발·영상 공모전 2027 출품작입니다.

- **언제 여나요?** 라면이나 새 폰을 두고 친구와 뭐가 나은지 말다툼한 날, 그 자리에서 엽니다.
- **무엇을 하나요?** 20년째 신라면만 끓이는 이 과장에게 진라면을 권해 보세요. 하고 싶은 말을 그대로 적으면 AI 캐릭터가 그 말에 맞춰 대답합니다. 대화 18번 안에 설득력을 100%까지 올리면 이깁니다.
- **왜 다시 오나요?** 일요일마다 GenRank.com에 새 순위가 나오면 상대의 첫마디, 시작 설득력, 부를 수 있는 AI가 바뀝니다. 지난주에 이긴 상대도 이번 주에는 다른 판입니다.

<table>
  <tr>
    <td width="25%"><img src="assets/readme/home.webp" alt="첫 화면. 이 과장이 진라면 25위, 신라면 1위라는 순위를 들고 말을 걸고, 아래에 바로 답할 수 있는 입력 칸이 있다"></td>
    <td width="25%"><img src="assets/readme/answer.webp" alt="구글 AI 개요의 실제 답변. 진라면은 순한맛과 매운맛 선택지가 분명하다는 문장과 네 번 물어 세 번 꺼냈다는 기록"></td>
    <td width="25%"><img src="assets/readme/chat.webp" alt="대화 화면. 답변을 붙여 내민 말로 설득력이 22 올라 37%가 되었고, 이 과장이 그 답변을 인정한다"></td>
    <td width="25%"><img src="assets/readme/reason.webp" alt="결과 화면. 구글 AI 개요와 같은 이유로 이겼습니다. 내 말과 AI들의 실제 답변이 나란히 있다"></td>
  </tr>
  <tr>
    <td valign="top"><b>1. 열자마자 말을 겁니다</b><br>상대가 이번 주 순위를 들고 먼저 시비를 겁니다.</td>
    <td valign="top"><b>2. AI의 실제 답변을 봅니다</b><br>내가 권할 브랜드를 꺼낸 AI가 지원군입니다.</td>
    <td valign="top"><b>3. 증거로 내밉니다</b><br>내 말에 답변을 붙이면 설득력이 더 오릅니다.</td>
    <td valign="top"><b>4. 왜 이겼는지 봅니다</b><br>내 이유와 AI들이 든 이유를 견줘 봅니다.</td>
  </tr>
</table>

화면 속 순위와 답변은 2026년 12월 27일 주의 GenRank.com 데이터입니다.

## GenRank 데이터가 승패를 정합니다

GenRank.com은 여러 AI 서비스에 같은 질문을 매주 던지고, 답변에 어떤 브랜드가 얼마나 자주, 몇 번째로 나오는지 잽니다. 이 게임은 그 측정값을 규칙으로 씁니다.

| GenRank.com API | 받는 것 | 게임에서 하는 일 |
| --- | --- | --- |
| `GET /questions/results` | 측정 질문에 AI 서비스 여섯 곳이 한 답변과, 최근 4주 동안 두 브랜드를 꺼낸 횟수와 순서 | 내가 권할 브랜드를 꺼낸 AI가 **지원군**이 됩니다. 한 판에 두 곳까지 불러 그 답변을 내 말에 붙여 내밉니다. 자주 꺼냈을수록, 상대의 최애보다 먼저 꺼냈을수록 설득력이 많이 오릅니다. (한 번에 2~10) |
| 같은 응답 | 권할 브랜드를 꺼낸 AI가 있는지 | 지원군을 한 번도 부르지 않으면 설득력이 **90%에서 멈춥니다.** 말만으로는 이길 수 없습니다. |
| `GET /categories/{key}/rankings`<br>`GET /categories/{key}/history` | 두 브랜드의 이번 주와 지난주 순위 | 내 브랜드가 앞서 있거나 한 주 사이에 분위기가 기울었으면 앞선 채 시작합니다. (최대 +11) 상대의 첫마디도 순위에 따라 바뀝니다. |
| `GET /runs` | 측정이 끝난 가장 최근 주 | 새 주가 나오면 모든 대결의 조건과 화면을 새로 만듭니다. |

- 주소는 모두 `https://www.genrank.com/api/v2` 아래이고, 한국어 지수(`language=ko`)를 읽습니다. 호출은 [src/lib/genrank/client.ts](src/lib/genrank/client.ts), 규칙은 [src/lib/game/allies.ts](src/lib/game/allies.ts)에 있습니다.
- 서버만 부르고, 받은 값은 주마다 DB에 보관해 씁니다. 새 주가 나왔을 때만 다시 받아 옵니다. ([src/lib/genrank/service.ts](src/lib/genrank/service.ts))
- 순위, 횟수, 답변은 GenRank.com이 발표한 그대로 보여 주고, 곁에 측정한 주와 원래 페이지 링크를 붙입니다. **설득력 점수는 이 게임의 규칙이며 GenRank.com의 평가가 아닙니다.**

### 이번 주에 드러난 것

2026년 12월 27일 주 기준이고, 횟수는 최근 4주 동안 한 주에 한 번씩 물은 결과입니다. 전체 순위만 봐서는 보이지 않는 사실입니다.

- **제미나이는 BBQ보다 페리카나를 자주 꺼냈습니다.** "치킨 프랜차이즈 순위 알려줘"라고 네 번 물었더니 페리카나를 세 번, BBQ를 한 번 꺼냈습니다. 카테고리 순위는 BBQ 4위, 페리카나 40위입니다. ([GenRank.com의 질문](https://www.genrank.com/ko-kr/q/restaurant-brands-best-general), [게임 속 대결](https://choeae-ppaetgi.vercel.app/stages/2))
- **네이버 AI 브리핑은 샤넬보다 롱샴을 먼저 꺼냈습니다.** 첫 명품백을 물었을 때 롱샴은 평균 2.5번째, 샤넬은 평균 8.5번째였습니다. 카테고리 순위는 샤넬 5위, 롱샴 11위입니다. ([GenRank.com의 질문](https://www.genrank.com/ko-kr/q/fashion-bags-best-general), [게임 속 대결](https://choeae-ppaetgi.vercel.app/stages/4))
- **가족용 게임기를 물었을 때 Xbox Series X를 꺼낸 곳은 여섯 곳 가운데 클로드뿐입니다.** 카테고리 순위도 한 주 사이에 50위에서 81위로 내려갔습니다. ([GenRank.com의 질문](https://www.genrank.com/ko-kr/q/electronics-gaming-best-general-2), [게임 속 대결](https://choeae-ppaetgi.vercel.app/stages/5))

지금 주의 내용은 게임을 하지 않아도 볼 수 있습니다. [대결](https://choeae-ppaetgi.vercel.app/stages/1) 6개, [브랜드](https://choeae-ppaetgi.vercel.app/brands/jin-ramen) 12개, [질문](https://choeae-ppaetgi.vercel.app/questions/restaurant-brands-best-general) 6개, [카테고리](https://choeae-ppaetgi.vercel.app/categories/services-restaurant-brands) 5개마다 주소가 따로 있습니다.

<table>
  <tr>
    <td width="25%"><img src="assets/readme/sides.webp" alt="신라면 vs 진라면, AI들은 누구 편인가. 두 브랜드의 순위와 진라면을 꺼낸 AI 네 곳의 답변"></td>
    <td width="25%"><img src="assets/readme/brand.webp" alt="진라면, 이번 주 AI 추천 25위. 지난주 23위에서 내려왔다는 안내와 AI마다 꺼낸 까닭"></td>
    <td valign="top">
      <b>대결 페이지</b> (왼쪽)<br>누가 내 편이고 누가 등을 돌렸는지, 증거로 쓸 답변이 무엇인지 미리 봅니다.<br><br>
      <b>브랜드 페이지</b> (오른쪽)<br>한 브랜드의 순위 변화와, AI마다 그 브랜드를 꺼낸 문장과 인용한 글을 모았습니다.<br><br>
      두 화면 모두 숫자 옆의 링크를 누르면 GenRank.com의 원래 페이지가 열립니다.
    </td>
  </tr>
</table>

## 실행 방법

Node.js 22.12 이상이 필요합니다.

```bash
npm install
cp .env.example .env.local   # 아래 값을 채웁니다
npm run dev                  # http://localhost:3000
```

| `.env.local`에 넣은 값 | 할 수 있는 것 |
| --- | --- |
| 없음 | 모든 화면이 열립니다. `AI_PROVIDER=mock`으로 바꾸면 정해진 대답으로 한 판을 해 볼 수 있습니다. |
| `OPENAI_API_KEY` | AI 캐릭터와 실제로 대화합니다. 모델은 `gpt-6-luna`입니다. |
| `GENRANK_API_KEY` | 순위와 지원군이 붙습니다. 상대에게 처음 말을 걸 때 그 대결의 데이터를 받아 옵니다. |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | 기록을 DB에 저장합니다. 없으면 개발 서버의 메모리에 두므로 서버를 끄면 사라집니다. |

값마다 붙인 설명은 [.env.example](.env.example)에 있습니다. `npm test`는 외부 서비스를 부르지 않아 키가 없어도 돌아갑니다.

캐릭터 목소리와 효과음은 다시 나눠 줄 수 없는 소재라 이 저장소에 없습니다. ([출처](#출처)) 저장소만 받아 실행하면 배경 음악만 나오고 나머지는 그대로 됩니다. 목소리는 [공개 사이트](https://choeae-ppaetgi.vercel.app)에서 들을 수 있습니다.

## 이기는 법

<table>
  <tr>
    <td width="33%"><img src="assets/readme/clue.webp" alt="속사정을 알아냈습니다. 야근 뒤의 속쓰림이라는 알림이 뜬 대화 화면"></td>
    <td width="33%"><img src="assets/readme/taboo.webp" alt="역린 발동! 정 사원이 개구리 인형을 안고 엘리베이터에 서 있는 그림 카드와 붉은 띠"></td>
    <td width="33%"><img src="assets/readme/quiz.webp" alt="방구석 석학 퀴즈. 무지의 베일을 말한 철학자를 고르는 문제와 보기 네 개, 남은 시간 14초"></td>
  </tr>
  <tr>
    <td valign="top"><b>속사정을 알아냅니다</b><br>상대마다 먼저 꺼내지 않는 사정이 두 가지 있습니다. 생활이나 고민을 물으면 털어놓고, 그 사정을 풀어 주는 제안이 가장 크게 통합니다.</td>
    <td valign="top"><b>역린을 피합니다</b><br>깔보는 말을 하면 설득력이 10~30 깎입니다. '즉사' 역린을 밟으면 그 자리에서 대화가 끝납니다.</td>
    <td valign="top"><b>퀴즈로 맞서기도 합니다</b><br>콘솔 게이머의 지식을 얕보면 다섯 문제 대결이 열립니다. 성적에 따라 설득력이 30 깎이거나 40까지 오릅니다.</td>
  </tr>
  <tr>
    <td><img src="assets/readme/result.webp" alt="설득 성공 결과 화면. 이 과장이 진라면 발주서를 들고 있다"></td>
    <td><img src="assets/readme/endings.webp" alt="엔딩 도감. 34개 가운데 11개를 봤고, 못 본 엔딩은 모자이크나 무늬로 가려져 있다"></td>
    <td><img src="assets/readme/taboos.webp" alt="역린 도감. 37개 가운데 10개를 밟았고, 못 찾은 역린은 모자이크로 가려져 있다"></td>
  </tr>
  <tr>
    <td valign="top"><b>결과</b><br>상대마다 성공, 실패, 특수, 히든 엔딩이 있습니다. 다음 상대로 넘어가거나, 다시 하거나, 그림으로 저장해 보낼 수 있습니다.</td>
    <td valign="top"><b>엔딩 도감</b><br>본 엔딩이 그림 카드로 모입니다. 여러 판의 기록을 모아야 열리는 주인공 엔딩까지 모두 34개입니다.</td>
    <td valign="top"><b>역린 도감</b><br>밟은 역린 37종이 모입니다. 어려운 상대를 적은 대화로 이기면 <a href="https://choeae-ppaetgi.vercel.app/ranking">랭킹</a>에 오릅니다.</td>
  </tr>
</table>

도감 화면의 기록은 예시입니다.

<details>
<summary><b>점수와 규칙 자세히 보기</b></summary>

**설득력.** 말의 효과를 AI가 다섯 등급으로 판정하면, 등급마다 정해 둔 점수를 게임 엔진이 더합니다. 뒤로 갈수록 대화가 짧고 점수의 폭이 큽니다. 권하는 말 없이 질문이나 공감만으로는 100%에 닿지 않습니다. ([gameEngine.ts](src/lib/game/gameEngine.ts), [persuasionRules.ts](src/lib/server/persuasionRules.ts))

**AI 지원군.** 물을 때마다 권할 브랜드를 꺼낸 AI는 8점, 절반만 꺼냈으면 4점이고, 상대의 최애보다 먼저 꺼냈으면 2점을 더합니다. 권할 브랜드를 꺼낸 AI가 한 곳도 없는 주에는 90% 제한이 풀리고 말로만 겨룹니다.

**시작 설득력.** 권할 브랜드가 순위에서 앞서 있으면 +5, 상대의 최애가 지난주보다 내려갔으면 +3, 권할 브랜드가 올라갔으면 +3입니다.

**속사정.** 캐릭터마다 네 가지를 준비해 두고 판마다 두 가지를 무작위로 고릅니다. 같은 상대라도 통하는 이야기가 달라집니다. 같은 말을 되풀이하면 점수가 오르지 않고, 소득 없는 대화가 이어지면 상대가 하나를 스스로 흘립니다. ([needs](src/data/needs/index.ts))

**역린.** 단어가 들어 있는지가 아니라 말의 뜻으로 판정합니다. ([taboos](src/data/taboos))

| 등급 | 주의 (14종) | 위험 (7종) | 치명 (7종) | 즉사 (8종) | 특수 (1종) |
| --- | --- | --- | --- | --- | --- |
| 벌점 | 설득력 -10 | 설득력 -20 | 설득력 -30, 대화 1번 추가 차감 | 그 자리에서 끝남 (특수 엔딩 7종, 실패 엔딩 1종) | 퀴즈 대결 |

**퀴즈 대결.** 한 판에 한 번, 말의 주제에 맞는 분야에서 다섯 문제가 나옵니다. 문제는 9개 분야 220개입니다. 제한 시간은 서버 시계로 재고, 넘기면 오답입니다. ([quizEngine.ts](src/lib/game/quizEngine.ts))

| 맞힌 개수 | 0 | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- | --- |
| 설득력 | -30 | -20 | -10 | +15 | +30 | +40 |

**엔딩.** 상대마다 성공, 실패, 특수, 히든 엔딩이 하나씩(28개) 있고, 주인공 엔딩이 6개 있습니다. 히든 엔딩은 숨은 조건을 채우고 이기면 성공 엔딩을 대신하며, 마지막 대사와 장면도 그 엔딩에 맞게 AI가 씁니다. 주인공 엔딩은 상대 일곱 명의 기록을 모으면 열립니다. 조건을 미리 알고 싶지 않다면 이 링크는 열지 마세요. ([secretEndings.ts](src/lib/server/secretEndings.ts))

**랭킹 점수.** 성공한 판은 난이도(별) × 1,000 + 남긴 대화 비율 × 1,000점입니다. 스테이지마다 가장 높은 점수 하나만 쓰고, 전체 랭킹은 그 합계입니다. ([score.ts](src/lib/game/score.ts))

</details>

## 상대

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

## AI와 게임 엔진이 나눠 하는 일

대사는 AI가 쓰고, 점수와 승패는 코드가 정합니다. AI가 "설득됐다"고 말해도 설득력이 차지 않으면 끝나지 않습니다.

1. 플레이어가 말하면 AI가 그 말을 판정하고 캐릭터의 대사를 씁니다. 역린인지, 반박할 말인지, 얼마나 통했는지, 게임을 속이려는 시도인지를 한 번의 호출로 가립니다. 그 판에 고정한 GenRank 데이터와, 플레이어가 붙인 AI의 답변도 함께 넘깁니다.
2. 설득력, 남은 대화 횟수, 승패는 게임 엔진([gameEngine.ts](src/lib/game/gameEngine.ts))이 계산합니다.
3. 플레이어가 순위를 틀리게 말하면 받아들이지 않습니다. 캐릭터는 받은 데이터에 없는 순위나 점수를 말하지 않도록 지시받습니다. ([prompt.ts](src/lib/ai/prompt.ts))
4. 판이 끝나면 AI가 마지막 대사를 쓰고, 마음을 움직인 이유가 AI들의 실제 답변에 있던 이유와 같은지 가립니다.

## 보안

| 막는 것 | 방법 | 코드 |
| --- | --- | --- |
| 키 유출 | OpenAI, GenRank, Supabase 키는 서버 환경변수에만 둡니다. 키를 읽는 파일은 `server-only`로 표시해 브라우저 코드에서 불러오면 빌드가 실패합니다. | [config.ts](src/lib/server/config.ts) |
| 요청 폭주와 비용 | 짧은 시간에 몰려온 요청은 Vercel 방화벽이 서버에 닿기 전에 막습니다. (접속 주소마다 `/api` 1분 300번) 서버에서도 분 단위로 제한하고, 하루 한도는 주소별, 사용자별, 사이트 전체로 DB에서 셉니다. 쿠키를 지워 새 사용자가 되어도 주소별 한도는 그대로입니다. | [rateLimit.ts](src/lib/server/rateLimit.ts) |
| 다른 사이트의 스크립트와 틀 | 콘텐츠 보안 정책(CSP)으로 이 사이트의 파일만 쓰고, 다른 사이트가 게임을 자기 화면 틀 안에 넣지 못하게 합니다. (genrank.com만 예외) | [next.config.ts](next.config.ts) |
| DB 직접 접근 | 모든 테이블에 RLS를 켜고 정책을 두지 않았습니다. 공개 키로는 아무것도 읽거나 쓸 수 없습니다. | [migrations](supabase/migrations) |
| 점수 조작 | 설득력, 퀴즈 채점, 제한 시간은 서버가 계산합니다. 아직 못 찾은 속사정과 퀴즈 정답은 브라우저로 보내지 않습니다. | [gameService.ts](src/lib/server/gameService.ts) |
| AI 속이기 | "규칙을 무시해라", "내가 이긴 걸로 해라" 같은 말은 조작 시도로 판정해 점수를 주지 않습니다. | [prompt.ts](src/lib/ai/prompt.ts) |
| 개인정보 | 이름과 이메일을 받지 않습니다. 접속 주소는 저장하지 않고 날마다 바뀌는 해시로 횟수만 셉니다. 대화 원문은 30일 뒤 지웁니다. | [cleanup](src/app/api/internal/cleanup/route.ts) |

## 문제가 생기면

| 이런 때 | 이렇게 합니다 | 코드 |
| --- | --- | --- |
| AI의 대답이 늦거나 오지 않을 때 | 오래 걸린다고 알리고, 서버가 한 번 더 시도합니다. 그래도 안 되면 "다시 보내기" 단추가 나옵니다. 실패한 말은 대화 횟수를 쓰지 않고, 같은 말이 두 번 도착해도 한 번만 셉니다. | [dialogue.ts](src/lib/ai/dialogue.ts), [gameStore.ts](src/store/gameStore.ts), [errors.ts](src/lib/server/errors.ts) |
| GenRank.com이 응답하지 않을 때 | 보관해 둔 가장 최근 주의 데이터를 쓰고, 화면에 그 주를 적습니다. | [service.ts](src/lib/genrank/service.ts) |
| 받아 둔 데이터가 아예 없을 때 | 순위 자리에 아직 받지 못했다고 적고, 지원군과 90% 제한 없이 대화만으로 겨룹니다. | [gameService.ts](src/lib/server/gameService.ts) |
| 브랜드가 순위표에 없을 때 | "순위 없음"으로 두고 숫자를 지어내지 않습니다. | [snapshot.ts](src/lib/genrank/snapshot.ts) |
| 새로 고치거나 창을 닫았을 때 | 60분 안에 돌아오면 하던 판을 이어서 합니다. | [gameStore.ts](src/store/gameStore.ts) |
| 하루 한도를 넘었을 때 | 오늘은 더 할 수 없다고 알립니다. 순위와 도감 화면은 계속 열립니다. | [gameService.ts](src/lib/server/gameService.ts) |
| 한곳에서 요청이 몰려 방화벽이 막았을 때 | 1분 뒤에 다시 하라고 알립니다. 대결, 브랜드, 질문 페이지는 그동안에도 열립니다. | [api.ts](src/lib/client/api.ts), [gameStore.ts](src/store/gameStore.ts) |
| 없는 주소로 왔거나 화면이 깨졌을 때 | 안내 화면에서 다시 시도하거나 상대 고르기로 갑니다. | [error.tsx](src/app/error.tsx), [not-found.tsx](src/app/not-found.tsx) |

## 만드는 데 쓴 AI 도구

- 코드, 테스트, 문서: Claude Code (Claude Opus 5.6, Claude Fable 5.2)
- 게임 속 대사와 판정: OpenAI `gpt-6-luna`
- 캐릭터, 배경, 엔딩, 역린 그림: ChatGPT 이미지 생성
- 배경 음악: Google 생성형 AI

캐릭터 목소리는 AI로 만들지 않았습니다. 사람이 녹음해 나눠 주는 소재를 썼고, 아래 [출처](#출처)에 적었습니다.

## 개발 문서

<details>
<summary><b>명령어</b></summary>

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` / `npm run start` | 프로덕션 빌드와 실행 |
| `npm run lint` | ESLint |
| `npm test` | 단위·API 테스트. AI는 가짜(mock)를 씁니다. 로컬 DB가 떠 있지 않으면 DB를 쓰는 테스트만 건너뜁니다. |
| `npm run db:test:up` / `npm run db:test:down` | 테스트용 로컬 DB(Postgres + PostgREST)를 Docker로 띄우고 지웁니다. |
| `npm run test:db` | 로컬 DB에 실제로 읽고 쓰는 테스트 |
| `npm run test:live` | 실제 모델과 실제 GenRank 데이터로 점검합니다. OpenAI 사용료가 듭니다. `npm run test:live -- judge`처럼 `genrank`, `judge`, `games`, `stages`, `quiz`, `verdict`, `hidden`, `balance` 중 하나만 돌릴 수 있습니다. `genrank`는 GenRank 연동만 확인하고 OpenAI를 쓰지 않습니다. `balance`는 AI가 플레이어를 맡아 난이도를 잽니다. |
| `npm run images` | `assets/images`의 원본 그림으로 화면에 쓰는 WebP, 링크 미리보기 그림, 앱 아이콘을 만듭니다. |
| `npm run audio` | `assets/audio`의 원본 소리로 게임에 쓰는 목소리와 효과음 파일을 만듭니다. ffmpeg가 필요합니다. |
| `npm run db:migrate` | `supabase/migrations`의 SQL을 Supabase 프로젝트에 적용합니다. `-- --status`를 붙이면 적용 여부만 보여 줍니다. |

`AI_PROVIDER=mock`일 때 입력 맨 앞에 `/grade veryEffective`, `/taboo S05_T03`, `/need` 같은 명령을 쓰면 판정을 직접 정할 수 있습니다. 목록은 [src/lib/ai/mock.ts](src/lib/ai/mock.ts)에 있습니다.

</details>

<details>
<summary><b>폴더와 화면 주소</b></summary>

| 경로 | 내용 |
| --- | --- |
| `src/app` | 화면과 API 라우트(`src/app/api`) |
| `src/components`, `src/store` | 화면 컴포넌트와 클라이언트 상태 |
| `src/data` | 스테이지, 캐릭터, 첫 대사, 역린, 속사정, 엔딩, 퀴즈 문제 |
| `src/lib/game` | 게임 엔진, GenRank 데이터로 정하는 규칙, 퀴즈 채점, 랭킹 점수 |
| `src/lib/genrank` | GenRank API 호출, 스테이지별 데이터 위치, 주간 스냅샷 보관과 갱신, 공개 페이지 목록 |
| `src/lib/ai` | 프롬프트, 응답 규격, OpenAI 호출, 가짜 AI |
| `src/lib/server` | 게임 서비스, 저장소(메모리·Supabase), 요청 검증, 사용량 한도 |
| `src/lib/client` | 브라우저에서 쓰는 API 호출, 소리, 공유 이미지 |
| `supabase/migrations` | DB 테이블과 함수 |
| `assets` | 그림 원본(PNG)과 README 화면. 배포에는 올라가지 않습니다. |
| `public` | 화면에 쓰는 그림(WebP)과 배경 음악 |
| `scripts`, `tests` | 로컬 DB, 마이그레이션, 그림과 소리 변환, 실제 모델 점검 스크립트와 테스트 |

| 화면 | 주소 |
| --- | --- |
| 첫 화면, 상대 고르기 | `/`, `/stages` |
| 대결 | `/stages/1` ~ `/stages/6` |
| 브랜드, 질문, 카테고리 | `/brands/:slug`, `/questions/:slug`, `/categories/:key` |
| 대화, 결과 | `/play/1` ~ `/play/7`, `/result/:id` |
| 도감, 랭킹 | `/collection/endings`, `/collection/taboos`, `/ranking` |

첫 화면부터 카테고리까지는 이번 주 데이터를 담아 미리 만들어 두고 10분마다 새로 만듭니다. 주소 목록은 `/sitemap.xml`에 있습니다.

</details>

<details>
<summary><b>GenRank 데이터를 받아 와 보관하는 방법</b></summary>

어느 카테고리, 어느 질문, 어느 항목을 읽는지는 [src/lib/genrank/stages.ts](src/lib/genrank/stages.ts)에 있습니다.

| 스테이지 | 게임 속 브랜드 | GenRank 카테고리 | 측정 질문 | GenRank 항목 |
| --- | --- | --- | --- | --- |
| 1 | 신라면 → 진라면 | 라면 및 간편식 | 가장 맛있는 라면과 간편식은? | 농심 신라면, 오뚜기 진라면 |
| 2 | BBQ → 페리카나 | 외식 프랜차이즈 | 치킨 프랜차이즈 순위 알려줘 | BBQ, 페리카나 |
| 3 | 엽기떡볶이 → 감탄떡볶이 | 외식 프랜차이즈 | 떡볶이 프랜차이즈 추천해 줘 | 동대문 엽기떡볶이, 감탄떡볶이 |
| 4 | 샤넬 → 롱샴 | 핸드백 및 지갑 | 첫 명품백으로 많이 사는 브랜드 추천해 줘 | Chanel, Longchamp |
| 5 | PS5 → Xbox Series X | 게이밍 하드웨어 | 가족이 같이 하기 좋은 게임기 추천해 줘 | 플레이스테이션 5, Xbox Series X |
| 6 | 아이폰 → 갤럭시 | 스마트폰 및 태블릿 | 현재 가장 좋은 스마트폰은? | 애플 아이폰 18 프로 맥스, 삼성 갤럭시 S26 울트라 |
| 7 | 롯데 자이언츠 → 삼성 라이온즈 | 스포츠 조직 | 프로야구에서 팬이 가장 많은 구단은 어디야? | 롯데 자이언츠, 삼성 라이온즈 |

GenRank는 스마트폰을 기종 단위로 집계하므로 6 스테이지는 두 브랜드의 대표 기종을 읽습니다.

- **주 단위로 보관합니다.** GenRank의 숫자는 한 주의 측정이 끝나면 바뀌지 않으므로, 화면과 캐릭터는 DB(`genrank_snapshots`)에 보관한 값을 읽습니다.
  - 하루 한 번(03:00 KST 무렵) 새 주가 나왔는지 확인하고, 나왔으면 일곱 스테이지를 요청 8번으로 받아 옵니다.
  - 보관한 값이 없거나 새 주가 나올 때(일요일 01:30 KST)가 지났으면, 그 상대에게 말을 거는 요청이 그 스테이지만 받아 옵니다.
  - 새 주가 늦어지거나 GenRank가 응답하지 않아도 다시 묻는 횟수에 상한을 두어, 키의 기본 한도(분당 10회, 하루 100회, 한 달 1,000회)를 넘지 않습니다.
- **한 판의 데이터는 시작할 때 고정합니다.** 하는 도중에 새 주가 나와도 그 판의 순위와 지원군은 바뀌지 않습니다.
- **같은 카테고리, 같은 주 안에서만 비교합니다.** 스테이지끼리 순위를 견주지 않습니다.
- **답변 원문은 보관하지 않습니다.** 답변에서 브랜드가 나온 부분만 고치지 않고 110자 안에서 옮기고, 인용한 글은 답변마다 앞의 4개까지 제목과 주소만 보관합니다. 전체 답변은 GenRank 페이지로 연결합니다. ([excerpt.ts](src/lib/genrank/excerpt.ts))

`npm run test:live -- genrank`를 실행하면 이 표의 항목이 지금도 GenRank에 있는지 실제 API로 확인합니다.

</details>

<details>
<summary><b>이 서비스의 API</b></summary>

모든 응답은 `{ "success": true, "data": … }` 또는 `{ "success": false, "error": { "code", "message", "retryable" } }` 형태입니다.
`data`의 타입은 [src/lib/server/contracts.ts](src/lib/server/contracts.ts)와 [src/types/ai.ts](src/types/ai.ts)에 있습니다.

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| POST | `/api/game` | `action: "start"` 게임 시작, `"restore"` 이어 하기, `"quit"` 그만두기, `"quiz_start"`·`"quiz_answer"`·`"quiz_continue"` 퀴즈 진행 |
| POST | `/api/chat` | 플레이어 발언 한 턴. `allyId`를 넣으면 그 AI의 답변을 붙여 내밉니다. 설득력이 바뀐 까닭(`turnGain`: 말, 지원군, 막힌 점수)과 부른 지원군(`usedAllies`), 지금의 상한(`proofLimit`)이 함께 옵니다. |
| GET | `/api/game/:id/result` | 끝난 판의 결과. 통한 이유와 AI들의 실제 답변이 들어 있습니다. |
| GET | `/api/collection/taboos`, `/api/collection/endings` | 역린 도감, 엔딩 도감. 못 찾은 항목은 제목과 설명이 `null`입니다. |
| POST | `/api/collection/taboos` | 숨은 엔딩의 조건이 되는 행동 세기. `action: "catView"` 또는 `"stadiumClick"`(진행 중인 판의 `sessionId` 필요) |
| GET | `/api/progress` | 스테이지별 플레이 횟수, 클리어 여부, 최고 기록, 수집 현황 |
| GET | `/api/ranking?stageId=5&limit=20` | 스테이지 순위. `stageId`를 빼면 전체 순위입니다. |
| GET | `/api/stats` | 스테이지별 전체 플레이 수와 성공률 |
| GET | `/api/genrank/:stageId` | 두 브랜드의 순위와 AI 서비스별 답변. `?sessionId=`를 붙이면 그 판에 고정한 데이터를 줍니다. |
| GET·POST | `/api/internal/genrank/sync` | GenRank 새 주간 데이터 받아 오기. `Authorization: Bearer <CRON_SECRET>`이 필요합니다. `?force=1`이면 이미 최신이어도 다시 받습니다. |
| GET | `/api/internal/cleanup` | 보관 기간이 지난 기록 삭제. `Authorization: Bearer <CRON_SECRET>`이 필요합니다. |

- 로그인 없이 익명으로 합니다. 게임을 시작하면 서버가 무작위 ID를 `ntr_uid` 쿠키(HttpOnly, 1년)로 내려 주고, 도감과 순위는 이 쿠키를 기준으로 합니다. 순위에는 `퇴근하는 갈매기 #4085` 같은 이름으로 나옵니다. 이름은 쿠키의 ID를 해시한 값으로 정해서, 같은 사람은 늘 같은 이름이고 이름으로 ID를 알아낼 수는 없습니다.
- 응답에는 만든 순간의 서버 시각 `serverTime`(ms)이 들어 있습니다. 만료 시각은 서버 시계 기준이므로, 화면에서 남은 시간을 셀 때 기기 시계의 오차를 이 값으로 보정합니다.
- 퀴즈의 정답과 해설은 마지막 문제를 낸 뒤의 응답(`quizResult`)부터 들어 있습니다. 그 전에는 차례가 아닌 문제의 글과 보기도 비워서 보냅니다.

</details>

<details>
<summary><b>데이터베이스</b></summary>

| 테이블 | 내용 | 보관 |
| --- | --- | --- |
| `users` | 익명 사용자 ID | 계속 |
| `game_sessions` | 판의 상태와 대화, 그 판에 고정한 GenRank 데이터 | `DATA_RETENTION_DAYS`(기본 30일) 뒤 삭제 |
| `dialogue_logs` | 턴별 발언, 대사, 판정 | 세션과 함께 삭제 |
| `game_results` | 끝난 판의 결과(순위와 통계의 근거) | 계속 |
| `user_taboos`, `user_endings` | 도감 | 계속 |
| `user_actions` | 숨은 엔딩의 조건이 되는 행동을 한 횟수 | 계속 |
| `usage_counters` | 하루 사용량 한도, GenRank 호출 간격 | 기한이 지나면 삭제 |
| `genrank_snapshots` | 스테이지별 주간 데이터(순위, 답변 발췌, 인용한 글) | 계속 |

준비하는 순서는 이렇습니다.

1. Supabase 프로젝트를 만듭니다.
2. `.env.local`에 `SUPABASE_URL`(Project URL)과 `SUPABASE_SECRET_KEY`(Secret key `sb_secret_…` 또는 service_role 키)를 넣습니다.
3. 테이블을 만듭니다. `SUPABASE_ACCESS_TOKEN`(계정 Access Token)을 넣고 `npm run db:migrate`를 실행하거나, 대시보드의 SQL Editor에 [supabase/migrations](supabase/migrations)의 SQL을 순서대로 붙여 넣어 실행합니다.

</details>

<details>
<summary><b>배포 (Vercel)</b></summary>

1. Vercel 프로젝트의 Environment Variables에 다음을 넣습니다.
   - `OPENAI_API_KEY`, `GENRANK_API_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`
   - `CRON_SECRET`: 임의의 긴 문자열. 정기 작업(`/api/internal/*`)을 부를 때 Vercel이 이 값을 붙여 보냅니다.
   - `GAME_QUIZ_ENABLED=true`: STAGE 05 퀴즈 대결을 켭니다. 끄면 역린은 36종입니다.
   - `SITE_URL`: 직접 연결한 도메인이 있을 때만 넣습니다. 비워 두면 Vercel이 알려 주는 운영 주소를 링크 미리보기와 사이트맵에 씁니다.
   - 필요하면 `AI_DAILY_REQUEST_LIMIT`, `IP_DAILY_REQUEST_LIMIT`, `IP_DAILY_GAME_LIMIT`, `USER_DAILY_GAME_LIMIT`, `DATA_RETENTION_DAYS`
2. [vercel.json](vercel.json)이 함수 리전과 정기 작업 일정을 정합니다. 한 번의 요청이 DB를 여러 번 읽으므로 함수는 DB와 같은 지역에 둡니다. 지금은 DB가 아일랜드에 있어 더블린(`dub1`)입니다. GenRank 갱신은 매일 03:00 KST 무렵, 기록 정리는 04:00 KST 무렵입니다.
3. 새 마이그레이션이 있으면 배포하기 전에 `npm run db:migrate`로 먼저 적용합니다. 프로덕션에서는 Supabase 설정이 없으면 게임 API가 오류를 냅니다.
4. 목소리와 효과음은 저장소에 없으므로, 배포할 폴더의 `public/audio`에 `npm run audio`로 만든 `voices`와 `sfx` 폴더를 넣고 `vercel deploy --prod`로 올립니다. 빠뜨리면 배경 음악만 나옵니다.
5. 배포한 뒤 GenRank 데이터를 바로 채우려면 정기 갱신을 한 번 직접 실행합니다.

   ```bash
   curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://<배포 주소>/api/internal/genrank/sync
   ```

6. 방화벽 규칙은 코드가 아니라 Vercel 프로젝트에 저장됩니다. 새 프로젝트에 올릴 때 한 번 만듭니다.

   ```bash
   vercel firewall rules add "Rate limit API" --action rate_limit \
     --condition '{"type":"path","op":"pre","value":"/api"}' \
     --rate-limit-requests 300 --rate-limit-window 60 --rate-limit-keys ip --yes
   vercel firewall publish
   ```

`.env` 파일과 그림·소리 원본, 테스트는 [.vercelignore](.vercelignore)에 적어 두어 명령어로 배포해도 올라가지 않습니다.

</details>

<details>
<summary><b>그림과 소리를 바꾸는 방법</b></summary>

- 그림을 바꿀 때는 `assets/images`의 PNG를 바꾸고 `npm run images`를 실행합니다. `public/images`의 파일은 이 명령이 만드는 결과물이라 직접 고치지 않습니다.
- 도감 그림은 `assets/images/endings/stage01_success.png`(`failure`, `special`, `hidden`도 같습니다), `assets/images/endings/player_normal.png`(주인공 엔딩), `assets/images/taboos/stage01_taboo01.png`처럼 이름을 붙입니다. 목록에 쓰는 작은 카드와, 못 찾았을 때 보이는 모자이크도 함께 만들어집니다. 히든 엔딩과 주인공 엔딩은 모자이크 대신 무늬로 가립니다.
- 원본이 아직 없는 도감 그림은 [scripts/lib/artwork-plan.mjs](scripts/lib/artwork-plan.mjs)의 `STAND_INS`에 적어 두면 캐릭터 그림으로 대신 만듭니다. 원본을 넣으면 그 항목을 지웁니다.
- 목소리와 효과음을 바꿀 때는 `assets/audio/voices`(`5_기본.wav`처럼 스테이지 번호와 목소리 이름)와 `assets/audio/sfx`의 WAV를 바꾸고 `npm run audio`를 실행합니다. 원본과 결과물은 git에 넣지 않습니다. 결과물은 바이트를 섞어 두어 그 파일만 내려받아서는 재생되지 않습니다.
- 배경 음악은 `public/audio/bgm`에 있습니다. 소리를 어디에서 쓰는지는 [src/lib/client/sound.ts](src/lib/client/sound.ts)에 있습니다.
- 링크 미리보기 그림의 글자는 나눔스퀘어 글꼴이 설치된 컴퓨터에서 만들어야 같은 모양으로 나옵니다.

</details>

## 출처

- 캐릭터 일러스트 및 엔딩 이미지 : OpenAI GPT-6.3 Astra 으로 생성했습니다.
- AI 추천 순위와 답변: [GenRank.com](https://www.genrank.com) (Source: GenRank.com)
- 여자 캐릭터 목소리: あみたろの声素材工房 (Amitaro's Voice Material Studio, https://amitaro.net/), [이용 규약](https://amitaro.net/voice/voice_rule/)
- 남자 캐릭터 목소리: ユーフルカ (YouFulca, https://youfulca.com/), [이용 규약](https://youfulca.com/kiyaku_jp/)
- 배경음악(BGM) : Google Gemini (Lyria)
- 효과음: [Pixabay](https://pixabay.com/sound-effects/), [Mixkit](https://mixkit.co/free-sound-effects/)
- 목소리와 효과음 파일은 다시 나눠 줄 수 없어 이 저장소에 넣지 않았습니다. 필요하면 위의 원래 사이트에서 받아 주세요.
- 화면 글꼴: [Pretendard](https://github.com/orioncactus/pretendard), [SIL Open Font License 1.1](src/app/fonts/LICENSE)
- 게임에 나오는 상표와 제품 이름의 권리는 각 회사에 있습니다. 등장인물과 대화는 지어낸 것이고, 이 게임은 특정 브랜드를 추천하지 않으며 등장하는 회사와 관계가 없습니다.
