// Testnet-only faucet: sends test USDC from a dedicated faucet account (FAUCET_SECRET, never the deployer).
// The faucet account holds no power over Nectar; it only holds test USDC.
import { Horizon, Keypair, Operation, Asset, TransactionBuilder, BASE_FEE, StrKey } from "@stellar/stellar-sdk";
import { TESTNET, NET } from "@/lib/networks";
import { submitAndWait } from "@/lib/chain";

const AMOUNT = "1000";
const WINDOW_MS = 24 * 3600 * 1000;
const seen = new Map<string, number>();

export async function POST(req: Request) {
  if (NET.id !== "testnet") return Response.json({ error: "The faucet only runs on testnet." }, { status: 404 });
  const secret = process.env.FAUCET_SECRET;
  if (!secret) return Response.json({ error: "Faucet not configured." }, { status: 503 });
  let address = "";
  try {
    address = String((await req.json()).address ?? "");
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  if (!StrKey.isValidEd25519PublicKey(address)) return Response.json({ error: "Not a valid Stellar account address." }, { status: 400 });
  const last = seen.get(address);
  if (last && Date.now() - last < WINDOW_MS) return Response.json({ error: "Already sent to this address in the last 24 hours." }, { status: 429 });

  const h = new Horizon.Server(TESTNET.horizonUrl);
  const usdc = new Asset(TESTNET.assets.usdcClassic.code, TESTNET.assets.usdcClassic.issuer);
  try {
    const dest = await h.loadAccount(address);
    const tl = dest.balances.find((b) => "asset_code" in b && b.asset_code === usdc.code && "asset_issuer" in b && b.asset_issuer === usdc.issuer);
    if (!tl) return Response.json({ error: "Add the USDC trustline first." }, { status: 400 });
    if (Number(tl.balance) >= 10_000) return Response.json({ error: "This account already holds plenty of test USDC." }, { status: 429 });
  } catch {
    return Response.json({ error: "Account not found on testnet. Fund it with Friendbot first." }, { status: 400 });
  }
  try {
    const kp = Keypair.fromSecret(secret);
    const src = await h.loadAccount(kp.publicKey());
    const tx = new TransactionBuilder(src, { fee: BASE_FEE, networkPassphrase: TESTNET.passphrase })
      .addOperation(Operation.payment({ destination: address, asset: usdc, amount: AMOUNT }))
      .setTimeout(60)
      .build();
    tx.sign(kp);
    seen.set(address, Date.now());
    const hash = await submitAndWait(TESTNET, tx);
    return Response.json({ amount: AMOUNT, hash });
  } catch {
    seen.delete(address);
    return Response.json({ error: "Faucet transfer failed. Try again shortly." }, { status: 502 });
  }
}
