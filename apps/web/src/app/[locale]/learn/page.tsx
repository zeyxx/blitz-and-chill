"use client";

import { useState, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";

type PieceKey = "pawn" | "rook" | "knight" | "bishop" | "queen" | "king";

const LESSONS: { key: PieceKey; icon: string; initialFen: string; square: string }[] = [
  { key: "pawn",   icon: "♙", initialFen: "8/8/8/8/8/8/4P3/4K2k w - - 0 1", square: "e2" },
  { key: "rook",   icon: "♖", initialFen: "8/8/8/8/3R4/8/8/4K2k w - - 0 1", square: "d4" },
  { key: "knight", icon: "♘", initialFen: "8/8/8/8/3N4/8/8/4K2k w - - 0 1", square: "d4" },
  { key: "bishop", icon: "♗", initialFen: "8/8/8/8/3B4/8/8/4K2k w - - 0 1", square: "d4" },
  { key: "queen",  icon: "♕", initialFen: "8/8/8/8/3Q4/8/8/4K2k w - - 0 1", square: "d4" },
  { key: "king",   icon: "♔", initialFen: "8/8/8/8/4K3/8/8/7k w - - 0 1",   square: "e4" },
];

function PieceLesson({ lessonKey, initialFen, square }: { lessonKey: PieceKey; initialFen: string; square: string }) {
  const t = useTranslations("learn");
  const [fen, setFen] = useState(initialFen);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);

  const chess = useMemo(() => new Chess(initialFen), [initialFen]);

  // Recompute chess from current fen
  const getChess = useCallback(() => {
    const c = new Chess(fen);
    return c;
  }, [fen]);

  const legalTargets = useMemo(() => {
    if (!selectedSquare) return [];
    try {
      const c = getChess();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return c.moves({ square: selectedSquare as any, verbose: true }).map((m: any) => m.to);
    } catch {
      return [];
    }
  }, [selectedSquare, getChess]);

  const squareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};
    if (selectedSquare) {
      styles[selectedSquare] = { backgroundColor: "rgba(20, 85, 200, 0.4)" };
    }
    for (const sq of legalTargets) {
      styles[sq] = {
        background: "radial-gradient(circle, rgba(245,158,11,0.5) 28%, transparent 28%)",
      };
    }
    return styles;
  }, [selectedSquare, legalTargets]);

  const handleSquareClick = useCallback(({ square: sq }: { piece: unknown; square: string }) => {
    const c = getChess();
    if (selectedSquare && legalTargets.includes(sq)) {
      // Move
      try {
        c.move({ from: selectedSquare, to: sq });
        setFen(c.fen());
      } catch {
        // invalid — reset
        setFen(initialFen);
        chess.load(initialFen);
      }
      setSelectedSquare(null);
    } else {
      const moves = c.moves({ square: sq as Parameters<Chess["moves"]>[0]["square"], verbose: true });
      if (moves.length > 0) {
        setSelectedSquare(sq);
      } else {
        setSelectedSquare(null);
      }
    }
  }, [selectedSquare, legalTargets, getChess, initialFen, chess]);

  const handleDrop = useCallback(({ sourceSquare: from, targetSquare: to }: { piece: unknown; sourceSquare: string; targetSquare: string | null }) => {
    if (!to) return false;
    try {
      const c = getChess();
      c.move({ from, to });
      setFen(c.fen());
      setSelectedSquare(null);
      return true;
    } catch {
      return false;
    }
  }, [getChess]);

  const reset = useCallback(() => {
    setFen(initialFen);
    setSelectedSquare(null);
  }, [initialFen]);

  // Auto-select the piece's square on mount / lesson change
  // Auto-select piece square on mount
  useMemo(() => { setSelectedSquare(square); }, [square]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
      <div style={{ width: "min(85vw, 440px)", aspectRatio: "1" }}>
        <Chessboard
          options={{
            position: fen,
            boardOrientation: "white",
            onSquareClick: handleSquareClick,
            onPieceDrop: handleDrop,
            squareStyles,
            boardStyle: { borderRadius: "4px", boxShadow: "0 4px 24px rgba(0,0,0,0.3)" },
          }}
        />
      </div>
      <p style={{ color: "var(--color-cream-50)", opacity: 0.55, fontSize: "0.8rem", margin: 0 }}>
        {t("tryIt")}
      </p>

      <button
        onClick={reset}
        style={{
          padding: "0.3rem 0.9rem",
          background: "transparent",
          border: "1px solid color-mix(in srgb, var(--color-cream-50) 25%, transparent)",
          borderRadius: "4px",
          color: "var(--color-cream-50)",
          opacity: 0.6,
          fontSize: "0.78rem",
          cursor: "pointer",
        }}
      >
        ↺ Reset
      </button>
    </div>
  );
}

export default function LearnPage() {
  const t = useTranslations("learn");
  const searchParams = useSearchParams();
  const [active, setActive] = useState(0);

  // Get the ?next param (validated to prevent open redirects)
  const nextParam = searchParams.get("next");
  const safeNext = nextParam?.startsWith("/invite/") ? nextParam : null;

  const lesson = LESSONS[active]!;

  return (
    <div
      className="min-h-[calc(100vh-3.5rem)] flex flex-col items-center py-8 px-4 gap-6"
      style={{ background: "var(--color-forest-950)" }}
    >
      <div style={{ textAlign: "center" }}>
        <h1 className="t-heading" style={{ color: "var(--color-cream-50)", fontSize: "clamp(1.4rem, 4vw, 2rem)" }}>
          {t("title")}
        </h1>
        <p style={{ color: "var(--color-cream-50)", opacity: 0.55, fontSize: "0.9rem", marginTop: "0.4rem" }}>
          {t("subtitle")}
        </p>
      </div>

      {/* Piece selector */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "center" }}>
        {LESSONS.map((l, i) => (
          <button
            key={l.key}
            onClick={() => setActive(i)}
            style={{
              padding: "0.4rem 0.85rem",
              borderRadius: "6px",
              border: "1px solid",
              borderColor: i === active
                ? "var(--color-amber-500)"
                : "color-mix(in srgb, var(--color-cream-50) 20%, transparent)",
              background: i === active
                ? "color-mix(in srgb, var(--color-amber-500) 15%, transparent)"
                : "transparent",
              color: i === active ? "var(--color-amber-500)" : "var(--color-cream-50)",
              fontSize: "0.9rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
              transition: "all 0.15s",
            }}
          >
            <span style={{ fontSize: "1.1rem" }}>{l.icon}</span>
            <span>{t(`pieces.${l.key}.name` as Parameters<typeof t>[0])}</span>
          </button>
        ))}
      </div>

      {/* Active lesson */}
      <div
        style={{
          background: "var(--color-forest-900)",
          borderRadius: "12px",
          padding: "1.5rem",
          maxWidth: "520px",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <span style={{ fontSize: "2rem" }}>{lesson.icon}</span>
          <div>
            <h2 style={{ color: "var(--color-amber-500)", fontSize: "1.2rem", fontWeight: 600, margin: 0 }}>
              {t(`pieces.${lesson.key}.name` as Parameters<typeof t>[0])}
            </h2>
            <p style={{ color: "var(--color-cream-50)", opacity: 0.7, fontSize: "0.875rem", margin: "0.2rem 0 0" }}>
              {t(`pieces.${lesson.key}.desc` as Parameters<typeof t>[0])}
            </p>
          </div>
        </div>

        <PieceLesson key={lesson.key} lessonKey={lesson.key} initialFen={lesson.initialFen} square={lesson.square} />
      </div>

      {/* Prev / Next */}
      <div style={{ display: "flex", gap: "1rem" }}>
        <button
          onClick={() => setActive((a) => Math.max(0, a - 1))}
          disabled={active === 0}
          style={{
            padding: "0.5rem 1.2rem",
            borderRadius: "6px",
            border: "1px solid color-mix(in srgb, var(--color-cream-50) 20%, transparent)",
            background: "transparent",
            color: "var(--color-cream-50)",
            opacity: active === 0 ? 0.3 : 0.8,
            cursor: active === 0 ? "not-allowed" : "pointer",
            fontSize: "0.875rem",
          }}
        >
          ← {t("prev")}
        </button>
        <button
          onClick={() => setActive((a) => Math.min(LESSONS.length - 1, a + 1))}
          disabled={active === LESSONS.length - 1}
          style={{
            padding: "0.5rem 1.2rem",
            borderRadius: "6px",
            border: "1px solid color-mix(in srgb, var(--color-amber-500) 40%, transparent)",
            background: "color-mix(in srgb, var(--color-amber-500) 10%, transparent)",
            color: "var(--color-amber-500)",
            opacity: active === LESSONS.length - 1 ? 0.3 : 1,
            cursor: active === LESSONS.length - 1 ? "not-allowed" : "pointer",
            fontSize: "0.875rem",
            fontWeight: 600,
          }}
        >
          {t("next")} →
        </button>
      </div>

      {/* Progress dots */}
      <div style={{ display: "flex", gap: "0.4rem" }}>
        {LESSONS.map((_, i) => (
          <div
            key={i}
            style={{
              width: i === active ? "20px" : "6px",
              height: "6px",
              borderRadius: "3px",
              background: i === active ? "var(--color-amber-500)" : "color-mix(in srgb, var(--color-cream-50) 25%, transparent)",
              transition: "width 0.2s",
            }}
          />
        ))}
      </div>

      {/* Invite CTA — show when on last lesson and ?next param is present */}
      {safeNext && active === LESSONS.length - 1 && (
        <div style={{ marginTop: "1rem" }}>
          <Link
            href={safeNext}
            style={{
              display: "inline-block",
              padding: "0.5rem 1.2rem",
              borderRadius: "6px",
              border: "1px solid color-mix(in srgb, var(--color-amber-500) 40%, transparent)",
              background: "color-mix(in srgb, var(--color-amber-500) 10%, transparent)",
              color: "var(--color-amber-500)",
              textDecoration: "none",
              fontSize: "0.875rem",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            {t("invite.learnCta")}
          </Link>
        </div>
      )}
    </div>
  );
}
