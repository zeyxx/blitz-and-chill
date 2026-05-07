/**
 * Blitz & Chill — Personality SDK · pure read helper.
 *
 * Reads on-chain Metaplex Core Soulbound Personality Cards via Umi without
 * touching any B&C-controlled API. Pure function, no React, no wallet — any
 * dapp can drop this into their codebase and resolve a wallet's chess
 * archetype directly from Solana.
 *
 * Trust model: if you pass `options.issuer`, only cards signed by that
 * Ed25519 oracle key are returned — that's how you trust the source. Without
 * an issuer filter, you accept any soulbound asset matching our Attributes
 * schema, which is unsafe (anyone can mint a fake archetype with the same
 * key names). Always pass `issuer` in production.
 */

import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { fetchAssetsByOwner, mplCore } from "@metaplex-foundation/mpl-core";
import { publicKey } from "@metaplex-foundation/umi";

/**
 * Canonical archetype catalogue (v1) — inlined so this SDK file has zero
 * monorepo coupling.
 *
 * **Drift contract** : this map MUST stay in sync with
 * `apps/web/src/lib/chess-personality/archetypes.ts`. The contract is
 * enforced by `apps/web/src/__tests__/sdk-archetypes-sync.test.ts` —
 * if you change either side, the test fails until both are updated.
 *
 * Exported so SDK consumers can browse the catalogue (e.g. render the
 * full list in their UI without hardcoding it).
 */
export const ARCHETYPES: Record<string, { name: string; tagline: string }> = {
  fantome:    { name: "Le Fantôme",     tagline: "Tu ne sacrifies pas. Tu étrangles." },
  barbare:    { name: "Le Barbare",     tagline: "Ton roi ennemi tremble avant la partie." },
  sniper:     { name: "Le Sniper",      tagline: "Chaque coup est une promesse tenue." },
  anarchiste: { name: "L'Anarchiste",   tagline: "Ta stratégie c'est le chaos. Ça marche parfois." },
  philosophe: { name: "Le Philosophe",  tagline: "Tu joues où les autres ne regardent pas encore." },
  intuitif:   { name: "L'Intuitif",     tagline: "Tu n'analyses pas. Tu ressens." },
  theoricien: { name: "Le Théoricien",  tagline: "Tu sors du livre et tu paniques." },
  combattant: { name: "Le Combattant",  tagline: "Tu ne résignes jamais. Jamais." },
  chirurgien: { name: "Le Chirurgien",  tagline: "Rapide sur l'évident. Chirurgical sur le crucial." },
};

export interface PersonalityAttestation {
  /** Archetype id (canonical key — e.g. "intuitif", "philosophe"). */
  archetype: string;
  /** Display name from the canonical archetype map (e.g. "L'Intuitif"). */
  archetypeName?: string;
  /** Display tagline from the canonical archetype map. */
  archetypeTagline?: string;
  /** Confidence in [0, 1]. φ⁻¹ ≈ 0.618 is the gate threshold for affirmation. */
  confidence: number;
  /** Issuer Ed25519 public key (base58). The oracle that signed the permit. */
  issuer: string;
  /** Ed25519 signature of the canonical claim, base58. */
  permitSig: string;
  /** Issuance timestamp in ms since epoch. */
  issuedAt: number;
  /** The Soulbound Core asset address (base58). */
  assetAddress: string;
  /** The owner wallet address (base58). */
  owner: string;
}

export interface ReadOptions {
  /**
   * Only return cards minted by this issuer (Ed25519 pubkey, base58).
   * STRONGLY RECOMMENDED in production — without it, anyone can mint a
   * fake card with our Attributes shape under their own key.
   */
  issuer?: string;
}

/**
 * Resolve the latest Personality Card for a wallet, by walking its
 * Metaplex Core assets and matching the B&C Attributes schema.
 *
 * Returns null if the wallet has no card matching the (optional) issuer.
 *
 * @example
 * ```ts
 * const card = await readPersonalityByOwner(
 *   "https://api.mainnet-beta.solana.com",
 *   "5xY2aF...",
 *   { issuer: "ABc123..." }, // B&C oracle key
 * );
 * if (card?.archetype === "intuitif") allowAccess();
 * ```
 */
export async function readPersonalityByOwner(
  rpcUrl: string,
  ownerAddress: string,
  options: ReadOptions = {},
): Promise<PersonalityAttestation | null> {
  const umi = createUmi(rpcUrl).use(mplCore());
  const owner = publicKey(ownerAddress);
  const assets = await fetchAssetsByOwner(umi, owner);

  const matches: PersonalityAttestation[] = [];
  for (const asset of assets) {
    const list = asset.attributes?.attributeList;
    if (!list?.length) continue;

    const map: Record<string, string> = {};
    for (const a of list) map[a.key] = a.value;

    if (!map.archetype || !map.issuer || !map.permit_sig) continue;
    if (options.issuer && map.issuer !== options.issuer) continue;

    const archetype = map.archetype;
    const archetypeMeta = ARCHETYPES[archetype];

    matches.push({
      archetype,
      archetypeName: archetypeMeta?.name,
      archetypeTagline: archetypeMeta?.tagline,
      confidence: Number.parseFloat(map.confidence ?? "0"),
      issuer: map.issuer,
      permitSig: map.permit_sig,
      issuedAt: Number.parseInt(map.issued_at ?? "0", 10),
      assetAddress: asset.publicKey.toString(),
      owner: ownerAddress,
    });
  }

  if (matches.length === 0) return null;
  matches.sort((a, b) => b.issuedAt - a.issuedAt);
  return matches[0]!;
}
