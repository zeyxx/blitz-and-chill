# Blitz & Chill

> The chess game you send to your friend who's never played — and they play 3 games.

Open-source, casual-friendly chess platform. No ads, no tracking, no pressure.

**[Play Now](https://blitz-and-chill-web.vercel.app)**

---

## Features

- **Solo vs AI** — Stockfish 18, 10 difficulty levels, multi-threaded WASM
- **Online multiplayer** — Matchmaking, challenge links, QR codes
- **Post-game analysis** — Engine lines, eval graph, accuracy %, move classification
- **Zen Mode** — Hide all ratings, play without pressure
- **Coaching** — Real-time move feedback (solo mode)
- **Chat & spectators** — In-game chat, spectator mode, disconnect handling
- **3 themes** — Dark, light, forest. Sound system with haptic feedback
- **PWA** — Offline solo play, installable
- **GDPR** — Privacy page, data export, account deletion
- **i18n** — English + French

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, React 19, Zustand, Tailwind CSS 4 |
| Real-time | Socket.IO (Node.js) |
| Database | PostgreSQL (Prisma ORM) |
| Engine | Stockfish 18 WASM (client-side, multi-threaded) |
| Auth | Better Auth (Google, Discord OAuth) |
| Rating | Glicko-2 |
| Deploy | Vercel (web) + Fly.io (socket) + Neon (database) |
| Monorepo | Turborepo + npm workspaces |

## Getting Started

```bash
# Clone
git clone https://github.com/Ragnar-no-sleep/blitz-and-chill.git
cd blitz-and-chill

# Install
npm install

# Set up environment
cp .env.example .env.local
# Edit .env.local with your database URL and OAuth credentials

# Generate Prisma client
npm run db:generate

# Run dev servers
npm run dev:all    # Web (3000) + Socket (3001)
```

## Project Structure

```
packages/
  shared/          Types, validation, constants, Glicko-2
  db/              Prisma schema + client (PostgreSQL)
apps/
  web/             Next.js frontend (12 pages, 14 hooks, 4 stores)
  socket-server/   Socket.IO game server (GameRoom, matchmaking)
```

## Tests

```bash
npm test           # Run all tests (775+)
```

## License

Apache 2.0 — see [LICENSE](LICENSE)

**Stockfish engine:** [GPLv3](apps/web/public/stockfish/COPYING) — source: [nmrugg/stockfish.js](https://github.com/nmrugg/stockfish.js)
