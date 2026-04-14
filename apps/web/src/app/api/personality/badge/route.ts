import { NextRequest, NextResponse } from "next/server";
import { Connection, PublicKey } from "@solana/web3.js";

const TOKEN_MINT = "9zB5wRarXMj86MymwLumSKA1Dx35zPqqKfcZtK1Spump";

const SOLANA_RPC =
  process.env.SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com";

export async function GET(request: NextRequest) {
  const address = request.nextUrl.searchParams.get("address");

  if (!address) {
    return NextResponse.json({ error: "Missing address" }, { status: 400 });
  }

  let pubkey: PublicKey;
  try {
    pubkey = new PublicKey(address);
  } catch {
    return NextResponse.json({ error: "Invalid address" }, { status: 400 });
  }

  try {
    const connection = new Connection(SOLANA_RPC, "confirmed");
    const mint = new PublicKey(TOKEN_MINT);

    const tokenAccounts = await connection.getParsedTokenAccountsByOwner(pubkey, {
      mint,
    });

    const balance = tokenAccounts.value.reduce((sum, account) => {
      const amount =
        account.account.data.parsed?.info?.tokenAmount?.uiAmount ?? 0;
      return sum + amount;
    }, 0);

    return NextResponse.json({ isHolder: balance > 0, balance });
  } catch (error) {
    console.error("[API] GET /api/personality/badge error:", error);
    // Fail gracefully — badge is cosmetic, don't break the page
    return NextResponse.json({ isHolder: false, balance: 0 });
  }
}
