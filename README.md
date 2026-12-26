# 최애뺏기!

<img src="public/images/og/default.jpg" alt="최애뺏기! AI 설득 시뮬레이션 게임. 일곱 캐릭터와 주인공이 모여 있는 그림">

**남의 최애 브랜드를 말로 바꿔 보는 AI 대화 게임**입니다. GenRank.com 개발·영상 공모전 2027 출품작입니다.

20년 동안 신라면만 먹은 이 과장에게 진라면을 권해 보세요. 선택지는 없습니다. 하고 싶은 말을 그대로 입력하면 AI 캐릭터가 대답합니다.
상대는 [GenRank.com](https://www.genrank.com)이 매주 집계하는 실제 AI 추천 순위를 알고 있습니다. 순위를 들이대면 진짜 데이터로 받아치고, 틀린 숫자를 대면 알아챕니다.
가입이나 설치 없이 휴대폰과 PC 브라우저에서 바로 할 수 있습니다.

- 스테이지 7개(히든 1개 포함), 역린 36종, 속사정 28종, 엔딩 21종, 퀴즈 대결
- Next.js 16 · React 19 · OpenAI API · GenRank API · Supabase(PostgreSQL) · Vercel

## 이렇게 진행됩니다

<table>
  <tr>
    <td width="33%"><img src="assets/readme/stages.webp" alt="스테이지 선택 화면. 이 과장이 라면을 먹는 STAGE 01 카드"></td>
    <td width="33%"><img src="assets/readme/briefing.webp" alt="STAGE 01 브리핑 화면. 신라면과 진라면의 GenRank 추천 순위 표"></td>
    <td width="33%"><img src="assets/readme/chat.webp" alt="이 과장과 대화하는 화면. 속사정을 알아냈다는 알림이 떠 있다"></td>
  </tr>
  <tr>
    <td valign="top"><b>1. 상대를 고릅니다</b><br>스테이지마다 최애가 뚜렷한 상대가 기다립니다. 뒤로 갈수록 대화 횟수가 18번에서 3번까지 줄어듭니다.</td>
    <td valign="top"><b>2. 순위를 확인합니다</b><br>지금 최애와 권할 브랜드가 AI 추천에서 몇 위인지, 실제 GenRank 데이터로 보여 줍니다.</td>
    <td valign="top"><b>3. 말로 설득합니다</b><br>생활이나 고민을 물으면 속사정을 털어놓습니다. 그 사정을 풀어 주는 제안이 가장 잘 통합니다. 설득력 100을 채우면 성공입니다.</td>
  </tr>
  <tr>
    <td><img src="assets/readme/taboo.webp" alt="정 사원의 역린이 발동한 화면. 머리에서 김이 나고 붉은 띠가 지나간다"></td>
    <td><img src="assets/readme/quiz.webp" alt="STAGE 05 퀴즈 대결 화면. 세계사 문제와 보기 네 개, 제한 시간"></td>
    <td><img src="assets/readme/result.webp" alt="설득 성공 결과 화면"></td>
  </tr>
  <tr>
    <td valign="top"><b>4. 역린을 조심합니다</b><br>깔보는 말을 하면 상대가 폭발하고 설득력이 10~30 깎입니다. '즉사' 역린을 건드리면 그 자리에서 특수 엔딩입니다.</td>
    <td valign="top"><b>5. 퀴즈로 맞붙습니다</b><br>콘솔 게이머의 지식을 얕보면 다섯 문제 대결이 열립니다. 성적에 따라 설득력이 오르내리고 상대의 태도도 달라집니다.</td>
    <td valign="top"><b>6. 결과를 봅니다</b><br>성공, 실패, 특수 엔딩을 합쳐 21가지입니다. 결과는 그림으로 저장하거나 공유할 수 있습니다.</td>
  </tr>
  <tr>
    <td><img src="assets/readme/taboos.webp" alt="역린 도감 화면. 36종 가운데 11종을 찾았다"></td>
    <td><img src="assets/readme/endings.webp" alt="엔딩 도감 화면. 21종 가운데 11종을 모았다"></td>
    <td><img src="assets/readme/ranking.webp" alt="랭킹 화면. 1위부터 3위까지 시상대와 순위표"></td>
  </tr>
  <tr>
    <td valign="top"><b>역린 도감</b><br>건드린 역린이 모입니다. 못 찾은 것은 물음표로 남습니다.</td>
    <td valign="top"><b>엔딩 도감</b><br>한 번 본 엔딩은 언제든 다시 볼 수 있습니다.</td>
    <td valign="top"><b>랭킹</b><br>어려운 상대를 적은 대화로 설득할수록 점수가 높습니다. (화면 속 기록은 예시입니다.)</td>
  </tr>
</table>

## 상대

여섯 명을 모두 설득하면 히든 스테이지의 김 부장이 나타납니다.

<table>
  <tr><th></th><th>이름과 첫마디</th><th>최애 → 권할 브랜드</th></tr>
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

## GenRank 데이터를 이렇게 씁니다

GenRank.com은 여러 AI 서비스에 같은 질문을 매주 던지고, 답변에 어떤 브랜드가 얼마나 자주, 몇 번째로 나오는지 집계합니다. 이 게임은 스테이지마다 두 브랜드가 그 집계에서 어디에 있는지를 읽어 옵니다.

<table>
  <tr>
    <td width="33%"><img src="assets/readme/genrank-rank.webp" alt="STAGE 05 브리핑. PS5와 Xbox Series X의 추천 순위, 지난주 순위, 추천 점수"></td>
    <td width="33%"><img src="assets/readme/genrank-models.webp" alt="AI 서비스 여섯 곳이 두 브랜드를 몇 번 언급했는지 보여 주는 표"></td>
    <td width="33%"><img src="assets/readme/genrank-sources.webp" alt="AI 답변에서 브랜드가 나온 문장과 그 답변이 인용한 출처 목록"></td>
  </tr>
  <tr>
    <td valign="top"><b>이번 주 순위</b><br>두 브랜드의 순위, 지난주 순위, 추천 점수</td>
    <td valign="top"><b>AI 서비스별 추천 근거</b><br>실제로 던진 질문과, 여섯 서비스가 최근 4주 동안 언급한 횟수</td>
    <td valign="top"><b>답변 발췌와 출처</b><br>답변에서 브랜드가 나온 문장과 그 답변이 인용한 출처</td>
  </tr>
</table>

- **화면에 보여 줍니다.** 브리핑과 스테이지 소개 페이지(`/stages/1`~`/stages/6`)에 나옵니다. 소개 페이지는 게임을 하지 않아도 볼 수 있습니다.
- **캐릭터도 같은 데이터를 압니다.** 플레이어가 실제 데이터와 맞는 근거를 대면 사실로 인정하고, 다른 순위를 주장하면 받아들이지 않습니다.
- **게임 점수와 섞지 않습니다.** 순위와 점수는 설득력 계산에 들어가지 않고, 캐릭터가 아는 사실로만 쓰입니다.
- **한 판의 데이터는 시작할 때 고정합니다.** 하는 도중에 새 주간 데이터가 나와도 그 판의 화면과 캐릭터가 아는 내용은 바뀌지 않습니다.
- **없는 값을 만들지 않습니다.** 순위표에 없는 브랜드는 "순위 없음"으로 두고, 캐릭터에게도 데이터에 없는 순위나 점수는 말하지 않도록 지시합니다.
- **출처와 기준일을 함께 보여 줍니다.** 데이터가 나오는 모든 화면에 측정 기준 주와 "출처: GenRank.com" 링크가 있습니다.
- **GenRank 없이도 게임은 됩니다.** 키가 없거나 GenRank가 응답하지 않으면 추천 데이터 없이 진행하고, 캐릭터는 순위를 확인할 수 없다고 답합니다.

<details>
<summary><b>사용하는 GenRank API와 스테이지별 항목</b></summary>

모두 `https://www.genrank.com/api/v2` 아래의 GET 요청이고 한국어 지수(`language=ko`)를 읽습니다. ([src/lib/genrank/client.ts](src/lib/genrank/client.ts))

| 경로 | 읽는 것 |
| --- | --- |
| `/runs?scope=national&weeks=4` | 측정이 끝나 숫자가 확정된 가장 최근 주. 새 주간이 나왔는지 확인합니다. |
| `/categories/{key}/rankings?week=…&limit=100` | 두 브랜드의 카테고리 순위, 점수, 지난주 순위와 카테고리의 전체 항목 수 |
| `/categories/{key}/history?entity=…&weeks=2&top=1` | 순위표 100위 안에 없는 브랜드의 순위와 점수. 그런 브랜드가 있을 때만 부릅니다. |
| `/questions/results?slugs=…` | 스테이지별 측정 질문에 AI 서비스 6곳이 답한 결과. 최근 4주 동안 브랜드를 언급한 횟수와 평균 순서, 기준 주의 답변과 인용 출처를 씁니다. 일곱 스테이지의 질문을 요청 한 번으로 읽습니다. |

어느 카테고리, 어느 질문, 어느 항목을 읽는지는 [src/lib/genrank/stages.ts](src/lib/genrank/stages.ts)에 정해 두었습니다.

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
`npm run test:live -- genrank`를 실행하면 이 표의 항목이 지금도 GenRank에 있는지 실제 API로 확인하고 현재 순위를 출력합니다.

</details>

<details>
<summary><b>데이터를 받아 와 보관하는 방법</b></summary>

- **서버에서만 부릅니다.** API 키는 서버 환경변수에만 있고 브라우저로 나가지 않습니다.
- **받아 온 값은 주 단위로 보관합니다.** GenRank의 숫자는 한 주의 측정이 끝나면 바뀌지 않으므로, 화면과 캐릭터는 DB(`genrank_snapshots`)에 보관한 값을 읽고 GenRank는 새 주간이 나왔을 때만 다시 부릅니다.
  - 하루 한 번(03:00 KST 무렵) 정기 갱신이 새 주간이 나왔는지 확인하고, 나왔으면 일곱 스테이지를 요청 8번으로 받아 옵니다.
  - 보관한 값이 없거나 새 주간이 나올 때(일요일 01:30 KST)가 지났으면, 그 스테이지를 여는 요청이 그 스테이지만 받아 옵니다.
  - 평소에는 일주일에 요청 30회 안팎을 씁니다. 새 주간이 늦어지거나 GenRank가 응답하지 않을 때 다시 묻는 횟수에는 상한을 두어, GenRank 키의 기본 한도(분당 10회, 하루 100회, 한 달 1,000회)를 넘지 않게 했습니다.
- **같은 카테고리, 같은 주 안에서만 비교합니다.** 한 스테이지의 두 브랜드는 같은 카테고리의 같은 주 값입니다. 스테이지끼리 점수를 비교하지 않습니다. 점수는 화면에 보일 때 소수 첫째 자리로 반올림하는 것 말고는 고치지 않습니다.
- **답변 원문은 보관하지 않습니다.** 답변에서 브랜드가 나온 문장 하나를 고치지 않고 110자 안에서 옮겨 두고, 인용 출처는 답변마다 앞의 4개까지만 제목과 주소를 보관합니다. 화면에는 "AI 답변 발췌"라고 적고 전체 답변이 있는 GenRank 페이지로 연결합니다. ([src/lib/genrank/excerpt.ts](src/lib/genrank/excerpt.ts))

</details>

## AI와 게임 엔진이 나눠 하는 일

대사는 AI가 쓰고, 점수와 승패는 코드가 정합니다. AI가 "설득됐다"고 말해도 점수가 차지 않으면 끝나지 않습니다.

1. 플레이어가 말하면 AI가 그 말을 판정하고(역린, 퀴즈, 반박, 설득 등급, 게임을 속이려는 시도) 캐릭터의 대사를 씁니다. 한 번의 호출입니다. 이때 그 판에 고정된 GenRank 데이터를 함께 넘깁니다.
2. 설득력, 남은 대화 횟수, 승패는 게임 엔진([src/lib/game/gameEngine.ts](src/lib/game/gameEngine.ts))이 계산합니다.
3. 엔딩이 확정되면 마지막 대사와 장면 지문을 한 번 더 만듭니다.
4. 결과를 저장합니다. 같은 요청이 다시 와도 저장된 결과를 그대로 돌려주어, 통신이 끊겨도 대화가 두 번 깎이지 않습니다.

<details>
<summary><b>게임 규칙 자세히 보기</b> (속사정, 역린, 퀴즈, 랭킹 점수)</summary>

### 속사정

캐릭터마다 속사정이 네 가지 준비되어 있고, 판을 시작할 때 두 가지를 무작위로 고릅니다. 같은 캐릭터라도 판마다 통하는 이야기가 달라집니다. ([src/data/needs/index.ts](src/data/needs/index.ts))

- 생활이나 고민을 물으면 캐릭터가 사정을 털어놓고, 화면의 속사정 칸에 기록됩니다.
- 그 사정을 구체적으로 풀어 주는 제안은 가장 높은 등급으로 평가됩니다. STAGE 05부터는 가장 높은 등급을 받아야 깰 수 있습니다. (STAGE 05는 한 번, STAGE 06과 히든 스테이지는 두 번 이상)
- 같은 이야기를 되풀이하면 점수가 오르지 않고, 화면에 "이미 한 이야기"라고 나옵니다. 대신 캐릭터가 아직 드러나지 않은 사정을 넌지시 흘리고, 소득 없는 대화가 세 번 이어지면 하나를 스스로 털어놓아 막히지 않게 합니다.
- 아직 알아내지 못한 속사정은 개수만 브라우저로 보냅니다. 내용과 공략법은 서버에만 있습니다.

### 역린

| 등급 | 주의 (14종) | 위험 (7종) | 치명 (7종) | 즉사 (7종) | 특수 (1종) |
| --- | --- | --- | --- | --- | --- |
| 벌점 | 설득력 -10 | 설득력 -20 | 설득력 -30, 대화 1번 추가 차감 | 특수 엔딩 | 퀴즈 대결 |

특정 단어가 들어 있는지가 아니라 말의 뜻으로 판정합니다. ([src/data/taboos](src/data/taboos))

### 설득 완성 규칙

목표 브랜드를 권하지 않은 말(질문, 공감, 잡담)로는 설득력이 100에 닿지 않습니다. 그런 말로 100에 닿게 될 때만, 닿지 않는 등급까지 한 단계씩 낮춥니다. 그 밖의 턴에서는 AI가 준 등급을 그대로 씁니다. ([src/lib/server/persuasionRules.ts](src/lib/server/persuasionRules.ts))

### 퀴즈 대결 (STAGE 05)

캐릭터의 지식을 깔보는 말을 하면 퀴즈 역린이 발동합니다. 한 판에 한 번뿐이고, 말의 주제에 맞는 분야에서 다섯 문제가 나옵니다. 제한 시간은 서버 시계로 재고, 넘기면 오답입니다. 끝나면 설득력이 바뀌고 캐릭터가 결과에 반응합니다.

| 맞힌 개수 | 0 | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- | --- |
| 설득력 | -30 | -20 | -10 | +15 | +30 | +40 |

대화 횟수는 바뀌지 않습니다. 채점과 보상은 [src/lib/game/quizEngine.ts](src/lib/game/quizEngine.ts)가 정합니다.
퀴즈는 `GAME_QUIZ_ENABLED=true`일 때만 발동합니다. 꺼져 있으면 도감의 전체 역린 수는 35입니다.

### 랭킹 점수

성공한 판의 점수는 **난이도(별) × 1,000 + 남긴 대화 비율 × 1,000**입니다. ([src/lib/game/score.ts](src/lib/game/score.ts))
스테이지마다 가장 높은 점수 하나만 쓰고, 전체 랭킹은 그 합계입니다. 점수가 같으면 대화를 적게 쓴 쪽, 걸린 시간이 짧은 쪽, 먼저 달성한 쪽이 앞섭니다.

</details>

## 실행해 보기

Node.js 22.12 이상이 필요합니다.

```bash
npm install
cp .env.example .env.local   # 값을 채운다
npm run dev                  # http://localhost:3000
```

- `OPENAI_API_KEY`만 있으면 게임을 할 수 있습니다. 모델을 지정하지 않으면 `gpt-6-luna`를 씁니다.
- `GENRANK_API_KEY`를 넣으면 실제 GenRank 데이터가 붙습니다. 없으면 추천 데이터 없이 게임이 진행됩니다.
- API 키 없이 화면만 볼 때는 `AI_PROVIDER=mock`으로 실행합니다. 입력 맨 앞에 `/grade veryEffective`, `/taboo S05_T03`, `/need` 같은 명령을 쓰면 판정을 직접 지정할 수 있습니다. 명령 목록은 [src/lib/ai/mock.ts](src/lib/ai/mock.ts)에 있습니다.
- Supabase 설정이 없으면 개발 서버는 기록을 메모리에 저장합니다. 서버를 다시 시작하면 사라집니다.

환경변수 전체 목록과 설명은 [.env.example](.env.example)에 있습니다.

## 개발 문서

<details>
<summary><b>명령어</b></summary>

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` / `npm run start` | 프로덕션 빌드와 실행 |
| `npm run lint` | ESLint |
| `npm test` | 단위·API 테스트. AI는 가짜(mock)를 쓰므로 비용이 들지 않습니다. 로컬 DB가 떠 있지 않으면 DB를 쓰는 테스트만 건너뜁니다. |
| `npm run db:test:up` | 저장소 테스트용 로컬 DB(Postgres + PostgREST)를 Docker로 띄우고 마이그레이션을 적용합니다. |
| `npm run test:db` | 로컬 DB에 실제로 읽고 쓰는 저장소 테스트 |
| `npm run db:test:down` | 로컬 DB 삭제 |
| `npm run test:live` | 실제 모델과 실제 GenRank 데이터로 판정을 점검합니다. OpenAI 사용료가 듭니다. `npm run test:live -- judge`처럼 `genrank`, `judge`, `games`, `stages`, `quiz`, `balance` 중 하나만 돌릴 수 있습니다. `genrank`는 GenRank 연동만 확인하며 OpenAI를 쓰지 않습니다. `balance`는 AI가 플레이어를 맡아 스테이지마다 게임을 해 보고 난이도를 잽니다. `LIVE_GAMES=3`, `LIVE_STAGES=3,4`처럼 판 수와 스테이지를 정할 수 있습니다. |
| `npm run images` | `assets/images`의 원본 그림으로 화면에 쓰는 WebP, 링크 미리보기 그림, 앱 아이콘을 만듭니다. |
| `npm run db:migrate` | `supabase/migrations`의 SQL을 Supabase 프로젝트에 적용합니다. `-- --status`를 붙이면 적용 여부만 보여 줍니다. |

</details>

<details>
<summary><b>폴더와 화면 주소</b></summary>

| 경로 | 내용 |
| --- | --- |
| `src/app` | 화면과 API 라우트(`src/app/api`) |
| `src/components`, `src/store` | 화면 컴포넌트와 클라이언트 상태 |
| `src/data` | 스테이지, 캐릭터, 역린, 속사정, 엔딩, 퀴즈 문제 |
| `src/lib/game` | 게임 엔진(점수 계산, 역린 페널티, 퀴즈 채점)과 랭킹 점수 |
| `src/lib/client` | 브라우저에서 쓰는 API 호출, 소리, 공유 이미지 |
| `src/lib/ai` | AI NPC 엔진(프롬프트, 응답 규격, OpenAI 호출, 가짜 AI) |
| `src/lib/genrank` | GenRank API 호출, 스테이지별 데이터 위치, 주간 스냅샷 보관과 갱신 |
| `src/lib/server` | 게임 서비스, 저장소(메모리·Supabase), 요청 검증, 사용량 한도 |
| `supabase/migrations` | DB 테이블과 함수 |
| `assets` | 그림 원본(PNG)과 README 화면. 배포에는 올라가지 않습니다. |
| `public` | 화면에 쓰는 그림(WebP)과 소리 |
| `scripts` | 로컬 DB, 마이그레이션, 실제 모델 점검, 그림 변환 스크립트 |
| `tests` | 테스트 |

| 화면 | 주소 |
| --- | --- |
| 타이틀, 스테이지 선택 | `/`, `/stages` |
| 스테이지 소개(공개 페이지) | `/stages/1` ~ `/stages/6` |
| 대화, 결과와 공유 이미지 | `/play/1` ~ `/play/7`, `/result/:id` |
| 역린 도감, 엔딩 도감, 랭킹 | `/collection/taboos`, `/collection/endings`, `/ranking` |

</details>

<details>
<summary><b>API</b></summary>

모든 응답은 `{ "success": true, "data": … }` 또는 `{ "success": false, "error": { "code", "message", "retryable" } }` 형태입니다.
`data`의 타입은 [src/lib/server/contracts.ts](src/lib/server/contracts.ts)에 있고, 화면 코드에서 `import type`으로 가져다 쓸 수 있습니다.

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| POST | `/api/game` | `action: "start"` 게임 시작, `"restore"` 이어 하기, `"quit"` 그만두기, `"quiz_start"`·`"quiz_answer"`·`"quiz_continue"` 퀴즈 진행 |
| POST | `/api/chat` | 플레이어 발언 한 턴. 방금 건드린 역린(`triggeredTaboo`)과 이번 판의 속사정 현황(`clues`, `newClueId`), 앞에서 한 주장의 되풀이라 점수가 오르지 않았는지(`repeatedArgument`)가 함께 옵니다. |
| GET | `/api/game/:id/result` | 끝난 판의 결과(엔딩, 이번 판에서 처음 발견한 역린 표시 포함) |
| GET | `/api/collection/taboos` | 역린 도감. 발견하지 않은 항목은 제목과 설명이 `null`입니다. |
| GET | `/api/collection/endings` | 엔딩 도감 |
| GET | `/api/progress` | 스테이지별 플레이 횟수, 클리어 여부, 최고 기록, 수집 현황 |
| GET | `/api/ranking?stageId=5&limit=20` | 스테이지 순위. `stageId`를 빼면 전체 순위입니다. |
| GET | `/api/stats` | 스테이지별 전체 플레이 수와 성공률 |
| GET | `/api/genrank/:stageId` | 스테이지의 두 브랜드에 대한 GenRank 데이터와 AI 서비스별 추천 근거. `?sessionId=`를 붙이면 그 판을 시작할 때 고정한 데이터를 줍니다. |
| GET·POST | `/api/internal/genrank/sync` | GenRank 새 주간 데이터 받아 오기. `Authorization: Bearer <CRON_SECRET>`이 필요합니다. `?force=1`이면 이미 최신이어도 다시 받습니다. |
| GET | `/api/internal/cleanup` | 보관 기간이 지난 기록 삭제. `Authorization: Bearer <CRON_SECRET>`이 필요합니다. |

- 사용자는 로그인 없이 익명으로 플레이합니다. 게임을 시작하면 서버가 무작위 ID를 `ntr_uid` 쿠키(HttpOnly, 1년)로 내려 주고, 도감·진행·순위는 이 쿠키를 기준으로 합니다. 순위에는 `익명의 설득가 #A1B2` 같은 이름으로 표시됩니다.
- `/api/game`과 `/api/chat`의 응답에는 응답을 만든 순간의 서버 시각 `serverTime`(ms)이 들어 있습니다. 세션과 퀴즈의 `expiresAt`은 서버 시계 기준이므로, 화면에서 남은 시간을 셀 때는 이 값으로 기기 시계의 오차를 보정해야 합니다.
- 퀴즈는 `/api/chat` 응답의 `gameStatus: "quiz"`로 시작을 알립니다. `quiz_start`로 첫 문제를 받을 때까지 기다리며, 퀴즈가 끝나기 전에는 대화를 받지 않습니다. `quiz_answer`로 한 문제씩 답하고, 설득력은 `quiz_continue`에서 바뀝니다. 이때 설득력이 100이 되었거나 남은 대화가 없으면 바로 엔딩입니다.
- 퀴즈의 정답과 해설은 마지막 문제를 제출한 뒤의 응답(`quizResult`)부터 들어 있습니다. 그전에는 아직 차례가 아닌 문제의 글과 보기도 비워서 보냅니다.

</details>

<details>
<summary><b>데이터베이스와 개인정보</b></summary>

| 테이블 | 내용 | 보관 |
| --- | --- | --- |
| `users` | 익명 사용자 ID | 계속 |
| `game_sessions` | 진행 중이거나 끝난 판의 상태와 대화, 그 판에 고정한 GenRank 데이터 | `DATA_RETENTION_DAYS`(기본 30일) 뒤 삭제 |
| `dialogue_logs` | 턴별 발언, 대사, 판정 | 세션과 함께 삭제 |
| `game_results` | 끝난 판의 결과(순위·통계의 근거) | 계속 |
| `user_taboos`, `user_endings` | 도감 | 계속 |
| `usage_counters` | 하루 사용량 한도 계산, GenRank 호출 간격 관리 | 기한이 지나면 삭제 |
| `genrank_snapshots` | GenRank에서 받아 온 스테이지별 주간 데이터(순위, 점수, 답변 발췌, 인용 출처) | 계속 |

- 이름, 이메일 같은 개인정보는 받지 않습니다. 플레이어가 입력한 대화 원문은 세션과 대화 기록에만 있고 보관 기간이 지나면 지워집니다.
- 모든 테이블에 RLS를 켜고 정책을 두지 않았습니다. 브라우저용 공개 키로는 읽거나 쓸 수 없고, 서버가 secret 키로만 접근합니다.

**Supabase 준비**

1. Supabase 프로젝트를 만듭니다. 리전은 서울(Northeast Asia, Seoul)을 권합니다.
2. `.env.local`에 `SUPABASE_URL`(Project URL)과 `SUPABASE_SECRET_KEY`(Secret key `sb_secret_…` 또는 service_role 키)를 넣습니다.
3. 테이블을 만듭니다. 둘 중 한 가지 방법을 씁니다.
   - `SUPABASE_ACCESS_TOKEN`(계정 Access Token)을 넣고 `npm run db:migrate` 실행
   - Supabase 대시보드의 SQL Editor에 [supabase/migrations](supabase/migrations)의 SQL을 순서대로 붙여 넣어 실행

</details>

<details>
<summary><b>배포 (Vercel)</b></summary>

1. Vercel 프로젝트의 Environment Variables에 다음을 넣습니다.
   - `OPENAI_API_KEY`
   - `SUPABASE_URL`, `SUPABASE_SECRET_KEY`
   - `GENRANK_API_KEY`
   - `CRON_SECRET`: 임의의 긴 문자열. 정기 작업(`/api/internal/*`)을 부를 때 Vercel이 이 값을 붙여 보냅니다.
   - `GAME_QUIZ_ENABLED=true`: STAGE 05 퀴즈 대결을 켭니다.
   - `SITE_URL`: 직접 연결한 도메인이 있을 때만 넣습니다. 비워 두면 Vercel이 알려 주는 운영 주소를 링크 미리보기와 사이트맵에 씁니다.
   - 필요하면 `AI_DAILY_REQUEST_LIMIT`, `USER_DAILY_GAME_LIMIT`, `DATA_RETENTION_DAYS`
2. [vercel.json](vercel.json)이 함수 리전(서울, `icn1`)과 정기 작업 일정을 지정합니다. GenRank 갱신은 매일 03:00 KST 무렵, 기록 정리는 04:00 KST 무렵입니다.
3. 새 마이그레이션이 있으면 배포하기 전에 `npm run db:migrate`로 먼저 적용합니다. 프로덕션에서는 Supabase 설정이 없으면 게임 API가 오류를 냅니다. 서버 인스턴스마다 메모리가 따로라 기록이 이어지지 않기 때문입니다.
4. 배포한 뒤 GenRank 데이터를 바로 채우려면 정기 갱신을 한 번 직접 실행합니다. 실행하지 않아도 스테이지를 처음 여는 요청이 그 스테이지의 데이터를 받아 옵니다.

   ```bash
   curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://<배포 주소>/api/internal/genrank/sync
   ```

실제 키가 든 `.env`와 그림 원본, 테스트는 [.vercelignore](.vercelignore)에 적어 두어 명령어로 배포해도 올라가지 않습니다.

</details>

<details>
<summary><b>그림을 바꾸는 방법</b></summary>

- 그림을 바꿀 때는 `assets/images`의 PNG를 바꾸고 `npm run images`를 실행합니다. `public/images`의 파일은 이 명령이 만드는 결과물이라 직접 고치지 않습니다.
- 엔딩 일러스트 21장과 작은 캐릭터 그림 7장은 캐릭터 표정 그림을 합성해 만듭니다. 직접 그린 그림이 있으면 `assets/images/endings/stage01_success.png`(`failure`, `special`도 같습니다)나 `assets/images/characters/stage01_sd.png`로 넣으면 합성 대신 그 그림을 씁니다.
- 링크 미리보기 그림의 글자는 나눔스퀘어 글꼴이 설치된 컴퓨터에서 만들어야 같은 모양으로 나옵니다.

</details>

## 출처

- AI 추천 데이터: [GenRank.com](https://www.genrank.com)
- 화면 글꼴: [Pretendard](https://github.com/orioncactus/pretendard), [SIL Open Font License 1.1](src/app/fonts/LICENSE)
- 게임에 나오는 상표와 제품 이름의 권리는 각 회사에 있습니다.
