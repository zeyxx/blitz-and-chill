"use client";

import { useRef, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useGameStore } from "@/stores/game-store";
import type { MoveClassification } from "@blitzchill/shared";
import type { MoveCoachingInfo } from "@/hooks/useCoaching";

const CLASSIFICATION_DOTS: Record<MoveClassification, { color: string; title: string }> = {
  brilliant: { color: "text-cyan-400", title: "Brilliant" },
  best: { color: "text-green-400", title: "Best" },
  excellent: { color: "text-green-500", title: "Excellent" },
  good: { color: "text-green-600", title: "Good" },
  inaccuracy: { color: "text-yellow-400", title: "Inaccuracy" },
  mistake: { color: "text-orange-400", title: "Mistake" },
  blunder: { color: "text-red-500", title: "Blunder" },
};

interface MoveHistoryProps {
  classifications?: Map<number, MoveCoachingInfo>;
}

export default function MoveHistory({ classifications }: MoveHistoryProps) {
  const t = useTranslations("game");
  const moves = useGameStore((s) => s.moves);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [moves.length]);

  if (moves.length === 0) {
    return (
      <div className="text-muted text-sm italic p-3">
        {t("noMovesYet")}
      </div>
    );
  }

  // Group into pairs (white, black)
  const pairs: { num: number; white: string; black?: string; whiteIdx: number; blackIdx?: number }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      num: Math.floor(i / 2) + 1,
      white: moves[i]!.san,
      black: moves[i + 1]?.san,
      whiteIdx: i,
      blackIdx: i + 1 < moves.length ? i + 1 : undefined,
    });
  }

  const renderDot = (moveIndex: number) => {
    if (!classifications) return null;
    const info = classifications.get(moveIndex);
    if (!info) return null;
    const dot = CLASSIFICATION_DOTS[info.classification];
    return (
      <span className={`${dot.color} text-[10px] ml-0.5`} title={dot.title}>
        {"\u25CF"}
      </span>
    );
  };

  return (
    <div ref={scrollRef} className="overflow-y-auto h-full max-h-64 lg:max-h-none scrollbar-thin">
      <div className="grid grid-cols-[2rem_1fr_1fr] gap-x-1 gap-y-0.5 text-sm font-mono p-2">
        {pairs.map((p) => (
          <div key={p.num} className="contents">
            <span className="text-muted text-right">{p.num}.</span>
            <span className="text-foreground px-1 rounded hover:bg-card-border/50 cursor-default">
              {p.white}{renderDot(p.whiteIdx)}
            </span>
            <span className="text-muted px-1 rounded hover:bg-card-border/50 cursor-default">
              {p.black ?? ""}{p.blackIdx !== undefined && renderDot(p.blackIdx)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
