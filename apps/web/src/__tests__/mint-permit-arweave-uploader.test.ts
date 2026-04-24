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
  });

  it("returns the mock uploader when IRYS_NETWORK is unset", () => {
    expect(getArweaveUploader()).toBeInstanceOf(MockArweaveUploader);
  });
});
