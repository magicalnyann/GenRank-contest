"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";

import { buttonStyle } from "@/components/common/buttonStyle";
import { Section } from "@/components/duel/PageParts";
import { friendMessage } from "@/lib/game/friendMessage";
import { isWin } from "@/lib/game/resultStory";

import type { GameResultResponse } from "@/lib/server/contracts";
import type { Stage } from "@/types/game";

/* ========================================
   최애뺏기! - 말다툼하던 친구에게 보낼 글

   게임에서 통한 말과, 같은 질문에 AI 가 실제로 한 답을 한 번에 복사한다.
   게임을 연 까닭(친구와의 말다툼)으로 곧바로 돌아가게 하는 자리다.
======================================== */

export default function SendToFriend({
  result,
  stage,
}: {
  result: GameResultResponse;
  stage: Stage;
}) {
  const [notice, setNotice] = useState<string | null>(null);

  /* 복사할 수 없는 브라우저에서는 글을 골라 둘 수 있게 보여 준다. */
  const [shownText, setShownText] = useState<string | null>(null);

  const isSuccess = isWin(result.endingType);

  const build = (origin: string) =>
    friendMessage({ ...result, isSuccess }, stage, origin);

  /* 화면에 보이는 조각(통한 말, AI 답, 출처)은 사이트 주소와 상관없다. */
  const message = build("");

  if (!message) return null;

  /* 글 끝의 "직접 설득해 보기" 주소는 지금 열려 있는 사이트의 것이어야 한다.
     사이트 주소 설정(SITE_URL)은 서버에서만 읽히므로 누른 순간의 주소를 쓴다. */
  const textNow = () => build(window.location.origin)?.text ?? message.text;

  const copy = async () => {
    const text = textNow();

    try {
      await navigator.clipboard.writeText(text);
      setNotice("복사했습니다. 대화방에 붙여 넣으세요.");
    } catch {
      setShownText(text);
      setNotice("복사할 수 없는 브라우저입니다. 아래 글을 길게 눌러 복사해 주세요.");
    }
  };

  const send = async () => {
    try {
      await navigator.share({ text: textNow() });
    } catch (error) {
      /* 공유 창을 그냥 닫은 것은 오류가 아니다. */
      if (error instanceof DOMException && error.name === "AbortError") return;
      await copy();
    }
  };

  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  /* 그 브랜드를 꺼낸 AI 가 없는 주에는 옮길 답이 없고 순위만 붙는다.
     없는 답을 붙였다고 적지 않는다. */
  const title = isSuccess
    ? "말다툼하던 친구에게 보낼 글"
    : message.hasAnswer
      ? "친구에게 보낼 AI 답변"
      : "친구에게 보낼 AI 추천 순위";

  const about = message.hasAnswer
    ? message.line
      ? "통한 말에, 같은 질문에 AI가 실제로 한 답을 붙였습니다."
      : "같은 질문에 AI가 실제로 한 답입니다. 다음 판에 증거로 내밀 수도 있습니다."
    : message.evidence.length === 0
      ? "이번 판에 통한 말입니다."
      : message.line
        ? "통한 말에 이번 주 AI 추천 순위를 붙였습니다. 이번 주에는 옮길 AI 답이 없습니다."
        : "이번 주 AI 추천 순위입니다. 이번 주에는 옮길 AI 답이 없습니다.";

  return (
    <Section title={title}>
      <p className="text-[15px] font-bold leading-relaxed">{about}</p>

      <div className="mt-3 rounded-2xl border-4 border-game-black bg-white p-3.5 shadow-[0_5px_0_#100b19]">
        {message.line && (
          <p className="break-words text-base font-black leading-relaxed">
            “{message.line}”
          </p>
        )}

        {message.evidence.length > 0 && (
          <ul
            className={`space-y-1 text-[15px] font-bold leading-relaxed ${
              message.line ? "mt-2 border-t-2 border-game-black/15 pt-2" : ""
            }`}
          >
            {message.evidence.map((line) => (
              <li key={line} className="break-words">
                {line}
              </li>
            ))}
          </ul>
        )}

        {message.sourceUrl && (
          <p className="mt-2 text-xs font-bold leading-snug">
            <a
              href={message.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all underline underline-offset-2"
            >
              출처 GenRank.com {message.sourceUrl.replace(/^https:\/\//, "")}
            </a>
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copy}
          className={`${buttonStyle("mint")} min-w-0 flex-1`}
        >
          <Copy aria-hidden="true" size={19} strokeWidth={3} />글 복사하기
        </button>

        {canShare && (
          <button
            type="button"
            onClick={send}
            className={`${buttonStyle("white")} min-w-0 flex-1`}
          >
            <Share2 aria-hidden="true" size={19} strokeWidth={3} />
            대화방으로 보내기
          </button>
        )}
      </div>

      {notice && (
        <p
          role="status"
          className="mt-3 flex items-start gap-1.5 text-sm font-bold leading-snug"
        >
          <Check
            aria-hidden="true"
            size={17}
            strokeWidth={3.5}
            className="mt-px shrink-0"
          />
          {notice}
        </p>
      )}

      {shownText !== null && (
        <textarea
          readOnly
          rows={8}
          value={shownText}
          aria-label="친구에게 보낼 글"
          onFocus={(event) => event.currentTarget.select()}
          className="mt-3 w-full rounded-xl border-[3px] border-game-black bg-white p-3 text-sm font-bold leading-relaxed text-game-black"
        />
      )}
    </Section>
  );
}
