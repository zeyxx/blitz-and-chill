import { describe, it, expect, beforeEach } from "vitest";
import {
  useMintPermitStore,
  mintCountForWallet,
} from "@/lib/mint-permit/permit-store";
import type { StoredPermit } from "@/lib/mint-permit/permit-store";

const sample = (wallet: string): StoredPermit => ({
  permit: {
    wallet,
    archetype: { id: "fantome", name: "Le Fantôme", tagline: "Test" },
    confidence: 0.7,
    uri: `mock://${wallet}`,
    issuedAt: 0,
    issuer: "ISSUER",
  },
  signatureBase58: "SIG",
  uri: `mock://${wallet}`,
  receivedAt: Date.now(),
});

describe("mint-permit store", () => {
  beforeEach(() => {
    localStorage.clear();
    useMintPermitStore.setState({ byWallet: {} });
  });

  it("starts empty", () => {
    expect(useMintPermitStore.getState().byWallet).toEqual({});
    expect(useMintPermitStore.getState().getPermit("anything")).toBeNull();
  });

  it("recordPermit indexes by wallet and getPermit retrieves it", () => {
    const entry = sample("walletA");
    useMintPermitStore.getState().recordPermit(entry);
    expect(useMintPermitStore.getState().getPermit("walletA")).toEqual(entry);
    expect(useMintPermitStore.getState().getPermit("walletB")).toBeNull();
  });

  it("recordPermit overwrites the previous entry for the same wallet", () => {
    const e1 = sample("walletA");
    const e2 = { ...sample("walletA"), uri: "mock://newer" };
    useMintPermitStore.getState().recordPermit(e1);
    useMintPermitStore.getState().recordPermit(e2);
    expect(useMintPermitStore.getState().getPermit("walletA")?.uri).toBe("mock://newer");
  });

  it("clearWallet removes only that wallet", () => {
    useMintPermitStore.getState().recordPermit(sample("walletA"));
    useMintPermitStore.getState().recordPermit(sample("walletB"));
    useMintPermitStore.getState().clearWallet("walletA");
    expect(useMintPermitStore.getState().getPermit("walletA")).toBeNull();
    expect(useMintPermitStore.getState().getPermit("walletB")).not.toBeNull();
  });

  it("clearAll empties the store", () => {
    useMintPermitStore.getState().recordPermit(sample("walletA"));
    useMintPermitStore.getState().recordPermit(sample("walletB"));
    useMintPermitStore.getState().clearAll();
    expect(useMintPermitStore.getState().byWallet).toEqual({});
  });

  it("persists to localStorage under mint-permit:cache:v1", () => {
    useMintPermitStore.getState().recordPermit(sample("walletA"));
    const raw = localStorage.getItem("mint-permit:cache:v1");
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw!);
    expect(parsed.state.byWallet.walletA.uri).toBe("mock://walletA");
  });

  it("mintCountForWallet returns 1 if present, 0 otherwise", () => {
    expect(mintCountForWallet(useMintPermitStore.getState(), "walletA")).toBe(0);
    useMintPermitStore.getState().recordPermit(sample("walletA"));
    expect(mintCountForWallet(useMintPermitStore.getState(), "walletA")).toBe(1);
  });
});
