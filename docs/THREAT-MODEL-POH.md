# Threat Model — Proof-of-Humanity (B&C)

**Date:** 2026-06-02  
**Scope:** Sybil resistance of the chess-based PoH mechanism  
**Epistemic status:** inferred from design + economic reasoning. Falsification conditions stated per claim.

---

## What we claim

A wallet holding a B&C Personality Card (soulbound, confidence ≥ 0.618, issued by the B&C oracle) was controlled by a human during 5+ chess games against Stockfish WASM. The behavioral signature distinguishes automated play from human play.

We do **not** claim: unique identity, legal identity, one-human-one-wallet, or resistance to all adversarial strategies.

---

## Threat taxonomy

### T1 — Automated bot (fully scripted)

**Attack:** Script plays 5 games against Stockfish using a chess engine or random moves. Submits behavioral telemetry directly to the permit endpoint.

**Difficulty:** Medium. The behavioral classifier measures time-between-moves distribution, variance, abandonment patterns, blunder rate. A pure random or engine player produces a visibly non-human signature (uniform timing, no hesitation on complex positions, no emotional variance).

**Residual risk:** A bot that injects calibrated Gaussian noise on timing metrics to match the human distribution. Feasible for a determined adversary who has studied the open-source classifier.

**Mitigation:** The classifier is open source (see below — glaive/bouclier strategy). The *training distribution* (what human games look like at φ⁻¹ confidence) is not published. The oracle key can be rotated; classifier weights can be updated without redeploying on-chain assets. Detected bot attempts feed the training set.

**Falsification:** Build a bot that achieves confidence ≥ 0.618 on 5 consecutive games without human input. If achievable in < 8h of engineering, T1 mitigation is insufficient.

---

### T2 — Sweatshop (the real threat)

**Attack:** Paid humans (Mechanical Turk, gig platforms, Southeast Asian farms) play 5 genuine chess games per wallet for $0.05–0.50/wallet. B&C cannot distinguish a paid human from an authentic one — by construction.

**Cost to attacker (observed ranges):**

| Labor market | Rate | Cost per wallet (5 games × 25 min) |
|---|---|---|
| Extreme sweatshop | $0.10/hr | ~$0.04 |
| Gig platform (PH/BD) | $1–2/hr | $0.42–$0.83 |
| CAPTCHA farm rate | ~$0.005/CAPTCHA | N/A (chess is ~50× harder than CAPTCHA) |
| Casual worker (EU) | $10/hr | $4.17 |

**The critical threshold:** Attack is rational only if `benefit per fake wallet > cost per fake wallet`.

For governance weight in a futarchy market:
- If total governance weight = N wallets, 1 fake wallet = 1/N weight
- To move a prediction market by 1%, attacker needs ≈ N/100 fake wallets
- At $0.83/wallet and N=1000: moving 1% costs $8.30
- At $0.83/wallet and N=10,000: moving 1% costs $83

**Structural defense (futarchy-specific):** In a prediction market, manipulating with fake wallets only pays if you (a) have enough mass to move the price AND (b) are betting *against* your true belief. A sweatshop operator minting governance wallets has no natural incentive to vote incorrectly — voting correctly earns nothing extra; voting incorrectly to manipulate costs them the bet. The attack requires both capital and incorrect beliefs, simultaneously.

**What does NOT defend against T2:** behavioral analysis, open/closed source status of classifier, oracle rotation. A human playing genuine chess is indistinguishable from an authentic user.

**Mitigation levers:**
1. Keep governance weight per new wallet low. Weight grows with on-chain history (wallet age, prior activity) — a brand-new wallet with only a soulbound badge has minimal governance impact.
2. Monitor for wallet cohort anomalies: 1000 wallets minted within 24h from IPs in the same /24 subnet is a detectable signal (application layer, not on-chain).
3. Progressive trust: badge = entry tier only. Meaningful governance requires participation history over time — the sweatshop attack would need sustained engagement, not a one-shot farm.
4. Economic design: ensure benefit per wallet stays below $0.83 until scale makes the attack economically irrational at any price point.

**Falsification:** At current governance weight assignment, compute `benefit per manipulated wallet` at a specific raise level. If benefit > $0.83, governance weight should be reduced or progressive trust accelerated.

---

### T3 — Soulbound transfer bypass

**Attack:** User A mints a card and "loans" the wallet private key to user B to play under A's identity, then reclaims it.

**Difficulty:** Low technically. High in practice for most use cases — sharing private keys is an extreme risk the attacker bears.

**Residual risk:** Real for low-value governance contexts where key-sharing risk is acceptable.

**Mitigation:** Soulbound = `PermanentFreezeDelegate { frozen: true }` prevents transfer. Key-sharing is outside the protocol's threat surface — this is equivalent to sharing passwords for any identity system. No protocol fully solves it.

---

### T5 — Fabricated signals (v1 self-attestation vulnerability)

**Attack:** The wallet signs a `MintPermitClaim` that includes `PlayerSignals` with `gamesAnalyzed: 5` and fabricated behavioral metrics (timing, variance, etc.) that pass the classifier. The server cannot verify the signals came from actual games played on B&C — it trusts whatever the wallet signs.

**Observed in code (`classifier-gate.ts`):**
> "Trust model v1: signals are wallet-attested, not server-verified. The wallet signs whatever PlayerSignals payload it sends, so this gate enforces a floor on the *attested* games count, not on actual play."

**Difficulty:** Low for a technical user. Construct a payload with `gamesAnalyzed: 5` and signals tuned to pass `classify()`. Sign with any wallet. Bypass the entire chess-playing requirement.

**Residual risk:** High for technically sophisticated attackers. A developer who reads the open-source classifier can reverse-engineer a passing signal set without playing a single game.

**Mitigation (v2, planned):** ZK proof of computation from on-chain Stockfish moves — forces the signals to be derived from an on-chain game record that the oracle can verify. Until v2 ships, T5 is the primary attack vector for sophisticated adversaries.

**Current mitigation (partial):** Wallet rate limit (1 permit/hour) + IP rate limit reduces throughput. The new rejection labeling (Q4 fix) will reveal if fabricated signal patterns repeat across wallets — a detectable signature.

**Falsification:** Construct a valid `MintPermitClaim` with fabricated signals that passes `gateClassify()` without having played 5 games. If achievable in < 30 min of reading the open-source classifier, T5 is the critical path attack.

---

### T4 — Oracle key compromise

**Attack:** Attacker obtains the B&C oracle Ed25519 private key and issues arbitrary permits for any wallet.

**Difficulty:** High (requires server compromise).

**Mitigation:** Oracle key is rotatable (`/api/mint-permit/issuer` endpoint). Existing valid cards retain their validity post-rotation. SDK consumers should pin a known issuer or fetch on demand. Key rotation invalidates future forged permits but not past ones.

**Falsification:** After a rotation event, old-issuer cards should fail `issuer` validation in SDK. Verify in `sdk-archetypes-sync.test.ts`.

---

## The glaive and the bouclier

The classifier is open source. This is intentional and necessary for a trustless system.

**What the open source exposes:** which features are measured (timing, variance, abandonment, blunder patterns). An adversary knows *what* to fake.

**What it does not expose:**
- The training distribution (where exactly is the decision boundary at φ⁻¹ = 0.618)
- The oracle's private key
- The current classifier weights (can be updated server-side without on-chain changes)

**The glaive:** every detected bot attempt (rejected by the oracle) should be labeled and fed back into the training set. The more bots probe the system, the more precisely the classifier learns their mimicry patterns. This only works if rejected permits are actively labeled — not just discarded (K15: the consumer must act, not just store).

**The bouclier:** CYNIC as a second-layer oracle. B&C behavioral signal + CYNIC verdict (sovereign Dogs, not open source) = dual-layer gate. An adversary can study the B&C layer and still face an opaque CYNIC layer calibrated on token/wallet behavior outside the chess context.

---

## Honest limits

This system does not provide:
- Resistance against well-funded sweatshop attacks targeting high-value governance slots
- Legal identity or KYC
- One-human-one-wallet at scale (the constraint is economic, not cryptographic)

The appropriate use case is: **make Sybil attacks economically irrational for the governance weight available at the current scale.** As scale grows, governance weight design must be revisited.

---

## Open questions — status (audited 2026-06-02)

### Resolved by code audit

**Q2 — Cohort anomaly detection: ABSENT.**
`/api/mint-permit/route.ts` applies per-IP rate limiting (generic) + per-wallet sliding window (1 permit/hour, Upstash Redis). No subnet clustering, no timing-based batch detection. A sweatshop using distinct IPs bypasses IP rate limiting entirely.

**Q4 — Rejected-permit labeling: ABSENT. K15 violation.**
When `gateClassify` returns `!gate.ok` → HTTP 422 → attempt discarded. No logging to training pipeline, no labeling. The glaive does not exist yet.
To fix before mainnet: log `{ signals, gate_reason, ip_hash, timestamp }` on 422 responses → labeled dataset → classifier retraining pipeline.

### Resolved by design decision

**Q3 — Progressive trust: not needed at current scale.**
At $50K raise / devnet / no real token value, benefit per wallet ≈ $0. Sweatshop attack economically irrational. Revisit when badge unlocks real token allocation or raffle entry.

**Q1 — Benefit per wallet: conditional on badge utility.**
Badge utility for TALARIA governance undefined today. If badge → SpigotPool raffle entry (GCR proposal: 10% Robinhood fees → daily SOL raffle, winner takes all):
- Pool = 0.1 SOL (~$15), N = 1000 verified wallets → EV = $0.015/wallet
- Sweatshop minimum cost = $0.04/wallet → attack irrational at this scale
- **Threshold to monitor:** if EV > $0.04, reassess governance weight or add cohort detection.
- Variables to track: SpigotPool daily volume and verified wallet count.
