import { RATE_LIMITS } from "@/lib/server/config";
import { getGameService } from "@/lib/server/gameService";
import { fail, ok, readJsonBody } from "@/lib/server/http";
import { readUserId, userCookie } from "@/lib/server/identity";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";
import { parseGameRequest } from "@/lib/server/requestSchemas";

/* ========================================
   POST /api/game

   { action: "start",   stageId, requestId }
   { action: "restore", sessionId, stageId, requestId }
   { action: "quit",    sessionId }

   start 는 NPC 의 첫 대사를 만들기 위해 AI 를 한 번 호출한다.
   처음 온 사용자에게는 익명 ID 쿠키(ntr_uid)를 발급한다.

   게임 상태가 "quiz" 일 때는 아래 동작으로 퀴즈를 진행한다.
   응답은 다른 동작과 같은 GameServerResponse 이고,
   퀴즈 상태를 읽는 법은 src/lib/server/contracts.ts 에 적어 두었다.

   { action: "quiz_start",    sessionId, stageId, requestId }
     첫 문제를 내준다. 제한 시간은 이때부터 흐른다.

   { action: "quiz_answer",   sessionId, stageId, requestId,
                              quizSessionId, questionId, selectedAnswer }
     selectedAnswer 는 1~4, 시간 안에 고르지 못했으면 null.

   { action: "quiz_continue", sessionId, stageId, requestId, quizSessionId }
     결과를 확인하고 대화로 돌아간다. 이때 설득도가 바뀌고,
     NPC 의 반응이나 엔딩을 만들기 위해 AI 를 한 번 호출한다.

   같은 requestId 로 다시 보내도 두 번 처리하지 않는다.
======================================== */

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = parseGameRequest(await readJsonBody(request));
    const service = getGameService();

    switch (body.action) {
      case "start": {
        assertRateLimit("start", getClientKey(request), RATE_LIMITS.start);

        const started = await service.start({
          stageId: body.stageId,
          requestId: body.requestId,
          userId: readUserId(request),
        });

        return ok(started.response, { cookie: userCookie(started.userId) });
      }

      case "restore":
        assertRateLimit("read", getClientKey(request), RATE_LIMITS.read);

        return ok(await service.restore(body));

      case "quit":
        assertRateLimit("read", getClientKey(request), RATE_LIMITS.read);

        return ok(await service.quit(body));

      case "quiz_start":
        assertRateLimit("quiz", getClientKey(request), RATE_LIMITS.quiz);

        return ok(await service.quizStart(body));

      case "quiz_answer":
        assertRateLimit("quiz", getClientKey(request), RATE_LIMITS.quiz);

        return ok(await service.quizAnswer(body));

      case "quiz_continue":
        assertRateLimit("quiz", getClientKey(request), RATE_LIMITS.quiz);

        return ok(await service.quizContinue(body));
    }
  } catch (error) {
    return fail(error, "api/game");
  }
}
