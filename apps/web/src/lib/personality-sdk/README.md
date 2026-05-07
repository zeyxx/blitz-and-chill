# Blitz & Chill — Personality SDK

Read on-chain Soulbound Personality Cards directly from Solana. Pure
TypeScript helper — no React, no wallet adapter, no B&C API call. Drop
the file into any dapp and resolve a wallet's chess archetype straight
from the chain.

**MIT licensed. Hackathon-ready. Production-ready primitive.**

---

## Quickstart (60 seconds)

### 1. Install peer dependencies

```bash
npm install @metaplex-foundation/mpl-core@^1.10 \
            @metaplex-foundation/umi@^1.5 \
            @metaplex-foundation/umi-bundle-defaults@^1.5
```

### 2. Drop the SDK file

The package isn't published to npm yet (post-V1 milestone). Today the
SDK is **a single self-contained file** with zero monorepo coupling —
copy it directly into your codebase:

```bash
# from this repo
curl https://raw.githubusercontent.com/Ragnar-no-sleep/blitz-and-chill/main/apps/web/src/lib/personality-sdk/read.ts \
  > src/lib/personality-sdk.ts
```

A drift contract test (`apps/web/src/__tests__/sdk-archetypes-sync.test.ts`)
guarantees the inlined archetype catalogue stays in sync with the
canonical source upstream.

### 3. Use it

```ts
import { readPersonalityByOwner } from "./lib/personality-sdk";

const ORACLE = "8zaxpMLjkU8xRHQnrhbq3H2mFDm7ZtjtR277AWZGc98e";  // devnet B&C oracle
const RPC = "https://api.devnet.solana.com";

const card = await readPersonalityByOwner(RPC, walletAddress, { issuer: ORACLE });

if (card?.archetype === "intuitif") {
  joinGuild(card);  // your dapp logic
}
```

**That's it.** No API key, no signup, no rate-limit on B&C side. The
function reads Metaplex Core asset accounts via Umi.

---

## Live test addresses (devnet)

You can paste these into [our public discover page](https://blitz-and-chill-web.vercel.app/en/discover/9Fn6WdFfvDYAbDBjavkm57QCvtJcGWS5yYPMMM51ETqA)
or call `readPersonalityByOwner` with them directly — no Phantom needed.

| Wallet | Archetype | Notes |
|---|---|---|
| `9Fn6WdFfvDYAbDBjavkm57QCvtJcGWS5yYPMMM51ETqA` | L'Intuitif | Founder card · 3 mints over time, latest at confidence 0.99 |

The trusted **issuer pubkey** for our devnet oracle:

```
8zaxpMLjkU8xRHQnrhbq3H2mFDm7ZtjtR277AWZGc98e
```

You can fetch the current issuer programmatically (rotation-aware) at:

```
GET https://blitz-and-chill-web.vercel.app/api/mint-permit/issuer
→ { "issuer": "...", "network": "devnet" }
```

---

## Returns

```ts
type PersonalityAttestation = {
  archetype: string;          // "intuitif", "philosophe", "barbare", ...
  archetypeName?: string;     // "L'Intuitif"
  archetypeTagline?: string;  // "Tu n'analyses pas. Tu ressens."
  confidence: number;         // 0..1 — φ⁻¹ ≈ 0.618 = affirmation gate
  issuer: string;             // base58 Ed25519 pubkey of oracle
  permitSig: string;          // base58 signature
  issuedAt: number;           // ms timestamp
  assetAddress: string;       // base58 — Metaplex Core asset
  owner: string;              // base58 — wallet that holds the card
};
```

If the wallet has no card matching the (optional) `issuer` filter, the
function returns `null`. If the wallet has multiple cards from the same
oracle, the most recent (highest `issuedAt`) is returned.

The full canonical archetype catalogue is also exported:

```ts
import { ARCHETYPES } from "./lib/personality-sdk";
// → { combattant: { name, tagline }, philosophe: {...}, ... }
```

---

## React component

For a ready-made UI, the same repo ships `PersonalityBadge`:

```tsx
import { PersonalityBadge } from "@/components/PersonalityBadge";

<PersonalityBadge
  address={wallet}
  rpcUrl="https://api.devnet.solana.com"
  issuer="8zaxpMLjkU8xRHQnrhbq3H2mFDm7ZtjtR277AWZGc98e"
  variant="compact"  // or "full"
/>
```

`compact` renders a single-line pill suitable for inline embedding;
`full` renders a Forest Evening card with hero archetype, tagline, and
provenance footer.

(The component lives in the B&C web app — it's an example, not part of
the standalone SDK file. Implement your own component if you don't want
the design dependency.)

---

## Trust model — pin the issuer

**Always pass `issuer` in production.** Without it, the SDK returns any
soulbound asset matching our Attributes schema, which is unsafe — anyone
can mint a fake card under their own keypair using the same key names.

The issuer pubkey identifies the Ed25519 oracle that signed the permit.
If the SDK matches `attribute.issuer === options.issuer`, the asset is
genuine.

The current B&C oracle key is announced at
[`/api/mint-permit/issuer`](https://blitz-and-chill-web.vercel.app/api/mint-permit/issuer).
We'll rotate keys on a schedule; pin a known value or fetch on demand
depending on your trust posture.

---

## Use cases

- **Sybil filter for airdrops** — gate `confidence ≥ 0.618`
- **Weighted matchmaking** — pair players by `archetype`
- **Community gates** — Discord roles, DAO membership, IRL meetups
- **Proof-of-human for AI-agent gating** — a wallet with 5+ attested chess
  games is statistically improbable to be a bot
- **Personalized onboarding** — different archetypes get different first
  experiences (see [`/demo-dapp`](https://blitz-and-chill-web.vercel.app/en/demo-dapp)
  for a working "ChessGuild" example)

---

## Why no API call ?

The SDK reads Metaplex Core asset accounts directly via Umi. **No B&C
backend is involved.** If B&C disappears tomorrow, your dapp keeps
working — the on-chain attestation is the source of truth, not a
centralized service.

That **is** the primitive.

---

## Architecture in 30 seconds

```
B&C Mint Flow              On-chain (Solana devnet)              Your dapp
═════════════              ════════════════════════              ═════════
                                                                 
1. User plays 5 games  →   2. Metaplex Core Asset:               5. Your dapp
2. Backend signs              ├─ Attributes plugin                  imports SDK
   permit (Ed25519)             ├─ archetype: "intuitif"            ↓
3. Wallet pays mint            ├─ confidence: "0.768"            6. Calls
4. Asset created               ├─ issuer: "8zax..."                 readPersonalityByOwner(
   soulbound (frozen)          ├─ permit_sig: "54Twir..."            rpc, wallet,
                               └─ issued_at: "1777889201126"          { issuer })
                            └─ PermanentFreezeDelegate (frozen)    ↓
                                                                 7. Returns the
                                                                    attestation
                                                                    (or null)
```

Soulbound = `PermanentFreezeDelegate { frozen: true, authority: owner }` —
the asset can never be transferred. Identity is non-tradeable.

---

## Devnet vs mainnet-beta

The B&C primitive currently lives on **devnet** (intentional for
hackathon — judges can test for free). Mainnet readiness is
post-submission; the codebase already supports it via three env vars
(`NEXT_PUBLIC_SOLANA_NETWORK`, `IRYS_NETWORK`, `SOLANA_RPC_URL`). When
we bascule, we'll publish a new oracle pubkey at the same
`/api/mint-permit/issuer` endpoint.

For your dapp: target whichever network has the cards you care about.
The SDK is network-agnostic — pass any Solana RPC URL.

---

## License

MIT. Use it. Fork it. Ship it.

If you ship something cool, [tell us](https://github.com/Ragnar-no-sleep/blitz-and-chill/discussions).
