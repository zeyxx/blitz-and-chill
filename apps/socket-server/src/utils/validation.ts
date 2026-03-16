import type { TimeControl, MoveData } from "@blitzchill/shared";
import { MAX_CHAT_LENGTH, MAX_TIME_CONTROL_BASE, MAX_TIME_CONTROL_INCREMENT } from "../constants.js";

const VALID_PRESETS = new Set(["bullet", "blitz", "rapid", "classical"]);

export function isValidTimeControl(tc: unknown): tc is TimeControl {
  if (!tc || typeof tc !== "object") return false;
  const t = tc as Record<string, unknown>;
  return (
    typeof t.base === "number" &&
    t.base > 0 &&
    t.base <= MAX_TIME_CONTROL_BASE &&
    typeof t.increment === "number" &&
    t.increment >= 0 &&
    t.increment <= MAX_TIME_CONTROL_INCREMENT &&
    typeof t.label === "string" &&
    typeof t.preset === "string" &&
    VALID_PRESETS.has(t.preset as string)
  );
}

export function isValidMoveData(data: unknown): data is MoveData {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  if (typeof d.from !== "string" || typeof d.to !== "string") return false;
  const squareRe = /^[a-h][1-8]$/;
  if (!squareRe.test(d.from) || !squareRe.test(d.to)) return false;
  if (d.promotion !== undefined && !["q", "r", "b", "n"].includes(d.promotion as string))
    return false;
  return true;
}

export function isValidGameId(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id.length <= 32;
}

/** Strip dangerous characters from chat messages (bidi overrides, angle brackets, control chars). */
export function sanitizeChatMessage(text: string): string {
  return text
    .replace(/[\u202A-\u202E\u2066-\u2069\u200F\u200E]/g, "") // bidi overrides
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")        // control chars (keep \n \r \t)
    .replace(/[<>]/g, "")                                       // angle brackets
    .trim();
}

export function isValidChatMessage(data: unknown): data is { text: string } {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  return (
    typeof d.text === "string" &&
    d.text.trim().length > 0 &&
    d.text.length <= MAX_CHAT_LENGTH
  );
}
