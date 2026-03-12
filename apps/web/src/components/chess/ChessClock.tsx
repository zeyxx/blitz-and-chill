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
            ? "bg-danger-muted border border-danger"
            : isActive
              ? isCritical
                ? "bg-danger-muted border border-danger animate-pulse"
                : isLow
                  ? "bg-card border border-warning"
                  : "bg-card border border-success"
              : "bg-card border border-card-border"
        }
      `}
      aria-live="polite"
      aria-label={`${label} clock: ${formatTime(timeMs)}`}
    >
      <span className={`text-sm font-medium ${isActive ? "text-foreground" : "text-muted"}`}>
        {label}
      </span>
      <span
        className={`
          text-xl font-mono font-bold tabular-nums
          ${
            isFlagged
              ? "text-danger"
              : isActive
                ? isCritical
                  ? "text-danger"
                  : isLow
                    ? "text-warning"
                    : "text-foreground"
                : "text-muted"
          }
        `}
      >
        {isFlagged ? "0:00" : formatTime(timeMs)}
      </span>
    </div>
  );
}
