import { describe, it, expect } from "vitest";
import { buildOnChainAttributes } from "@/lib/mint-permit/card-attributes";
import type { MintPermit } from "@/lib/mint-permit/permit-signer";

const permit: MintPermit = {
  wallet: "11111111111111111111111111111111",
  archetype: { id: "sniper", name: "Le Sniper", tagline: "Strike when ready" },
  confidence: 0.618,
  uri: "https://arweave.net/abc",
  issuedAt: 1700000000,
  issuer: "ISSUERPUBKEY",
};

function attrMap(sig: string): Record<string, string> {
  return Object.fromEntries(
    buildOnChainAttributes(permit, sig).map((a) => [a.key, a.value]),
  );
}

describe("buildOnChainAttributes", () => {
  it("includes the archetype id and the card schema version", () => {
    const map = attrMap("SIGBASE58");
    expect(map.archetype).toBe("sniper");
    expect(map.schema_version).toBe("card/v2");
  });

  // Byte-compat: personality-sdk/read.ts parses `confidence` via parseFloat, so
  // the on-chain attribute must stay a [0,1] float string even though its
  // semantics are now sample-adequacy, not a humanity score.
  it("keeps confidence as a [0,1] float string for SDK byte-compat", () => {
    const conf = attrMap("SIGBASE58").confidence ?? "";
    expect(conf).toBe("0.618");
    const n = Number.parseFloat(conf);
    expect(n).toBeGreaterThanOrEqual(0);
    expect(n).toBeLessThanOrEqual(1);
  });

  it("carries issuer, permit signature and issued_at provenance", () => {
    const map = attrMap("SIGBASE58");
    expect(map.issuer).toBe("ISSUERPUBKEY");
    expect(map.permit_sig).toBe("SIGBASE58");
    expect(map.issued_at).toBe("1700000000");
  });
});
