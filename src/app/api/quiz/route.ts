import { RATE_LIMITS } from "@/lib/server/config";
import { getGameService } from "@/lib/server/gameService";
import { fail, ok, readJsonBody } from "@/lib/server/http";
import { assertRateLimit, getClientKey } from "@/lib/server/rateLimit";
import { parseQuizRequest } from "@/lib/server/requestSchemas";

/* ========================================
   POST /api/quiz

   게임 상태가 "quiz" 일 때 쓴다. 응답은 QuizApiResponse (src/lib/server/contracts.ts).

   { action: "start",  sessionId, requestId }
     첫 문제를 내준다. 제한 시간은 이때부터 흐른다.
     다시 호출하면 지금 풀고 있는 문제를 돌려준다. (새로고침 복구용)

   { action: "answer", sessionId, requestId, questionId, selectedAnswer }
     selectedAnswer 는 1~4, 시간 안에 고르지 못했으면 null.
     마지막 문제를 채점하면 result(정답·해설)와 game(이어지는 게임 상태)이 함께 온다.

   정답과 해설은 퀴즈가 끝나기 전에는 응답에 들어가지 않는다.
======================================== */

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    assertRateLimit("quiz", getClientKey(request), RATE_LIMITS.quiz);

    const body = parseQuizRequest(await readJsonBody(request));
    const service = getGameService();

    if (body.action === "start") {
      return ok(await service.quizStart(body));
    }

    return ok(await service.quizAnswer(body));
  } catch (error) {
    return fail(error, "api/quiz");
  }
}
