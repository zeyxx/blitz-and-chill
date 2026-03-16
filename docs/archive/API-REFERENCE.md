# Blitz & Chill — Shared Types Reference

## Table of Contents

### Interfaces

- [WalletBalance](#walletbalance)
- [Transaction](#transaction)
- [BetInfo](#betinfo)
- [MoveData](#movedata)
- [MoveRecord](#moverecord)
- [TimeControl](#timecontrol)
- [GameConfig](#gameconfig)
- [ClockState](#clockstate)
- [PlayerInfo](#playerinfo)
- [GameState](#gamestate)
- [MoveResult](#moveresult)
- [ClientToServerEvents](#clienttoserverevents)
- [ServerToClientEvents](#servertoclientevents)

### Types

- [BetPlacement](#betplacement)
- [TransactionType](#transactiontype)
- [BetStatus](#betstatus)
- [PieceColor](#piececolor)
- [Square](#square)
- [GameMode](#gamemode)
- [TimeControlPreset](#timecontrolpreset)
- [GameStatus](#gamestatus)
- [GameResult](#gameresult)
- [EndReason](#endreason)

### Functions

- [createChessInstance()](#createchessinstance)
- [isLegalMove()](#islegalmove)
- [applyMove()](#applymove)
- [getGameStatus()](#getgamestatus)
- [getLegalMoves()](#getlegalmoves)
- [getCurrentTurn()](#getcurrentturn)
- [canPlaceBet()](#canplacebet)

---

## WalletBalance

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| available | `number` | ✓ | Available balance (not frozen) |
| frozen | `number` | ✓ | Amount frozen in active bets |
| total | `number` | ✓ | Total = available + frozen |

---

## Transaction

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| id | `string` | ✓ |  |
| type | `TransactionType` | ✓ |  |
| amount | `number` | ✓ | Positive = credit, negative = debit |
| balanceAfter | `number` | ✓ | Balance after this transaction |
| description | `string` | ✓ |  |
| referenceId | `string` | ✓ | Related gameId or betId |
| createdAt | `string` | ✓ |  |

---

## BetInfo

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| id | `string` | ✓ |  |
| gameId | `string` | ✓ |  |
| amount | `number` | ✓ |  |
| status | `BetStatus` | ✓ |  |
| payout | `number` | ✓ |  |
| createdAt | `string` | ✓ |  |
| settledAt | `string` | ✓ |  |

---

## MoveData

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| from | `string` | ✓ | UCI notation: "e2e4", "e7e8q" |
| to | `string` | ✓ |  |
| promotion | `"q" \| "r" \| "b" \| "n"` |  |  |

---

## MoveRecord

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| moveNumber | `number` | ✓ | Move number (1-based, increments per half-move) |
| san | `string` | ✓ | Standard Algebraic Notation: "Nf3", "O-O", "e8=Q" |
| from | `string` | ✓ | Source square |
| to | `string` | ✓ | Destination square |
| fen | `string` | ✓ | FEN after this move |
| timeSpentMs | `number` | ✓ | Milliseconds spent on this move |
| timestamp | `number` | ✓ | Server timestamp when move was received |

---

## TimeControl

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| base | `number` | ✓ | Base time in seconds |
| increment | `number` | ✓ | Fischer increment in seconds |
| label | `string` | ✓ | Display label |
| preset | `TimeControlPreset` | ✓ |  |

---

## GameConfig

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| mode | `GameMode` | ✓ |  |
| timeControl | `TimeControl` | ✓ |  |
| stockfishLevel | `number` |  | Stockfish difficulty 1-10 (solo mode only) |
| stake | `number` | ✓ | Virtual currency stake (0 = no bet) |

---

## ClockState

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| whiteMs | `number` | ✓ |  |
| blackMs | `number` | ✓ |  |
| activeColor | `PieceColor` | ✓ | Which clock is running |
| lastSyncAt | `number` | ✓ | Server timestamp of last clock sync |

---

## PlayerInfo

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| id | `string` | ✓ |  |
| username | `string` | ✓ |  |
| rating | `number` | ✓ |  |
| ratingDeviation | `number` | ✓ |  |

---

## GameState

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| gameId | `string` | ✓ |  |
| config | `GameConfig` | ✓ |  |
| status | `GameStatus` | ✓ |  |
| result | `GameResult` | ✓ |  |
| endReason | `EndReason` | ✓ |  |
| white | `PlayerInfo` | ✓ |  |
| black | `PlayerInfo` | ✓ |  |
| fen | `string` | ✓ | Current FEN |
| moves | `MoveRecord[]` | ✓ | Full move list |
| turn | `PieceColor` | ✓ | Whose turn: "w" | "b" |
| moveCount | `number` | ✓ | Current move number |
| clock | `ClockState` | ✓ | Clock state |
| drawOfferFrom | `PieceColor` | ✓ | Draw offer pending from which color |
| spectatorCount | `number` | ✓ | Spectator count |

---

## MoveResult

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| valid | `boolean` | ✓ |  |
| fen | `string` |  | Populated on success |
| san | `string` |  |  |
| clock | `ClockState` |  |  |
| error | `"illegal_move" \| "not_your_turn" \| "game_over" \| "invalid_data"` |  | Error code on failure |

---

## ClientToServerEvents

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| "game:join" | `(data: { gameId: string; }, ack: (state: GameState \| null) => void) => void` | ✓ | Join a game room (player or spectator) |
| "game:move" | `(data: MoveData, ack: (result: MoveResult) => void) => void` | ✓ | Submit a move |
| "game:resign" | `() => void` | ✓ | Resign the game |
| "game:draw:offer" | `() => void` | ✓ | Offer a draw |
| "game:draw:accept" | `() => void` | ✓ | Accept a draw offer |
| "game:draw:decline" | `() => void` | ✓ | Decline a draw offer |
| "matchmaking:join" | `(data: { timeControl: TimeControl; stake?: number; }) => void` | ✓ | Join matchmaking queue |
| "matchmaking:leave" | `() => void` | ✓ | Leave matchmaking queue |

---

## ServerToClientEvents

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| "game:state" | `(state: GameState) => void` | ✓ | Full game state (on join or resync) |
| "game:moved" | `(data: { move: MoveRecord; fen: string; turn: PieceColor; clock: ClockState; }) => void` | ✓ | A move was made (broadcast to room) |
| "game:over" | `(data: { result: GameResult; reason: EndReason; whiteRatingChange?: number; blackRatingChange?: number; }) => void` | ✓ | Game ended |
| "game:draw:offered" | `(data: { from: PieceColor; }) => void` | ✓ | Draw offered by opponent |
| "game:draw:declined" | `() => void` | ✓ | Draw offer was declined |
| "game:opponent:disconnected" | `(data: { gracePeriodMs: number; }) => void` | ✓ | Opponent disconnected |
| "game:opponent:reconnected" | `() => void` | ✓ | Opponent reconnected |
| "game:clock" | `(clock: ClockState) => void` | ✓ | Server clock sync (periodic) |
| "game:spectators" | `(data: { count: number; }) => void` | ✓ | Spectator count changed |
| "game:error" | `(data: { code: string; message: string; }) => void` | ✓ | Error |
| "matchmaking:found" | `(data: { gameId: string; opponent: PlayerInfo; yourColor: PieceColor; timeControl: TimeControl; }) => void` | ✓ | Match found |
| "matchmaking:queued" | `(data: { position: number; }) => void` | ✓ | Queued confirmation |
| "matchmaking:cancelled" | `(data: { reason: string; }) => void` | ✓ | Removed from queue |

---

## BetPlacement

```typescript
type BetPlacement = { gameId?: string; amount?: number; }
```

---

## TransactionType

```typescript
type TransactionType = "signup_bonus" | "daily_reward" | "bet_place" | "bet_win" | "bet_refund" | "admin_credit" | "admin_debit"
```

---

## BetStatus

```typescript
type BetStatus = "pending" | "settled" | "refunded" | "cancelled"
```

---

## PieceColor

```typescript
type PieceColor = "b" | "w"
```

---

## Square

```typescript
type Square = string
```

---

## GameMode

```typescript
type GameMode = "solo" | "local" | "online"
```

---

## TimeControlPreset

```typescript
type TimeControlPreset = "bullet" | "blitz" | "rapid" | "classical"
```

---

## GameStatus

```typescript
type GameStatus = "waiting" | "active" | "completed" | "abandoned" | "cancelled"
```

---

## GameResult

```typescript
type GameResult = "white_win" | "black_win" | "draw"
```

---

## EndReason

```typescript
type EndReason = "abandoned" | "checkmate" | "stalemate" | "resignation" | "timeout" | "draw_agreement" | "insufficient_material" | "threefold_repetition" | "fifty_move_rule" | "aborted"
```

---

## createChessInstance()

Create a new Chess instance from a FEN string.
Uses chess.js — the same library on client and server (meta-pattern).

```typescript
function createChessInstance(fen?: string): Chess
```

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| fen | `string` |  |  |

**Returns:** `Chess`

---

## isLegalMove()

Check if a move is legal in the current position.

```typescript
function isLegalMove(chess: Chess, move: MoveData): boolean
```

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| chess | `Chess` | ✓ |  |
| move | `MoveData` | ✓ |  |

**Returns:** `boolean`

---

## applyMove()

Apply a move and return the SAN notation.
Throws if the move is illegal.

```typescript
function applyMove(chess: Chess, move: MoveData): { san: string; fen: string; }
```

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| chess | `Chess` | ✓ |  |
| move | `MoveData` | ✓ |  |

**Returns:** `{ san: string; fen: string; }`

---

## getGameStatus()

Determine the game status from the chess.js instance.

```typescript
function getGameStatus(chess: Chess): { isOver: boolean; result: GameResult | null; endReason: EndReason | null; }
```

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| chess | `Chess` | ✓ |  |

**Returns:** `{ isOver: boolean; result: GameResult \| null; endReason: EndReason \| null; }`

---

## getLegalMoves()

Get all legal moves for the current position.
Returns moves in UCI format for the board UI.

```typescript
function getLegalMoves(chess: Chess): MoveData[]
```

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| chess | `Chess` | ✓ |  |

**Returns:** `MoveData[]`

---

## getCurrentTurn()

Get the current turn color.

```typescript
function getCurrentTurn(chess: Chess): PieceColor
```

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| chess | `Chess` | ✓ |  |

**Returns:** `PieceColor`

---

## canPlaceBet()

Validate that a user can place a bet given their balance.

```typescript
function canPlaceBet(availableBalance: number, betAmount: number): { valid: boolean; error?: string; }
```

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| availableBalance | `number` | ✓ |  |
| betAmount | `number` | ✓ |  |

**Returns:** `{ valid: boolean; error?: string; }`

---
