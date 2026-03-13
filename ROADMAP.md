# ChessMate — Roadmap & Gap Analysis

> Last updated: 2026-03-13
> State: Deployable beta (solo + online). In-memory only, no auth, no persistence.

---

## Uncomfortable Truths (Read This First)

Things the documentation got wrong or that need honest acknowledgment:

1. **Sovereignty gradient violated.** CRYSTAL-chessmate.md prescribes: solo → identity+persistence → social play. We built: solo → online multiplayer (no auth, no DB). The build order broke the gradient. This isn't fatal, but the CRYSTAL doc overpromises an order the code doesn't follow.

2. **Glicko-2 is computational theater.** The algorithm runs correctly, calculates `whiteRatingChange`/`blackRatingChange`, emits them in `game:over`... and the client ignores them. `useGameState.onGameOver` doesn't read rating changes. No persistence, no display. The calculation is correct but purposeless.

3. **Wallet system is dead code.** 3 files in `packages/shared` (types/wallet.ts, constants/wallet.ts, validation/bet.ts) — fully defined, zero imports anywhere in web or socket-server. `GameConfig.stake` is hardcoded to 0 in every game creation. This is cognitive overhead with zero value until Phase 4.

4. **Zero error boundaries.** No `error.tsx`, no `not-found.tsx`, no `loading.tsx` anywhere. An unhandled React error = blank page with no recovery. This is a P0 production gap.

5. **Console.log in production code.** `apps/socket-server/src/index.ts` logs every socket connection. No structured logging, no log levels, no way to silence in production.

6. **Test `as any` in mocks.** Socket server tests use `as any` to bypass TypeScript in mocks (~13 instances). If callback signatures change, tests won't catch the mismatch.

---

## Current State: What's Done

### Fully Functional
| Feature | Status | Notes |
|---|---|---|
| Solo vs Stockfish | DONE | 10 levels, promotion, all draw rules, random fallback |
| Online multiplayer | DONE | Socket.IO, authoritative server, clock sync |
| Matchmaking | DONE | Rating-based pairing, binary search, range expansion |
| Challenge links | DONE | Create game, share URL, join as opponent |
| In-game chat | DONE | Socket.IO, rate-limited, 200-char max, validation |
| Game review | DONE | Post-game replay, keyboard nav, clickable move list |
| Draw offers | DONE | Offer/accept/decline, clears on move |
| Resign | DONE | Triggers game over with correct result |
| Spectators | DONE | Join as spectator, count broadcast |
| Disconnect recovery | DONE | 30s grace period, 60s total cap, reconnect |
| Promotion dialog | DONE | q/r/b/n selection, solo + online |
| Clock system | DONE | rAF client clock (solo), server-authoritative (online) |
| i18n (EN/FR) | DONE | next-intl, all UI strings translated |
| Theming | DONE | 3 themes, persisted via next-themes localStorage |
| Rate limiting | DONE | Per-socket, per-event, on all handlers |
| Per-IP connection limit | DONE | Max 10 sockets per IP |
| Glicko-2 calculation | DONE | Full algorithm, rating changes emitted on game over |
| CI | DONE | GitHub Actions: type-check + test + build |
| Tests | DONE | 603 passing (69 shared + 238 socket-server + 296 web) |

### Shared Package Exports (defined, not all consumed)
| Export | Used? | Notes |
|---|---|---|
| Game types (GameState, MoveData, etc.) | YES | Core of everything |
| Socket events (ClientToServer, ServerToClient) | YES | All wired |
| ChatMessage type | YES | Chat handler + ChatPanel |
| Rating constants (INITIAL_RATING, MATCHMAKING_*) | YES | All used in MatchmakingQueue + room-events |
| Glicko-2 algorithm | YES | Calculated on game end |
| Time control constants | YES | Validation + GameSetup |
| **Wallet types** (WalletBalance, Transaction, BetInfo) | **NO** | Defined, zero consumers |
| **Wallet constants** (SIGNUP_BONUS, MIN_BET, MAX_BET) | **NO** | Defined, zero consumers |
| **Bet validation** (BetPlacementSchema, canPlaceBet) | **NO** | Defined, zero consumers |
| RD_DECAY_PERIOD_DAYS | **NO** | Only in constants file |
| PROVISIONAL_GAME_COUNT | **NO** | Only in constants file |

---

## What's Missing: The Full Gap List

### CRITICAL — Required for Production

#### 1. Database & Persistence
**Impact**: Server restart = all games, ratings, and state lost.

Missing:
- No ORM / schema (no Prisma, Drizzle, or raw SQL)
- No PostgreSQL / SQLite / any database
- No Redis for crash recovery
- No migrations infrastructure
- No `DATABASE_URL` in env

Needed tables (minimum):
- `users` — id, username, email, auth provider, created_at
- `ratings` — user_id, rating, rd, volatility, games_played
- `games` — id, white_id, black_id, result, end_reason, pgn, time_control, created_at
- `game_moves` — game_id, move_number, san, fen, time_spent_ms (or store as JSONB array)

Architecture decision (from CRYSTAL-chessmate.md):
- **Hot path**: In-memory Map on Socket.IO server (current, correct)
- **Warm path**: Redis snapshots every N moves (missing)
- **Cold path**: PostgreSQL via Prisma on game completion (missing)

#### 2. Authentication & User Accounts
**Impact**: Every player is anonymous `Guest-XXXX`. No persistent identity.

Missing:
- No auth library (Better Auth recommended per CRYSTAL analysis)
- No OAuth providers (Google, Discord, GitHub)
- No session management
- No JWT/token for Socket.IO handshake
- No user profile pages
- No username selection
- No login/register UI

Architecture decision: Lazy auth (play first, register later). The landing page should allow immediate play without signup.

#### 3. Rating Persistence
**Impact**: Glicko-2 is calculated but starts fresh every session. Ratings are meaningless.

Missing:
- No storage of rating/RD/volatility between sessions
- No rating history tracking
- No leaderboard
- `PlayerInfo.rating` always starts at 1500/350 from `anonPlayer()`
- RD decay during inactivity not implemented (constant defined but unused)
- Provisional rating handling not implemented (constant defined but unused)

Depends on: Database (#1) + Auth (#2)

#### 4. Game History Persistence
**Impact**: Completed games are deleted after 30min cleanup. No replay of past games.

Missing:
- No game archival on completion (GameManager deletes stale rooms)
- No PGN export
- No game history page
- No game lookup by ID after room is cleaned up
- No per-player game archive

Depends on: Database (#1) + Auth (#2)

---

### HIGH — Important for Real-World Use

#### 5. Wallet & Betting System
**Impact**: `GameConfig.stake` exists but is hardcoded to 0. Full type system defined in shared but zero implementation.

Defined but unused:
- `packages/shared/src/types/wallet.ts` — TransactionType, BetStatus, WalletBalance, Transaction, BetInfo
- `packages/shared/src/constants/wallet.ts` — SIGNUP_BONUS(1000), DAILY_REWARD(50), MIN_BET(10), MAX_BET(500)
- `packages/shared/src/validation/bet.ts` — BetPlacementSchema (Zod), canPlaceBet()

Missing implementation:
- No wallet database table
- No transaction ledger (double-entry recommended)
- No wallet API endpoints
- No wallet UI (balance display, history)
- No stake selection in GameSetup
- No stake validation before game start
- No escrow on active bets
- No payout logic on game completion
- No refund logic on abandoned games
- No signup bonus grant
- No daily reward system

Depends on: Database (#1) + Auth (#2)

#### 6. Anti-Cheat (Tier 1)
**Impact**: No protection against engine-assisted play. Required before betting.

Missing (entire system):
- No server-side Stockfish for post-game analysis
- No ACPL (Average Centipawn Loss) tracking
- No engine match rate detection (T1/T2/T3)
- No move time analysis
- No player baseline database
- No suspicion scoring
- No review queue
- No tab-switch logging (Page Visibility API)

Architecture (from CRYSTAL-chessmate.md):
- Native Stockfish binary via `child_process.spawn()`, pool of 2-4 processes
- Post-game batch analysis (not real-time)
- Tier 1 ships with competitive play, Tier 2 before betting

Depends on: Database (#1) + Auth (#2)

#### 7. Error Boundaries & Recovery UI
**Impact**: Unhandled errors crash the page. No 404 page. No loading states.

Missing files:
- `apps/web/src/app/[locale]/error.tsx`
- `apps/web/src/app/[locale]/not-found.tsx`
- `apps/web/src/app/[locale]/play/error.tsx`
- `apps/web/src/app/[locale]/play/solo/error.tsx`
- `apps/web/src/app/[locale]/play/online/error.tsx`
- `apps/web/src/app/[locale]/play/online/[gameId]/error.tsx`
- `apps/web/src/app/[locale]/play/loading.tsx` (optional but nice)

#### 8. Deployment Infrastructure
**Impact**: No way to deploy to production.

Missing:
- No Dockerfile / docker-compose
- No deployment guide
- No CD pipeline (CI exists, no deploy step)
- No health check endpoints
- No logging/monitoring (Sentry, etc.)
- No `NODE_ENV` handling
- Socket server needs a host (Railway, Fly.io, Render)

Current env vars (.env.example):
```
PORT=3001
CORS_ORIGIN=http://localhost:3000
NEXT_PUBLIC_SOCKET_URL=http://localhost:3001
```

Missing env vars for production:
```
DATABASE_URL=
REDIS_URL=
AUTH_SECRET=
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
AUTH_DISCORD_ID=
AUTH_DISCORD_SECRET=
NODE_ENV=
LOG_LEVEL=
SENTRY_DSN=
```

---

### MEDIUM — Quality of Life

#### 9. Missing Pages & Routes
- `/profile` or `/account` — user settings, stats
- `/leaderboard` — top players by rating
- `/games/history` — past games with replay
- `/wallet` — balance, transactions (depends on #5)
- `/spectate` — watch live games (partially exists via spectator join)

#### 10. API Routes (REST Layer)
Currently all communication is Socket.IO. Missing REST endpoints for:
- `GET /api/user/profile` — user info
- `GET /api/user/games` — game history
- `GET /api/user/stats` — win/loss/draw stats
- `GET /api/leaderboard` — top players
- `GET /api/game/:id` — game details + PGN
- `POST /api/wallet/balance` — wallet state

#### 11. Spectator Polish
Working: join, count broadcast, view board.
Missing:
- Spectator-only UI indicator
- Spectator list (who's watching)
- Spectator chat restrictions (currently can chat as "Spectator")

#### 12. State Persistence on Refresh
- Game state (Zustand) lost on page refresh
- No localStorage hydration for in-progress solo games
- Online games can rejoin via URL, but solo games are lost

---

### LOW — Polish & Future

#### 13. Mobile UX Polish
- Touch target optimization (44px minimum)
- Tap-to-select + tap-to-place (not just drag)
- Haptic feedback
- Gesture conflicts (Android back swipe)
- Board orientation lock during games

#### 14. Social Features
- Discord Rich Presence (show live game)
- Post-game co-review (walk through game together)
- Spectator reactions / move predictions
- Friend list / follow system

#### 15. PWA / Offline
- Service worker for offline solo play
- Cache Stockfish WASM
- Offline queue for moves

#### 16. Advanced Review
- Engine evaluation bar
- Opening database integration
- Computer suggestions per move
- Annotation tools

#### 17. Notifications
- In-app toast notifications
- Challenge received notifications
- Game invite push notifications

#### 18. Admin Panel
- User management
- Game moderation
- Anti-cheat review queue
- Wallet admin operations (matches `admin_credit`/`admin_debit` in TransactionType)

---

## Recommended Build Order

Based on the sovereignty gradient from CRYSTAL-chessmate.md:

```
Phase 3: Identity + Persistence (CRITICAL)
├── 3A: PostgreSQL + Prisma schema (users, ratings, games)
├── 3B: Better Auth (Google + Discord OAuth, lazy registration)
├── 3C: JWT handshake for Socket.IO (link sessions to sockets)
├── 3D: Rating persistence (Glicko-2 stored, leaderboard)
├── 3E: Game archival (store on completion, history page)
└── 3F: Error boundaries + loading states

Phase 4: Social Stakes (HIGH)
├── 4A: Wallet system (DB schema, API, UI)
├── 4B: Stake selection in GameSetup + matchmaking
├── 4C: Escrow + payout + refund logic
├── 4D: Profile page + stats
└── 4E: Leaderboard

Phase 5: Anti-Cheat + Trust (HIGH)
├── 5A: Server-side Stockfish (native binary, process pool)
├── 5B: Post-game ACPL + engine match analysis
├── 5C: Player baseline tracking
├── 5D: Suspicion scoring + review queue
└── 5E: Anti-collusion (IP/fingerprint)

Phase 6: Deploy + Scale
├── 6A: Docker + docker-compose
├── 6B: CD pipeline (GitHub Actions → Railway/Fly.io)
├── 6C: Redis for crash recovery + Socket.IO adapter
├── 6D: Monitoring (Sentry, health checks)
└── 6E: PWA + mobile polish
```

---

## Test Coverage

| Package | Test Files | Tests | Coverage Focus |
|---|---|---|---|
| shared | 4 | 69 | Validation, types, Glicko-2 |
| socket-server | 11 | 238 | GameRoom, GameManager, handlers, e2e, matchmaking |
| web | 20 | 296 | Components, hooks, store, engine, themes, i18n |
| **Total** | **35** | **603** | |

Missing test coverage:
- Wallet calculations (no implementation yet)
- Auth flows (no implementation yet)
- Database queries (no database yet)
- Error boundary rendering
- Reconnection edge cases (partial)
