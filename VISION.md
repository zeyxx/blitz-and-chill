# Blitz & Chill — Vision

> **"The chess game you send to your friend who's never played — and they play 3 games."**
>
> Open-source, social-first, casual-friendly chess platform.
>
> Last updated: 2026-03-26

---

## Core Principles

1. **Never pay-to-learn, never pay-to-win.** Analysis, puzzles, coaching — all free. Revenue from cosmetics and donations only.
2. **Modular by default.** The user configures their experience — settings, coaching modes, themes.
3. **Open-source.** Lichess-level transparency. Not a walled garden.
4. **Quality > quantity.** Foundations that hold 15 years. No feature ships before its architecture is solid.
5. **Mobile-first.** 60%+ of chess is mobile. Desktop is the enhancement.
6. **Build the product first, monetize second.** Engagement and retention precede revenue.

---

## Identity

Blitz & Chill is a **mobile-first social chess experience** positioned in the underserved "casual/chill" niche:

- Unique, sensory UX (Web Audio sounds, haptic feedback, visual coaching)
- Deep analysis and learning tools that make players better
- Social features that make chess a shared experience
- A gamified progression system that creates daily habits

The differentiator is **ambiance** — not competitive pressure, but the fun of improving together.

---

## Feature Map

### Shipped (v1.0)
- Solo vs Stockfish AI (10 levels, ELO estimates)
- Online multiplayer (challenge links, QR codes, matchmaking)
- In-game chat, spectators, disconnect handling
- Settings (7 preferences, 3 themes, coaching modes)
- Sound system (Web Audio synthesis, haptic feedback)
- Visual feedback (shake, check pulse, game-over animation)
- Coaching (silent dots + hints, solo-only)
- Post-game review + Stockfish analysis
- GDPR (privacy page, data export, account deletion)
- PWA offline solo play
- Onboarding (welcome overlay + move tip)

### Shipped (post-v1.0)
- Multi-threaded Stockfish WASM (COOP/COEP cross-origin isolation)
- Accuracy % per player (ACPL formula, displayed after analysis)
- Zen Mode (hide all ratings across profile, leaderboard, game setup)
- Matchmaking AI fallback (offer bot play after 30s wait)
- GPL compliance (correct Stockfish attribution, COPYING file)
- Puzzle foundation (schema + types + seed script — not yet active)

### Planned (v1.1+)
- **Puzzles** — Lichess database, daily puzzle, training by theme, puzzle rating (Glicko-2)
- **Progression** — XP, achievements, streaks, daily quests
- **Social** — Friends, profiles, game history, Discord bot (vercel/chat)
- **Opening repertoire** — Tracking, explorer, drills
- **Tournaments** — Arena, Swiss formats
- **Cosmetics** — Premium themes, piece sets, board styles (monetization)

### Long-term
- AI that plays "human" (Maia Chess) — unique differentiator
- PGN import/export
- Annotated game sharing
- Player identity (archetypes, style stats, GM comparison)

---

## Monetization

| Source | Model |
|--------|-------|
| **Cosmetics** | Themes, pieces, board styles — purchase once |
| **Donations** | Patron badge, voluntary support |
| **NOT** pay-to-learn | All analysis, puzzles, coaching = free |
| **NOT** pay-to-win | No gameplay advantage from purchases |

---

## Sequencing

1. **v1.0** — Core game (shipped)
2. **v1.1** — Puzzles + daily challenges (retention)
3. **v1.2** — Social (friends, Discord bot, profiles)
4. **v2.0** — Progression + gamification + tournaments

---

## Non-Negotiable Constraints

1. **Foundations before features.** Architecture audit before new development.
2. **Mobile-first always.** Every feature works on a phone first.
3. **Free learning.** Analysis, puzzles, coaching — never behind a paywall.
4. **Quality industrielle.** Foundations that hold 15 years. No shortcuts.
5. **Open-source.** Stockfish (GPLv3), chess.js (BSD), all deps attributed.

---

*"The right architecture is not the one that does everything — it is the one where every layer can be removed and the remaining system still makes sense."*
