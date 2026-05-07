# Blitz & Chill — Personality SDK

Read on-chain Soulbound Personality Cards directly from Solana. Pure
TypeScript helper — no React, no wallet adapter, no B&C API. Drop into
any dapp.

## Install

The SDK lives inside the Blitz & Chill monorepo for the hackathon. The
external `@blitzchill/personality-sdk` npm package will publish post-V1.
For now, copy the file or install peer deps in your own project:

```bash
npm install @metaplex-foundation/mpl-core@^1.10 \
            @metaplex-foundation/umi@^1.5 \
            @metaplex-foundation/umi-bundle-defaults@^1.5
```

## Usage — TypeScript

```ts
import { readPersonalityByOwner } from "@blitzchill/personality-sdk";

const ORACLE = "<base58 of the B&C oracle pubkey — request via /api>";

const card = await readPersonalityByOwner(
  "https://api.mainnet-beta.solana.com",
  walletAddress,
  { issuer: ORACLE },
);

if (card?.archetype === "intuitif") allowAccess();
```

Returns:

```ts
type PersonalityAttestation = {
  archetype: string;          // "intuitif", "philosophe", "barbare", ...
  archetypeName?: string;     // "L'Intuitif"
  archetypeTagline?: string;  // "Tu n'analyses pas. Tu ressens."
  confidence: number;         // 0..1 — φ⁻¹ ≈ 0.618 = affirmation gate
  issuer: string;             // base58 Ed25519 pubkey of oracle
  permitSig: string;          // base58 signature
  issuedAt: number;           // ms timestamp
  assetAddress: string;       // base58
  owner: string;              // base58
};
```

## Usage — React component

```tsx
import { PersonalityBadge } from "@/components/PersonalityBadge";

<PersonalityBadge
  address={wallet}
  rpcUrl="https://api.mainnet-beta.solana.com"
  issuer={ORACLE_PUBKEY}
  variant="compact"  // or "full"
/>
```

`variant="compact"` renders a single-line pill suitable for inline
embedding. `variant="full"` renders a Forest Evening card with hero
archetype, tagline, and provenance footer.

## Trust model

Pass `issuer` in production. It pins the SDK to attestations signed by
**that** Ed25519 oracle key. Without it, anyone can mint a Soulbound
asset matching our Attributes schema under their own keypair, and the
SDK will return it as if it were genuine.

The current B&C oracle key is announced at `/api/mint-permit/issuer`
(public read). It is rotated on schedule — pin a known value or fetch
on demand depending on your trust posture.

## Use cases

- **Sybil filter for airdrops** — gate based on `confidence ≥ 0.618`
- **Weighted matchmaking** — pair players by `archetype`
- **Community gates** — Discord roles, DAO membership, IRL meetups
- **Proof-of-human for AI-agent gating** — a wallet that played 5
  attested games of chess is statistically improbable to be a bot

## Why no API call?

The SDK reads Metaplex Core asset accounts directly via Umi. No B&C
backend is involved. If B&C disappears tomorrow, your dapp keeps
working. **That is the primitive.**

## License

MIT. Use it. Fork it. Ship it.
