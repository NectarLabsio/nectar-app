// Read access to Nectar contracts via Soroban RPC simulation. Works on server and client.
// Contract specs are fetched from the network by contract.Client.from (no generated bindings to drift).
import { contract, rpc, xdr, scValToNative, Address } from "@stellar/stellar-sdk";
import type { NetworkConfig } from "./networks.ts";

type Client = contract.Client & Record<string, (args?: Record<string, unknown>, opts?: Record<string, unknown>) => Promise<contract.AssembledTransaction<unknown>>>;

const clients = new Map<string, Promise<Client>>();

export function client(net: NetworkConfig, contractId: string, publicKey?: string): Promise<Client> {
  const key = `${net.id}:${contractId}:${publicKey ?? ""}`;
  let c = clients.get(key);
  if (!c) {
    c = contract.Client.from({ contractId, rpcUrl: net.rpcUrl, networkPassphrase: net.passphrase, publicKey }) as Promise<Client>;
    c.catch(() => clients.delete(key));
    clients.set(key, c);
  }
  return c;
}

/** Call a read-only function and unwrap Result<> values. Throws on contract error. */
export async function read<T = unknown>(net: NetworkConfig, contractId: string, fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const c = await client(net, contractId);
  const tx = await c[fn](args);
  const r = tx.result as unknown;
  if (r && typeof r === "object" && "isOk" in (r as object) && typeof (r as { isOk: unknown }).isOk === "function") {
    const res = r as { isOk(): boolean; unwrap(): T; unwrapErr(): { message?: string } };
    if (!res.isOk()) throw new Error(`${fn}: ${JSON.stringify(res.unwrapErr())}`);
    return res.unwrap();
  }
  return r as T;
}

/** Like read(), but returns null instead of throwing. */
export async function tryRead<T = unknown>(net: NetworkConfig, contractId: string, fn: string, args: Record<string, unknown> = {}): Promise<T | null> {
  try {
    return await read<T>(net, contractId, fn, args);
  } catch {
    return null;
  }
}

export function server(net: NetworkConfig) {
  return new rpc.Server(net.rpcUrl);
}

/** SEP-41 balance of `holder` for token `token` (stroops). */
export async function tokenBalance(net: NetworkConfig, token: string, holder: string): Promise<bigint> {
  const b = await tryRead<bigint>(net, token, "balance", { id: holder });
  return b ?? 0n;
}

export interface ChainEvent {
  id: string;
  ledger: number;
  closedAt: string;
  txHash: string;
  contractId: string;
  topics: unknown[];
  value: unknown;
}

/** Recent contract events (RPC keeps about 7 days). */
export async function recentEvents(net: NetworkConfig, contractIds: string[], lookbackLedgers = 17_280 * 6, limit = 200): Promise<ChainEvent[]> {
  const s = server(net);
  const latest = await s.getLatestLedger();
  const startLedger = Math.max(latest.sequence - lookbackLedgers, 1);
  try {
    const res = await s.getEvents({ startLedger, filters: [{ type: "contract", contractIds }], limit });
    return res.events.map((e) => ({
      id: e.id,
      ledger: e.ledger,
      closedAt: e.ledgerClosedAt,
      txHash: e.txHash,
      contractId: typeof e.contractId === "string" ? e.contractId : e.contractId?.toString() ?? "",
      topics: e.topic.map((t: xdr.ScVal) => safeNative(t)),
      value: safeNative(e.value),
    }));
  } catch {
    return [];
  }
}

function safeNative(v: xdr.ScVal): unknown {
  try {
    return scValToNative(v);
  } catch {
    return null;
  }
}

export function isAddress(a: string): boolean {
  try {
    Address.fromString(a);
    return true;
  } catch {
    return false;
  }
}

/** Submit a signed classic or Soroban transaction through RPC and wait for the result (Horizon submission times out under load). */
export async function submitAndWait(net: NetworkConfig, tx: Parameters<rpc.Server["sendTransaction"]>[0]): Promise<string> {
  const s = server(net);
  const sent = await s.sendTransaction(tx);
  if (sent.status === "ERROR") throw new Error(`Submission rejected (${sent.hash}): ${sent.errorResult ? sent.errorResult.toXDR("base64") : "error"}`);
  const r = await s.pollTransaction(sent.hash, { attempts: 30 });
  if (r.status !== "SUCCESS") throw new Error(`Transaction ${r.status.toLowerCase()}: ${sent.hash}`);
  return sent.hash;
}
