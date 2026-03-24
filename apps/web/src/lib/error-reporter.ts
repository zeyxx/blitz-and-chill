/**
 * Lightweight error reporter.
 * Captures uncaught errors + unhandled rejections.
 * Logs structured data that can be wired to any backend (Sentry, custom API, etc.)
 *
 * Usage: call `initErrorReporter()` once in the root layout client component.
 */

interface ErrorReport {
  type: "error" | "unhandled-rejection" | "react-boundary";
  message: string;
  stack?: string;
  componentStack?: string;
  timestamp: string;
  url: string;
  userAgent: string;
}

let initialized = false;

function report(data: ErrorReport): void {
  // In dev: structured console
  if (process.env.NODE_ENV === "development") {
    console.error("[ErrorReporter]", data.type, data.message, data);
    return;
  }

  // In prod: could POST to /api/errors or external service
  // For now, structured console.error so Vercel logs capture it
  console.error(JSON.stringify(data));
}

export function reportError(
  error: Error,
  context?: { componentStack?: string; type?: ErrorReport["type"] },
): void {
  report({
    type: context?.type ?? "error",
    message: error.message,
    stack: error.stack,
    componentStack: context?.componentStack,
    timestamp: new Date().toISOString(),
    url: typeof window !== "undefined" ? window.location.href : "",
    userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
  });
}

export function initErrorReporter(): void {
  if (typeof window === "undefined" || initialized) return;
  initialized = true;

  window.addEventListener("error", (event) => {
    report({
      type: "error",
      message: event.message,
      stack: event.error?.stack,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent,
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    const error = event.reason;
    report({
      type: "unhandled-rejection",
      message: error?.message ?? String(error),
      stack: error?.stack,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent,
    });
  });
}
