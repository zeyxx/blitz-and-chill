"use client";

import { useRef, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useGameStore } from "@/stores/game-store";

export default function MoveHistory() {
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
  const pairs: { num: number; white: string; black?: string }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      num: Math.floor(i / 2) + 1,
      white: moves[i]!.san,
      black: moves[i + 1]?.san,
    });
  }

  return (
    <div ref={scrollRef} className="overflow-y-auto max-h-64 scrollbar-thin">
      <div className="grid grid-cols-[2rem_1fr_1fr] gap-x-1 gap-y-0.5 text-sm font-mono p-2">
        {pairs.map((p) => (
          <div key={p.num} className="contents">
            <span className="text-muted text-right">{p.num}.</span>
            <span className="text-foreground px-1 rounded hover:bg-card-border/50 cursor-default">
              {p.white}
            </span>
            <span className="text-muted px-1 rounded hover:bg-card-border/50 cursor-default">
              {p.black ?? ""}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
