"use client";
// Write path: build with contract.Client (spec from chain), simulate, have the wallet sign, submit, wait.
import { Horizon, Operation, Asset, TransactionBuilder, BASE_FEE, humanizeEvents, xdr } from "@stellar/stellar-sdk";
import { client, submitAndWait } from "./chain.ts";
import type { NetworkConfig } from "./networks.ts";

/**
 * Contract that raised the first error in a failed simulation, from its diagnostic events. Error codes overlap
 * between contracts (the USDC SAC's #10/#13 vs the pool's), so the message carries the origin: "… @C…".
 */
export function simError(sim: unknown): string | null {
  const s = sim as { error?: unknown; events?: unknown[] } | undefined;
  if (!s || !s.error) return null;
  let origin = "";
  try {
    const evs = (s.events ?? []).map((e) => (typeof e === "string" ? xdr.DiagnosticEvent.fromXDR(e, "base64") : (e as xdr.DiagnosticEvent)));
    const first = humanizeEvents(evs).find((h) => Array.isArray(h.topics) && h.topics[0] === "error" && h.contractId);
    if (first?.contractId) origin = ` @${first.contractId}`;
  } catch {
    /* events unreadable: fall back to the bare error */
  }
  return `${String(s.error)}${origin}`;
}

export type Step = "simulate" | "sign" | "submit" | "confirm";

export interface TxResult { hash: string; value: unknown }

export async function invoke(
  net: NetworkConfig,
  contractId: string,
  fn: string,
  args: Record<string, unknown>,
  publicKey: string,
  sign: (xdr: string) => Promise<string>,
  onStep?: (s: Step) => void,
): Promise<TxResult> {
  onStep?.("simulate");
  const c = await client(net, contractId, publicKey);
  const tx = await c[fn](args);
  // Simulation errors surface here with the contract error code.
  const se = simError(tx.simulation);
  if (se) throw new Error(se);
  onStep?.("sign");
  const sent = await tx.signAndSend({
    signTransaction: async (xdr: string) => {
      const signed = await sign(xdr);
      onStep?.("submit");
      return { signedTxXdr: signed, signerAddress: publicKey };
    },
  });
  onStep?.("confirm");
  const hash = sent.sendTransactionResponse?.hash ?? sent.getTransactionResponse?.txHash ?? "";
  let value: unknown = sent.result;
  if (value && typeof value === "object" && "isOk" in value && typeof (value as { isOk: unknown }).isOk === "function") {
    const r = value as { isOk(): boolean; unwrap(): unknown; unwrapErr(): unknown };
    if (!r.isOk()) throw new Error(`Error(Contract, #${JSON.stringify(r.unwrapErr())})`);
    value = r.unwrap();
  }
  return { hash, value };
}

/** Simulate a write without signing; returns null when it would succeed, else the error message. */
export async function preflight(net: NetworkConfig, contractId: string, fn: string, args: Record<string, unknown>, publicKey: string): Promise<string | null> {
  try {
    const c = await client(net, contractId, publicKey);
    const tx = await c[fn](args);
    const se = simError(tx.simulation);
    if (se) return se;
    const r = tx.result as unknown;
    if (r && typeof r === "object" && "isOk" in r && typeof (r as { isOk: unknown }).isOk === "function" && !(r as { isOk(): boolean }).isOk()) {
      const e = (r as unknown as { unwrapErr(): { code?: number } }).unwrapErr();
      return `Error(Contract, #${e?.code ?? JSON.stringify(e)})`;
    }
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

/** Classic account info for the connected wallet: exists, has USDC trustline, balances. */
export async function accountInfo(net: NetworkConfig, address: string) {
  const h = new Horizon.Server(net.horizonUrl);
  try {
    const a = await h.loadAccount(address);
    const usdc = a.balances.find(
      (b) => "asset_code" in b && b.asset_code === net.assets.usdcClassic.code && "asset_issuer" in b && b.asset_issuer === net.assets.usdcClassic.issuer,
    );
    const xlm = a.balances.find((b) => b.asset_type === "native");
    return { exists: true, trustline: !!usdc, usdc: usdc ? usdc.balance : "0", xlm: xlm ? xlm.balance : "0" };
  } catch {
    return { exists: false, trustline: false, usdc: "0", xlm: "0" };
  }
}

/** Add the USDC trustline (classic changeTrust), signed by the wallet. */
export async function addTrustline(net: NetworkConfig, address: string, sign: (xdr: string) => Promise<string>): Promise<string> {
  const h = new Horizon.Server(net.horizonUrl);
  const acct = await h.loadAccount(address);
  const tx = new TransactionBuilder(acct, { fee: BASE_FEE, networkPassphrase: net.passphrase })
    .addOperation(Operation.changeTrust({ asset: new Asset(net.assets.usdcClassic.code, net.assets.usdcClassic.issuer) }))
    .setTimeout(120)
    .build();
  const signed = await sign(tx.toXDR());
  return submitAndWait(net, TransactionBuilder.fromXDR(signed, net.passphrase));
}
