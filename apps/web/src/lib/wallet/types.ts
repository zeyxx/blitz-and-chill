export type Archetype =
  | 'Fantôme'
  | 'Barbare'
  | 'Sniper'
  | 'Chercheur'
  | 'Attaquant'
  | 'Défenseur'
  | 'Équilibré'
  | 'Speedrunner'
  | 'Calculateur';

export type PlayerSignals = {
  time: number;           // 0-100
  variance: number;       // 0-100
  aggression: number;     // 0-100
  resign_rate: number;    // 0-100
  game_length: number;    // 0-100
  opening_speed: number;  // 0-100
};

export type Badge = {
  archetype: Archetype;
  confidence: number;       // 0-1
  signals: PlayerSignals;
  gamesAnalyzed: number;
};

export type BadgeResponse = {
  address: string;
  hasBalance: boolean;
  badge?: Badge;
  error?: string;
};

export type WalletState = {
  address: string | null;
  isConnected: boolean;
  badge: Badge | null;
  badgeFetchedAt: number | null;
  isLoading: boolean;
  error: string | null;
};
