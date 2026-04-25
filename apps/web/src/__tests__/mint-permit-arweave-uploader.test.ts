import { describe, it, expect, beforeEach } from "vitest";
import {
  MockArweaveUploader,
  getArweaveUploader,
  __resetUploaderForTests,
} from "@/lib/mint-permit/arweave-uploader";

describe("MockArweaveUploader", () => {
  it("returns a mock:// URI deterministic from payload sha", async () => {
    const u = new MockArweaveUploader();
    const a = await u.uploadJson({ a: 1 });
    const b = await u.uploadJson({ a: 1 });
    expect(a).toBe(b);
    expect(a).toMatch(/^mock:\/\/[a-f0-9]{8,}$/);
  });

  it("returns different URIs for different payloads", async () => {
    const u = new MockArweaveUploader();
    const a = await u.uploadJson({ a: 1 });
    const b = await u.uploadJson({ a: 2 });
    expect(a).not.toBe(b);
  });
});

describe("getArweaveUploader", () => {
  beforeEach(() => {
    __resetUploaderForTests();
    delete process.env.IRYS_NETWORK;
    delete process.env.SOLANA_RPC_URL;
    delete process.env.BLITZCHILL_PERMIT_SECRET_KEY;
  });

  it("returns the mock uploader when IRYS_NETWORK is unset", () => {
    expect(getArweaveUploader()).toBeInstanceOf(MockArweaveUploader);
  });

  it("returns the IrysArweaveUploader when IRYS_NETWORK is set", () => {
    process.env.IRYS_NETWORK = "devnet";
    const u = getArweaveUploader();
    expect(u).not.toBeInstanceOf(MockArweaveUploader);
  });

  it("Irys impl throws on missing SOLANA_RPC_URL or secret", async () => {
    process.env.IRYS_NETWORK = "devnet";
    const u = getArweaveUploader();
    await expect(u.uploadJson({ a: 1 })).rejects.toThrow(/missing env/);
  });

  it("Irys impl throws on invalid IRYS_NETWORK value", async () => {
    process.env.IRYS_NETWORK = "wrong";
    process.env.SOLANA_RPC_URL = "https://api.devnet.solana.com";
    process.env.BLITZCHILL_PERMIT_SECRET_KEY = "x";
    const u = getArweaveUploader();
    await expect(u.uploadJson({ a: 1 })).rejects.toThrow(/IRYS_NETWORK must be/);
  });
});
