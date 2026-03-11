// ============ Wallet Types ============

export type TransactionType =
  | "signup_bonus"
  | "daily_reward"
  | "bet_place"
  | "bet_win"
  | "bet_refund"
  | "admin_credit"
  | "admin_debit";

export type BetStatus =
  | "pending"
  | "settled"
  | "refunded"
  | "cancelled";

export interface WalletBalance {
  /** Available balance (not frozen) */
  available: number;
  /** Amount frozen in active bets */
  frozen: number;
  /** Total = available + frozen */
  total: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Positive = credit, negative = debit */
  amount: number;
  /** Balance after this transaction */
  balanceAfter: number;
  description: string | null;
  /** Related gameId or betId */
  referenceId: string | null;
  createdAt: string;
}

export interface BetInfo {
  id: string;
  gameId: string;
  amount: number;
  status: BetStatus;
  payout: number | null;
  createdAt: string;
  settledAt: string | null;
}

// Constants re-exported from @blitzchill/shared/constants
