import { z } from "zod";
import { MIN_BET, MAX_BET } from "../constants";

/**
 * Schema for bet placement validation.
 * Used by both Server Actions (Next.js) and Socket.IO event handlers.
 */
export const BetPlacementSchema = z.object({
  gameId: z.string().min(1, "Game ID required"),
  amount: z
    .number()
    .int("Bet must be a whole number")
    .min(MIN_BET, `Minimum bet is ${MIN_BET} coins`)
    .max(MAX_BET, `Maximum bet is ${MAX_BET} coins`),
});

export type BetPlacement = z.infer<typeof BetPlacementSchema>;

/**
 * Validate that a user can place a bet given their balance.
 */
export function canPlaceBet(
  availableBalance: number,
  betAmount: number
): { valid: boolean; error?: string } {
  if (betAmount < MIN_BET) {
    return { valid: false, error: `Minimum bet is ${MIN_BET} coins` };
  }
  if (betAmount > MAX_BET) {
    return { valid: false, error: `Maximum bet is ${MAX_BET} coins` };
  }
  if (betAmount > availableBalance) {
    return { valid: false, error: "Insufficient balance" };
  }
  if (!Number.isInteger(betAmount)) {
    return { valid: false, error: "Bet must be a whole number" };
  }
  return { valid: true };
}
