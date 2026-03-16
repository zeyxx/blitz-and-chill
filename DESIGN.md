# Chess & Chill — Technical Design

> Source of truth for architecture, data flow, and component responsibilities.
> Last verified against code: 2026-03-16 | 584 tests passing | 14,459 lines

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│  Browser (Client)                                    │
│                                                      │
│  Next.js 16 (App Router)                            │
│  ├── Pages (Server Components → Client Components)  │
│  ├── Zustand store (game state)                     │
│  ├── ChessEngine (chess.js wrapper)                 │
│  ├── StockfishManager (WASM Web Worker)             │
│  └── Socket.IO client (typed, singleton)            │
└──────────┬──────────────────────┬────────────────────┘
           │ REST (API routes)    │ WebSocket (Socket.IO)
           ▼                      ▼
┌──────────────────┐   ┌─────────────────────────────┐
│  Next.js Server  │   │  Socket.IO Server            │
│  (Cold Path)     │   │  (Hot Path)                  │
│  ├── API routes  │   │  ├── GameManager (Map)       │
│  ├── Better Auth │   │  ├── GameRoom (state machine)│
│  └── Prisma → DB │   │  ├── MatchmakingQueue       │
└────────┬─────────┘   │  ├── RateLimiter             │
         │              │  ├── Auth middleware          │
         │              │  └── Persistence (async)     │
         ▼              └──────────┬──────────────────┘
┌───────────────────┐              │ fire-and-forget
│  PostgreSQL       │◄─────────────┘
│  (Prisma ORM)     │
└───────────────────┘
```

### Meta-Principle

**"Every boundary is a latency boundary. On one side: fast, optimistic, local. On the other: slow, authoritative, persistent. Never mix them."**

| Path | Latency | Data lifetime | Tool |
|------|---------|---------------|------|
| **Hot** (active games) | <10ms | Minutes | In-memory Map on Socket.IO server |
| **Cold** (history, ratings) | <100ms | Permanent | PostgreSQL via Prisma |

---

## Package Structure

```
packages/
  shared/         @blitzchill/shared — types, validation, constants, Glicko-2
    src/
      types/        game.ts, events.ts
      validation/   chess.ts (chess.js wrappers)
      constants/    ratings.ts, time-controls.ts
      rating/       glicko2.ts (Mark Glickman's algorithm)

  db/             @blitzchill/db — Prisma client singleton
    prisma/         schema.prisma (6 tables)
    src/            client.ts (singleton export)

apps/
  web/            @blitzchill/web — Next.js 16 frontend
  socket-server/  @blitzchill/socket-server — Socket.IO game server
```

**Dependency rule**: shared ← db ← web, shared ← socket-server. No circular imports.

---

## Database Schema (Current: 6 tables)

```
User ──┬── Session        (Better Auth)
       ├── Account        (OAuth providers: Google, Discord)
       ├── Verification   (email verification)
       ├── Rating         (Glicko-2: rating, rd, volatility, gamesPlayed)
       └── Game           (whiteId, blackId, result, moves JSON, timeControl)
```

**Key design decisions:**
- Moves stored as `Json` array: `[{san, fen, timeMs}, ...]`
- Rating is 1:1 with User (single rating, not per time control)
- Game references User via `whiteId`/`blackId` (nullable for anonymous players)
- Indexed: `Rating(rating DESC)`, `Game(whiteId)`, `Game(blackId)`, `Game(createdAt)`

---

## Socket Server Architecture

### GameManager
- In-memory registry: `Map<gameId, GameRoom>`
- Socket-to-game mapping: `Map<socketId, gameId>`
- Stale game cleanup: 30-minute TTL via setInterval
- Game ID generation: 8-char random hex

### GameRoom (State Machine)
```
WAITING ──[2nd player joins]──> ACTIVE ──[checkmate/resign/timeout/draw]──> COMPLETED
                                  │
                                  ├──[disconnect]──> grace period (30s, 60s cap)
                                  └──[reconnect]──> ACTIVE (resume)
```

**Responsibilities:**
- chess.js instance (authoritative move validation)
- Clock management (Fischer increment, server-authoritative)
- Disconnect grace period tracking (per-player, capped)
- Draw offer state machine
- Move idempotence cache (prevents duplicate ACKs)

### MatchmakingQueue
- Sorted array by rating, O(k) binary search for pairing
- Rating range expansion: starts at ±100, expands ±50 every 15s, caps at ±400
- Per-stake queue isolation
- Idempotent join/leave

### Persistence Service
- `archiveGame()` — writes completed game to PostgreSQL (fire-and-forget)
- `updateRatings()` — computes Glicko-2 and upserts ratings
- Idempotence via `Set<string>` tracking (single-process only)
- Errors logged but never block gameplay

### Auth Middleware
- Reads session token from Socket.IO handshake `auth` field
- Validates against Prisma session table (checks expiry)
- Fails open: anonymous users get `userId = null`
- Sets `socket.data.userId` and `socket.data.username`

### Rate Limiter
- Per-socket, per-event sliding window
- Specific limits: game:move (5/1s), game:create (2/10s), game:chat:send (3/2s)
- Default fallback: 30/10s for unlisted events

### Server Constants (`constants.ts`)
All configurable values centralized:
- `DISCONNECT_GRACE_MS`, `MAX_TOTAL_GRACE_MS`
- `STALE_GAME_TTL_MS`, `GAME_ID_LENGTH`
- `MAX_CONNECTIONS_PER_IP`, `MAX_CHAT_LENGTH`
- `MAX_TIME_CONTROL_BASE`, `MAX_TIME_CONTROL_INCREMENT`

---

## Web App Architecture

### State Flow (Solo Mode)
```
ChessEngine ──> useChessGame ──> gameStore (Zustand) ──> Components
                    │
                    └── useStockfish ──> StockfishManager (Web Worker)
```

### State Flow (Online Mode)
```
useSocket ──> useGameState ──> ┐
useSocket ──> useGameActions ──┤──> useOnlineGame ──> Components
useSocket ──> useClock ────────┘
```

### Hook Responsibilities

| Hook | Lines | Role |
|------|-------|------|
| `useSocket` | ~50 | Singleton Socket.IO connection via `useSyncExternalStore` |
| `useGameState` | ~280 | Join game, subscribe to 12 events, manage lifecycle |
| `useGameActions` | ~60 | Emit moves, resign, draw offer/accept/decline |
| `useClock` | ~185 | Client-side clock tick via `requestAnimationFrame` |
| `useOnlineGame` | ~80 | Compose socket + state + actions |
| `useChessGame` | ~120 | Solo mode: chess.js + board interaction |
| `useStockfish` | ~40 | Stockfish lifecycle (init/getBestMove/cleanup) |
| `useMatchmaking` | ~100 | Queue join/leave, match found handler |
| `useSession` | ~30 | Better Auth session via `authClient` |

### Component Map

| Component | Role |
|-----------|------|
| `ChessBoard` | react-chessboard wrapper, legal move hints, orientation |
| `ChessClock` | Dual clock display with active indicator |
| `MoveHistory` | Scrollable notation, click-to-navigate |
| `GameInfo` | Player names, ratings, status |
| `GameOverDialog` | Result display, new game / rematch actions |
| `PromotionDialog` | Piece selection on pawn promotion |
| `GameSetup` | Time control selector, primary + secondary actions |
| `ChatPanel` | In-game chat with rate limiting, 200-char max |
| `DisconnectBanner` | SVG countdown for opponent disconnect |
| `ReviewBoard` | Post-game replay with keyboard nav + clickable move list |
| `LoginButtons` | Google + Discord OAuth buttons |
| `UserMenu` | Dropdown with profile link + logout |
| `Navbar` | Navigation + auth state + theme toggle |
| `ThemeToggle` | Cycle through N themes (extensible engine) |

### Page Routes

| Route | Auth | Type | Description |
|-------|------|------|-------------|
| `/[locale]` | No | Server | Landing / home |
| `/[locale]/play/solo` | No | Client | Solo vs Stockfish |
| `/[locale]/play/online` | No | Client | Matchmaking lobby |
| `/[locale]/play/online/[gameId]` | No | Client | Live game (spectator-aware) |
| `/[locale]/games` | Yes | Client | Game history (paginated) |
| `/[locale]/games/[gameId]` | No | Client | Game replay (ReviewBoard) |
| `/[locale]/leaderboard` | No | Client | Top 100 by rating |
| `/[locale]/profile` | Yes | Client | Own profile + stats |
| `/[locale]/profile/[userId]` | No | Client | Public profile |
| `/[locale]/login` | No | Client | Login page |

### API Routes

| Route | Auth | Description |
|-------|------|-------------|
| `/api/auth/[...all]` | — | Better Auth catch-all |
| `/api/games` | Yes | Game history (paginated, own games) |
| `/api/games/[gameId]` | No | Single game data (public) |
| `/api/leaderboard` | No | Top 100 ratings |
| `/api/profile` | Yes | Own profile + stats |
| `/api/profile/[userId]` | No | Public profile + stats |

---

## Security Model

### Headers (next.config.ts)
- **CSP**: `default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'`, `frame-ancestors 'none'`
- **X-Frame-Options**: DENY
- **X-Content-Type-Options**: nosniff
- **Referrer-Policy**: strict-origin-when-cross-origin
- **COOP/COEP**: only on `/stockfish/*` (for WASM multi-threading)

### CORS (socket-server)
- Explicit origin whitelist via callback (no wildcards)
- Multi-origin support via comma-separated `CORS_ORIGIN` env var
- Credentials enabled

### Input Validation
- Socket events: `isValidTimeControl()`, `isValidMoveData()`, `isValidGameId()`, `isValidChatMessage()`
- Chat sanitization: `sanitizeChatMessage()` strips bidi overrides, control chars, angle brackets
- Database: Prisma only (zero raw SQL)

### Auth
- Better Auth with Prisma adapter
- Google + Discord OAuth providers
- Session token in httpOnly cookie
- Socket.IO handshake: token in `auth` field, validated against session table
- Anonymous play allowed (fail-open middleware)

---

## Shared Package

### Types (`types/game.ts`, `types/events.ts`)
- `GameState`, `MoveData`, `MoveRecord`, `MoveResult`
- `TimeControl`, `GameConfig`, `ClockState`, `PlayerInfo`
- `ClientToServerEvents`, `ServerToClientEvents` (typed Socket.IO)
- `PieceColor`, `GameMode`, `GameStatus`, `GameResult`, `EndReason`

### Validation (`validation/chess.ts`)
- `createChessInstance()`, `applyMove()`, `getGameStatus()`
- `getCurrentTurn()`, `getLegalMoves()`, `isLegalMove()`
- Same chess.js logic on client and server (meta-pattern)

### Rating (`rating/glicko2.ts`)
- Full Glicko-2 implementation (Glickman's paper)
- Illinois volatility algorithm
- Scale conversion: 1500 base, 173.7 factor
- RD clamping: min 30, max 350
- Configurable tau (default 0.5)

### Constants
- `ratings.ts`: INITIAL_RATING (1500), INITIAL_RD (350), GLICKO2_TAU (0.5), matchmaking ranges
- `time-controls.ts`: bullet/blitz/rapid/classical presets with DEFAULT_TIME_CONTROL (5+3 blitz)

---

## i18n

- Library: `next-intl` with App Router support
- Languages: English (default) + French
- URL strategy: prefix-based (`/en/...`, `/fr/...`)
- Middleware: locale detection + redirect
- Messages: `messages/en.json`, `messages/fr.json`

---

## Themes

- N-theme engine (not hardcoded dark/light)
- CSS custom properties via `data-theme` attribute
- Registry pattern: `registry.ts` defines available themes
- Persisted via `next-themes` (localStorage)

---

## Testing Strategy

| Package | Tests | Duration | Strategy |
|---------|-------|----------|----------|
| shared | 50 | 763ms | Pure unit tests (chess logic, Glicko-2 math) |
| socket-server | 238 | 1.27s | Mocked DB (vitest alias), mock Socket.IO, e2e game lifecycle |
| web | 296 | 3.45s | Component tests (vitest + jsdom), hook tests with mock sockets |
| **Total** | **584** | **~5.5s** | |

**Key patterns:**
- DB mocked via vitest alias (`@blitzchill/db` → mock module)
- Socket.IO mocked with handler registry pattern
- Zero real DB calls in tests, zero side effects
- All tests can run in parallel

---

## Known Limitations

1. **Persistence idempotence** is `Set<string>` in memory — breaks with 2+ server replicas
2. **Session token TTL** is 7 days — should be 24h before wallet features
3. **`as any`** in 19 test locations (Socket.IO mock types) — acceptable but fragile
4. **Game.moves as JSON** — not queryable for opening statistics
5. **No structured logging** — console-based, no correlation IDs
6. **Middleware deprecated** — Next.js 16.1 renamed `middleware` to `proxy` (next-intl dependency)
