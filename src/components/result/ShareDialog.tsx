"use client";

import { useEffect, useState } from "react";
import { Check, Download, Link2, LoaderCircle, Share2 } from "lucide-react";

import GameDialog from "@/components/common/GameDialog";
import {
  drawShareCard,
  SHARE_HEIGHT,
  SHARE_WIDTH,
  sharePath,
  shareText,
} from "@/lib/client/shareCard";

import type { GameResultResponse } from "@/lib/server/contracts";

/* ========================================
   최애뺏기! - 결과 공유

   공유 이미지는 이 기기 안에서 만든다.
======================================== */

interface Card {
  file: File;
  url: string;
}

export default function ShareDialog({
  result,
  onClose,
}: {
  result: GameResultResponse;
  onClose: () => void;
}) {
  const [card, setCard] = useState<Card | null>(null);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let url: string | null = null;
    let disposed = false;

    drawShareCard(result).then(
      (blob) => {
        if (disposed) return;

        url = URL.createObjectURL(blob);

        setCard({
          url,
          file: new File([blob], `ntr-${result.ending.id}.png`, {
            type: "image/png",
          }),
        });
      },
      () => {
        if (!disposed) setFailed(true);
      }
    );

    return () => {
      disposed = true;

      if (url) URL.revokeObjectURL(url);
    };
  }, [result]);

  const link = () => new URL(sharePath(result), window.location.origin).href;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText(result)}\n${link()}`);
      setNotice("소개 글과 링크를 복사했습니다.");
    } catch {
      setNotice(`복사할 수 없는 브라우저입니다. 주소: ${link()}`);
    }
  };

  const share = async () => {
    const message = { text: shareText(result), url: link() };
    const files = card ? [card.file] : [];

    try {
      if (files.length > 0 && navigator.canShare?.({ files })) {
        await navigator.share({ ...message, files });
      } else if (navigator.share) {
        await navigator.share(message);
      } else {
        await copyLink();
      }
    } catch (error) {
      /* 공유 창을 그냥 닫은 것은 오류가 아니다. */
      if (error instanceof DOMException && error.name === "AbortError") return;

      await copyLink();
    }
  };

  return (
    <GameDialog title="결과 공유하기" onClose={onClose}>
      <div
        className="mt-3 flex w-full items-center justify-center overflow-hidden rounded-xl border-[3px] border-game-black bg-black/40"
        style={{ aspectRatio: `${SHARE_WIDTH} / ${SHARE_HEIGHT}` }}
      >
        {card ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={card.url}
            alt={shareText(result)}
            className="h-full w-full object-contain"
          />
        ) : failed ? (
          <p className="px-6 text-center text-sm font-bold text-white/80">
            이 브라우저에서는 이미지를 만들 수 없습니다. 링크로 공유해 주세요.
          </p>
        ) : (
          <LoaderCircle
            size={38}
            role="status"
            aria-label="공유 이미지 만드는 중"
            className="animate-spin text-cyan-300"
          />
        )}
      </div>

      <p className="mt-2 text-center text-xs font-bold text-white/70">
        이미지에는 게임 결과만 들어갑니다. 길게 눌러 저장할 수도 있습니다.
      </p>

      <button
        type="button"
        disabled={!card && !failed}
        onClick={share}
        className="game-button mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-xl border-4 border-game-black bg-[#FF5C93] text-lg font-black text-game-black"
      >
        <Share2 size={22} strokeWidth={3} />
        공유하기
      </button>

      <div className="mt-2 grid grid-cols-2 gap-2">
        {card ? (
          <a
            href={card.url}
            download={card.file.name}
            onClick={() => setNotice("이미지를 저장했습니다.")}
            className="game-button flex h-12 items-center justify-center gap-1.5 rounded-xl border-[3px] border-game-black bg-[#00E5FF] text-sm font-black text-game-black"
          >
            <Download size={19} strokeWidth={3} />
            이미지 저장
          </a>
        ) : (
          <span className="flex h-12 items-center justify-center rounded-xl border-[3px] border-game-black bg-white/20 text-sm font-black text-white/60">
            이미지 저장
          </span>
        )}

        <button
          type="button"
          onClick={copyLink}
          className="game-button flex h-12 items-center justify-center gap-1.5 rounded-xl border-[3px] border-game-black bg-game-yellow text-sm font-black text-game-black"
        >
          <Link2 size={19} strokeWidth={3} />
          링크 복사
        </button>
      </div>

      {notice && (
        <p
          role="status"
          className="mt-3 flex items-center justify-center gap-1.5 break-all text-center text-sm font-bold text-[#67FFBB]"
        >
          <Check size={17} strokeWidth={3.5} className="shrink-0" />
          {notice}
        </p>
      )}
    </GameDialog>
  );
}
