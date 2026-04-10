/**
 * Socket server configuration constants.
 * Centralized to avoid magic numbers scattered across files.
 */

// --- Connection limits ---
export const MAX_CONNECTIONS_PER_IP = 10;

// --- Game room ---
export const DISCONNECT_GRACE_MS = 30_000;
export const MAX_TOTAL_GRACE_MS = 60_000;

// --- Game manager ---
export { GAME_ID_LENGTH } from "@blitzchill/shared";
export const STALE_GAME_TTL_MS = 30 * 60 * 1000; // 30 minutes

// --- Chat ---
export const MAX_CHAT_LENGTH = 200;

// --- Validation bounds ---
export const MAX_TIME_CONTROL_BASE = 10_800; // 3 hours in seconds
export const MAX_TIME_CONTROL_INCREMENT = 180; // 3 minutes in seconds
