type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const currentLevel: LogLevel = (process.env.LOG_LEVEL as LogLevel) ?? "info";

function shouldLog(level: LogLevel): boolean {
  return LEVEL_ORDER[level] >= LEVEL_ORDER[currentLevel];
}

function formatMessage(level: LogLevel, tag: string, msg: string, data?: unknown): string {
  const ts = new Date().toISOString();
  const base = `${ts} [${level.toUpperCase()}] [${tag}] ${msg}`;
  return data !== undefined ? `${base} ${JSON.stringify(data)}` : base;
}

export const log = {
  debug(tag: string, msg: string, data?: unknown) {
    if (shouldLog("debug")) console.debug(formatMessage("debug", tag, msg, data));
  },
  info(tag: string, msg: string, data?: unknown) {
    if (shouldLog("info")) console.info(formatMessage("info", tag, msg, data));
  },
  warn(tag: string, msg: string, data?: unknown) {
    if (shouldLog("warn")) console.warn(formatMessage("warn", tag, msg, data));
  },
  error(tag: string, msg: string, data?: unknown) {
    if (shouldLog("error")) console.error(formatMessage("error", tag, msg, data));
  },
};
