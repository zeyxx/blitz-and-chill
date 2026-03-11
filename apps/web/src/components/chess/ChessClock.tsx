"use client";

interface ChessClockProps {
  timeMs: number;
  isActive: boolean;
  label: string;
  side: "top" | "bottom";
}

function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);

  // Sub-second display when under 10 seconds
  if (totalSeconds < 10) {
    const tenths = Math.floor((totalSeconds % 1) * 10);
    return `${minutes}:${seconds.toString().padStart(2, "0")}.${tenths}`;
  }

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export default function ChessClock({
  timeMs,
  isActive,
  label,
  side,
}: ChessClockProps) {
  const totalSeconds = timeMs / 1000;
  const isLow = totalSeconds < 30 && totalSeconds > 0;
  const isCritical = totalSeconds < 10 && totalSeconds > 0;
  const isFlagged = timeMs <= 0;

  return (
    <div
      className={`
        flex items-center justify-between px-4 py-2.5 rounded-lg transition-all
        ${side === "top" ? "flex-row-reverse" : ""}
        ${
          isFlagged
            ? "bg-red-900/50 border border-red-800"
            : isActive
              ? isCritical
                ? "bg-red-900/30 border border-red-700 animate-pulse"
                : isLow
                  ? "bg-amber-900/30 border border-amber-700"
                  : "bg-zinc-800 border border-green-700"
              : "bg-zinc-900 border border-zinc-800"
        }
      `}
      aria-live="polite"
      aria-label={`${label} clock: ${formatTime(timeMs)}`}
    >
      <span className={`text-sm font-medium ${isActive ? "text-white" : "text-zinc-500"}`}>
        {label}
      </span>
      <span
        className={`
          text-xl font-mono font-bold tabular-nums
          ${
            isFlagged
              ? "text-red-400"
              : isActive
                ? isCritical
                  ? "text-red-400"
                  : isLow
                    ? "text-amber-400"
                    : "text-white"
                : "text-zinc-400"
          }
        `}
      >
        {isFlagged ? "0:00" : formatTime(timeMs)}
      </span>
    </div>
  );
}
