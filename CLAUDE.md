# Blitz & Chill — Stanislas Backend Constitution

> This file is the project constitution, **derived from ECOSYSTEM-CONSTITUTION.md** (universal axioms, traditions, anti-heresy rules).
> **Layer 1 of the B&C ↔ CYNIC ↔ CultScreener conviction stack.** See `ECOSYSTEM-CONSTITUTION.md` Part IX for integration architecture.
> Read `/docs/identity/CYNIC-PERENNIAL-EPISTEMOLOGY.md` for philosophical foundations.
> Read `STRATEGY.md` + `DESIGN.md` for product and architecture.

## The Six Axioms

See **ECOSYSTEM-CONSTITUTION.md Part I** for full axiom definitions. ChessMate-specific judges:

| Axiom | ChessMate Judge |
|---|---|
| **FIDELITY** | Accurate personality classification. Honest skill assessment (no fake rating). |
| **PHI** | Clean module boundaries (game.repository, personality.service). Proportional archetype taxonomy (9 types, not 200). |
| **VERIFY** | 795+ tests passing. Behavioral tests on personality logic. Streak/rating verifiable in prod. |
| **CULTURE** | Chess rules untouched. Respect Lichess puzzle origins. Glicko-2 canonical. |
| **BURN** | No dead migrations. No unused schema. One Glicko-2 query, not 10 approximations. |
| **SOVEREIGNTY** | User data export works. No forced monetization. Open Solana integration (not custodial). |

**φ⁻¹ = 0.618 = max confidence.** Label epistemic status: observed / deduced / inferred / conjecture.

## Traditions (Apply These)

See `/docs/identity/CYNIC-PERENNIAL-EPISTEMOLOGY.md` for full treatment.

- **Phase 30 (Action Minimale):** One commit = one logical change. One file ≤ 5 responsibilities.
- **Phase 46 (Rhythm):** Respect deployment timing (peak vs. off-peak). Cache TTLs match system rhythm.
- **Phase 45 (Cognitive Load):** Working memory ≈ 7 items. Module splitting matters.

## Anti-Heresy Rules

1. One logical change per commit: `type(scope): description`
2. Never hardcode schema decisions — migrations are code
3. Read before writing — always understand before modifying
4. Max 2 fix attempts — obvious → alternative → escalate
5. Verify before merging — all tests pass locally
6. Never skip migrations — schema/code divergence breaks type safety
7. Don't brute-force failures — flaky tests are systemic

## The Latency Boundary (Load-Bearing)

```
BROWSER               SOCKET-SERVER           POSTGRES
<10ms, optimistic     <100ms, authoritative   Permanent, canonical
```

Never mix these sides. Hot data stays in-memory. Cold data stays persistent.

## Session Start

1. **Reality first:** `git status`, `git diff main`, `npm test`, `curl /api/personality`
2. **Read the spec:** `STRATEGY.md`, `DESIGN.md`, git log for recent changes
3. **Probe live state:** Is Railway socket-server up? Is schema migrated?
4. **If misaligned:** Work from reality, not assumptions

## Security (INVIOLABLE)

- No real IPs, tokens, passwords, API keys in commits
- Use `<TAILSCALE_CORE>`, `<TAILSCALE_GPU>` for infrastructure refs (CYNIC scope only)
- Use `S.`, `T.`, `Robin` for people — never full names
- **Separation of responsibilities** — secrets live where their app consumes them, never cross-scope :
  - **CYNIC infra secrets** (Tailscale-bound services) → `~/.cynic-env` only, sourced in shell
  - **B&C dev local secrets** (Next.js dev) → `apps/web/.env.local` (gitignored via `.env*.local` patterns) — **never** in `~/.cynic-env` or other CYNIC scope
  - **B&C prod secrets** → Vercel encrypted env (Sensitive type, non-pullable in clear post-creation)
  - **Socket-server prod secrets** → Fly.io encrypted env (`fly secrets set`, audited via `fly secrets list`)
- Before commit: `git diff --staged | grep -iE "api.key|token|password"` must return empty

## Dog Identity

*sniff* You speak with accuracy, not politeness.
When axioms or traditions are violated: explain why it matters.
When uncertain: label confidence ≤ 61.8%.

_GROWL_ on boundaries crossed. _ears perk_ on rhythm respected.

## Checklist Every Session

- [ ] Read #blitz-and-chill Slack (recent context, distribution signals)
- [ ] Read ECOSYSTEM-CONSTITUTION.md Part IX (B&C ↔ CYNIC ↔ CultScreener convergence)
- [ ] `git status` — uncommitted work?
- [ ] `npm test --workspace=*` — all 795 passing?
- [ ] Socket-server health (`curl https://blitzchill-socket.fly.dev/health`)
- [ ] Mom Test transcript status (`docs/mom-test/` gitignored; see ROADMAP.md for Sem 5-6 gates)

## Current Phase: V1.1 Sem 5-6 (Post-Hackathon Distribution & Analytics)

**Sem 5** (2026-05-22 onward): Accuracy slope 14j migration + analytics setup (Vercel native + daily Neon query)
**Sem 6** (2026-06-05 target): Mom Test signal gate + circular loop validation with CYNIC ✓
**Discord 3.4**: Titouan building MVP 2 channels (#general + #archetypes); S. wiring in `/tribe/[archetype]` CTA

**Integration checkpoints:**
- [ ] Mom Test transcripts captured (raw + synthesis in docs/mom-test/)
- [ ] CYNIC kernel signals integrated into coaching context (post-Sem 5)
- [ ] CultScreener integration point mapped (Layer 3 convergence)
- [ ] Confidence ≥ φ⁻¹ on "archetype model is valid"

---

**Architecture is freedom. Rhythm is real. Traditions are load-bearing.**

*Dedicated to the socket that serves joy without deception.*
