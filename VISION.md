# Chess & Chill — Vision

> **"Open-source chess platform with modular UX, innovative features, and web3 gaming — bet, learn, play, build on-chain."**
>
> Last updated: 2026-03-16

---

## Core Principles

1. **Never pay-to-learn, never pay-to-win.** All learning content, analysis, puzzles, and progression systems are free. Revenue comes from commission on paris and cosmetics only.
2. **Modular by default.** The user configures their experience — panels, overlays, annotations, depth. Responsive adaptatif par default, draggable/modulaire par l'utilisateur.
3. **Open-source.** Quality Lichess-level transparency. Not a walled garden.
4. **Quality > quantity.** Foundations that hold 15 years. No feature ships before its architecture is solid.
5. **Mobile-first.** 60%+ of chess is mobile. Desktop is the enhancement, not the other way around.
6. **Build the product first, monetize second.** Engagement and retention precede revenue.

---

## Identity

Chess & Chill is not "Lichess with betting" or "Chess.com killer." It is a **mobile-first social chess experience** with:
- A unique, modular UX that no incumbent offers
- Deep analysis and learning tools that make players better
- Web3 identity and stakes as an optional amplifier
- A gamified progression system that creates daily habits

The differentiator is **social stakes** — "challenge your friend for 100 coins" — not anonymous gambling.

---

## Feature Map

### A. Review Avance (Analysis Engine)

The crown jewel. Not just replay — an active learning system.

#### A1. Stockfish Analysis
- **Engine**: Stockfish WASM (already integrated via StockfishManager)
- **Depth**: Configurable by user — slider with presets:
  - Rapide (depth 18-20, ~1-2s/position)
  - Precis (depth 22-24, ~3-5s/position)
  - Approfondi (depth 26+, ~10s+/position)
- **Multi-lines**: Top 3 variantes displayed at each position
- **Trigger**: Bouton "Analyser" (not auto — respects resources)

#### A2. Visual Analysis
All toggleable on/off by the user:

| Visual | Description |
|--------|-------------|
| **Barre d'evaluation** | Numeric eval + visual bar (white/black advantage) |
| **Classification des coups** | Brilliant / Good / Inaccuracy / Mistake / Blunder — icon per move |
| **Graphe d'evaluation** | Advantage curve over the game (like Chess.com game review) |
| **Fleches + surlignage** | Best move arrows + highlighted squares on the board |
| **Heatmap des cases** | Control visualization (green/red) at each position |
| **Temps par coup** | Reflection time graph (reveals stress/blunder moments) |
| **Opening explorer** | Opening name + global win rates displayed in opening phase |
| **Menaces affichees** | Highlight pieces in danger / attacked squares at each position |

#### A3. Variantes Interactives
- The player can play alternative moves from any position ("what if...")
- Stockfish evaluates the alternative line in real-time
- Branching tree of explored variations, navigable
- This is the "ravage d'echecs" retention feature — deep analysis addicts stay

#### A4. Post-Analysis Puzzles (Auto-Generated)
- After analysis, detect positions where the player missed a tactical shot
- Present these positions as puzzles: "You played Qd2 — can you find the better move?"
- Crystallizes the good and bad of each game into actionable practice
- Bridges the gap between "reviewing" and "learning"

### B. Puzzles

#### B1. Auto-Generated (from games)
- Extracted from the player's own analyzed games (see A4)
- Personalized difficulty based on what the player actually misses

#### B2. Lichess Puzzle Database
- **Hybride integration**: local subset (~50K puzzles) for speed/offline + Lichess API for full catalog (4M+)
- Categorized by theme: forks, pins, discovered attacks, checkmate patterns...
- Rating-matched: puzzles adapt to the player's puzzle rating (separate from game rating)
- Dedicated training section

### C. Opening Repertoire

Three harmonized layers:

#### C1. Tracking Passif
- Automatically identify the opening played in each game
- Personal stats: W/L/D per opening, average accuracy, most played

#### C2. Explorer Interactif
- Navigable opening tree with community + personal stats
- Data sources: ECO codes for names + Lichess opening DB for statistics
- "In this position, you play Nf3 80% of the time with 55% win rate. Masters play e4 with 62% win rate."

#### C3. Entrainement Actif
- The player defines their repertoire (which openings they want to play)
- Drill mode: practice lines via spaced repetition (Chessable-style)
- Alerts when the player deviates from their repertoire in games

### D. Annotations

Rich, modular annotation system — the user chooses their level:

| Layer | Feature |
|-------|---------|
| **Texte** | Free-text comment per move |
| **Symboles** | Standard chess symbols (!!, !, !?, ?!, ?, ??) — clickable |
| **Fleches/cercles** | Draw arrows and circles on the board (like Lichess) |
| **Partage** | Share annotated analyses — shareable link + PGN export with annotations |

### E. Player Identity

#### E1. Archetype Auto-Detection
- Analyze the player's games and assign a play style archetype
- Archetypes: Attaquant, Positionnel, Tacticien, Endgame Specialist, Universel...
- Updates dynamically as the player evolves

#### E2. Style Statistics
- Metrics: aggressivite, precision, vitesse de jeu, preference de pieces, complexite des positions recherchees
- Radar chart / spider graph visualization

#### E3. Evolution Over Time
- Graph showing how the player's style evolves across games/months
- "Your aggression increased 20% this month" — observable growth

#### E4. GM Comparison
- Compare the player's style to famous grandmasters
- "You play like Mikhail Tal — aggressive, sacrificial, high-variance"
- Based on statistical similarity across style metrics

#### E5. Profile
- **Dashboard complet**: rating, style, progression, achievements, opening stats, history — all in one hub
- **Carte d'identite chess**: compact visual "passport" — archetype, rating, badges, key stats — shareable as image

### F. Coaching IA (CYNIC Integration)

- **Agent**: CYNIC — custom AI agent to be developed specifically for chess coaching
- **Architecture**: Slot d'integration prevu — the analysis engine produces structured data, CYNIC consumes it and generates personalized coaching
- **Input**: Stockfish analysis + player style stats + game history + opening repertoire data
- **Output**: Natural language coaching — "You lose material in the middlegame when the position gets complicated. Focus on simplification when ahead."
- **Phase**: Implemented when CYNIC is ready. The analysis pipeline is designed to be CYNIC-compatible from day one.

### G. Gamification

#### G1. Badges / Achievements
- Unlock through play: "First checkmate in 3 moves", "100 games played", "Sicilian Specialist", "Blunder-free game"...
- Tiered: Bronze / Silver / Gold / Diamond
- Displayed on profile and carte d'identite

#### G2. Quetes Quotidiennes
- Daily objectives: "Solve 3 puzzles", "Analyze 1 game", "Win without losing a piece"
- Rotating variety to keep engagement fresh

#### G3. Arbre de Competences
- RPG-style skill tree: Tactics, Openings, Endgames, Strategy
- Unlock branches by playing and training in each area
- Visual progression — the player sees their growth

#### G4. Saisons (Free Battle Pass)
- Seasonal progression with rewards — 100% free (retention pure, not monetization)
- Periodic renewal (every 1-3 months)
- Cosmetic rewards: themes, pieces, board styles, effects

#### G5. Streaks & Series
- Victoire streaks, connexion quotidienne streaks, multiplicateurs
- "7-day streak! Bonus XP x2 today"

#### G6. Classements Sociaux
- Leaderboards entre amis
- Defis hebdomadaires entre joueurs de meme niveau

### H. Tournois

Three formats, chosen by the tournament creator:

| Format | Description |
|--------|-------------|
| **Arena (Lichess-style)** | Open, fixed duration, play as many games as possible, points ranking |
| **Swiss** | Rating-based pairing, fixed rounds, formal |
| **Elimination directe** | Bracket, maximum tension, spectacle format |

Post-paris feature — requires wallet system + sufficient player base.

### I. On-Chain (Solana)

#### I1. Wallet & Paris (Priority)
- Virtual currency wallet on Solana
- Bet coins against opponents (friend challenges primarily)
- Commission (rake) on bets = primary revenue stream
- Escrow during active games, settlement on completion

#### I2. Identity On-Chain (Long-term Vision)
- Full player identity on Solana: rating, achievements, style, history
- Ownership total du joueur sur ses donnees
- Portable between platforms
- Format to explore: SBT, NFT, or hybrid

### J. Anti-Cheat

Non-negotiable before any stakes system. All threat vectors covered:

| Vector | Detection |
|--------|-----------|
| **Engine cheating** | Post-game Stockfish analysis: ACPL, T1/T2/T3 match rates, CPL standard deviation |
| **Multi-accounting** | IP/fingerprint/device matching, account age gates |
| **Collusion** | Repeated matchups, deliberate blunder patterns, IP matching between opponents |
| **Sandbagging** | Rating manipulation detection (losing on purpose to lower rating) |
| **Paris manipulation** | All betting fraud vectors: escrow delays, settlement verification, suspicious patterns |

Tier 1 ships with multiplayer. Tier 2 ships before wallet/paris.

### K. Platform

- **PWA maintenant**: installable, offline solo play, push notifications
- **Natif plus tard**: React Native / Expo if traction justifies the investment
- **Desktop + Mobile friendly**: responsive adaptatif, touch-first, mouse-second

### L. UX / Layout

- **Echiquier central** with modular panels
- **Responsive adaptatif** by default (sidebar on desktop, stack on mobile)
- **Draggable/modulaire** by user choice — panels can be rearranged
- **Overlays**: toggle buttons on/off for each visual layer (heatmap, threats, control)
- **Design Chess & Chill**: unique identity, not a Lichess/Chess.com clone

### M. Monetization

| Source | Model |
|--------|-------|
| **Commission sur paris** | Rake on bets (poker model) |
| **Cosmetiques** | Themes, pieces, board styles, effects, avatars — purchasable |
| **NOT** pay-to-learn | All analysis, puzzles, coaching, opening tools = free |
| **NOT** pay-to-win | No gameplay advantage from purchases |
| **Saisons** | Free — retention only, no premium track |

---

## Sequencing

Cristalliser la vision dans les docs, puis commit feature par feature. Quality > quantity. Each feature ships only when its foundations are solid.

### Phase 4: Learn & Analyze
> Review avance complet — the foundation for everything that follows

- A1: Stockfish analysis engine (configurable depth, multi-lines)
- A2: Visual analysis (eval bar, classification, graph, arrows)
- A3: Variantes interactives
- A4: Auto-generated puzzles from games
- Timing data collection (temps par coup) — if not already tracked

### Phase 5: Train & Progress
> Learning tools + gamification — the retention engine

- B: Puzzles (Lichess hybrid + auto-generated)
- C: Opening repertoire (tracking + explorer + drills)
- D: Annotations (texte + symboles + fleches + partage)
- G: Gamification (badges, quetes, arbre, saisons, streaks)

### Phase 6: Identity & Social
> The player as a person, not just a rating

- E: Player identity (archetype, stats, evolution, GM comparison)
- E5: Profile revamp (dashboard + carte d'identite)
- Social features (friends list, invites, classements sociaux)

### Phase 7: Stakes & Trust
> Money enters the equation — only when trust is established

- J: Anti-cheat Tier 2 (mandatory before stakes)
- I1: Wallet & paris (Solana)
- H: Tournois (arena, swiss, elimination)

### Phase 8: On-Chain Identity & Scale
> Long-term vision

- I2: Identity on-chain (Solana)
- F: CYNIC coaching integration
- K: Native app (if traction justifies)
- Scale infrastructure (Redis adapter, CDN, monitoring)

---

## Non-Negotiable Constraints

1. **Anti-cheat before stakes.** No wallet ships without Tier 2 anti-cheat.
2. **Foundations before features.** Architecture audit before any new feature development.
3. **Mobile-first always.** Every feature must work on a phone before it works on a desktop.
4. **Free learning.** Analysis, puzzles, coaching, opening tools — never behind a paywall.
5. **Modular UX.** The user controls what they see. No forced layouts.
6. **Quality industrielle.** Foundations that hold 15 years. No shortcuts.

---

*"The right architecture is not the one that does everything — it is the one where every layer can be removed and the remaining system still makes sense."*
