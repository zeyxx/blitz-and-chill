import { createHash } from "node:crypto";

export interface ArweaveUploader {
  uploadJson(payload: unknown): Promise<string>;
}

export class MockArweaveUploader implements ArweaveUploader {
  async uploadJson(payload: unknown): Promise<string> {
    const sha = createHash("sha256")
      .update(JSON.stringify(payload))
      .digest("hex")
      .slice(0, 16);
    return `mock://${sha}`;
  }
}

class IrysArweaveUploader implements ArweaveUploader {
  async uploadJson(payload: unknown): Promise<string> {
    const network = process.env.IRYS_NETWORK;
    const rpcUrl = process.env.SOLANA_RPC_URL;
    const secret = process.env.BLITZCHILL_PERMIT_SECRET_KEY;
    if (!network || !rpcUrl || !secret) {
      throw new Error(
        "IrysArweaveUploader missing env: IRYS_NETWORK / SOLANA_RPC_URL / BLITZCHILL_PERMIT_SECRET_KEY",
      );
    }
    if (network !== "devnet" && network !== "mainnet") {
      throw new Error(`IRYS_NETWORK must be "devnet" or "mainnet", got: ${network}`);
    }
    const { Uploader } = await import("@irys/upload");
    const { Solana } = await import("@irys/upload-solana");
    const irys = await Uploader(Solana)
      .withWallet(secret)
      .withRpc(rpcUrl)
      .network(network)
      .build();
    const buf = Buffer.from(JSON.stringify(payload));
    const tx = await irys.upload(buf, {
      tags: [{ name: "Content-Type", value: "application/json" }],
    });
    return `ar://${tx.id}`;
  }
}

let _singleton: ArweaveUploader | null = null;

export function getArweaveUploader(): ArweaveUploader {
  if (_singleton) return _singleton;
  _singleton = process.env.IRYS_NETWORK
    ? new IrysArweaveUploader()
    : new MockArweaveUploader();
  return _singleton;
}

export function __resetUploaderForTests() {
  _singleton = null;
}
