/**
 * Sovereign analytics — anonymous, opt-out, rotated.
 *
 * - No userId stored, even when authenticated
 * - No IP captured server-side
 * - No User-Agent string — only coarse "mobile" | "desktop" enum
 * - SessionId = client-generated random uuid, rotated every 30 days
 * - localStorage opt-out flag respected
 * - Fire-and-forget; failures never surface
 */

const SESSION_KEY = "bc_analytics_session";
const OPTOUT_KEY = "bc_analytics_optout";
const SESSION_TTL_MS = 30 * 24 * 3600 * 1000; // 30 days

interface SessionData {
  id: string;
  createdAt: number;
}

function getOrCreateSession(): SessionData | null {
  if (typeof window === "undefined") return null;
  if (localStorage.getItem(OPTOUT_KEY) === "1") return null;

  const raw = localStorage.getItem(SESSION_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as SessionData;
      if (Date.now() - parsed.createdAt < SESSION_TTL_MS) return parsed;
    } catch {
      // fall through to regenerate
    }
  }

  const fresh: SessionData = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(fresh));
  return fresh;
}

function detectDevice(): "mobile" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  return /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "mobile" : "desktop";
}

export function trackEvent(name: string, payload?: Record<string, unknown>): void {
  const session = getOrCreateSession();
  if (!session) return; // opt-out

  try {
    fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        sessionId: session.id,
        device: detectDevice(),
        payload: payload ?? null,
      }),
      keepalive: true, // survive page unload
    }).catch(() => {}); // never surface
  } catch {
    // sync error path — never surface
  }
}

export function setAnalyticsOptOut(optOut: boolean): void {
  if (typeof window === "undefined") return;
  if (optOut) {
    localStorage.setItem(OPTOUT_KEY, "1");
    localStorage.removeItem(SESSION_KEY);
  } else {
    localStorage.removeItem(OPTOUT_KEY);
  }
}

export function isAnalyticsOptedOut(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(OPTOUT_KEY) === "1";
}
