// Decode NectarPool events into display rows (pure; unit-tested).
import type { ChainEvent } from "./chain.ts";

export interface Row { id: string; at: string; tx: string; kind: string; who: string | null; amount: bigint | null; detail: string; tranche: "senior" | "junior" | null }

const big = (v: unknown): bigint | null => (typeof v === "bigint" ? v : typeof v === "number" ? BigInt(v) : null);
const tr = (v: unknown) => (Number(v) === 1 ? "junior" : Number(v) === 0 ? "senior" : null);
const INCOME = ["Base yield", "Premium", "Liquidation discount", "Launch Boost"];

export function decode(e: ChainEvent): Row | null {
  const [name, a, b] = e.topics as [string, unknown, unknown];
  const v = (e.value ?? {}) as Record<string, unknown>;
  const base = { id: e.id, at: e.closedAt, tx: e.txHash };
  switch (name) {
    case "deposit":
    case "withdraw":
      return { ...base, kind: name === "deposit" ? "Deposit" : "Withdraw", who: String(b), amount: big(v.assets), detail: `${tr(a) === "junior" ? "Junior" : "Senior"}`, tranche: tr(a) };
    case "executed":
      return { ...base, kind: "Liquidation", who: String(b), amount: big(v.amount), detail: `Line #${String(a)} · profit ${fmt(big(v.profit))}`, tranche: null };
    case "income":
      return { ...base, kind: "Income", who: null, amount: big(v.gross), detail: `${INCOME[Number(v.kind)] ?? "Income"} · senior ${fmt(big(v.senior))} · junior ${fmt(big(v.junior))}`, tranche: null };
    case "loss_realized":
      return { ...base, kind: "Loss", who: null, amount: big(v.amount), detail: `junior ${fmt(big(v.junior_hit))} · senior ${fmt(big(v.senior_hit))}`, tranche: null };
    case "breaker_tripped":
      return { ...base, kind: "Breaker tripped", who: v.by ? String(v.by) : null, amount: null, detail: Number(v.reason) === 0 ? "stale price" : "price deviation", tranche: null };
    case "breaker_cleared":
      return { ...base, kind: "Breaker cleared", who: String(v.by ?? ""), amount: null, detail: "", tranche: null };
    case "paused":
      return { ...base, kind: v.paused ? "Paused" : "Unpaused", who: null, amount: null, detail: "Guardian", tranche: null };
    case "adapter_supplied":
      return { ...base, kind: "Supplied to Blend", who: null, amount: big(v.amount), detail: "", tranche: null };
    case "adapter_pulled":
      return { ...base, kind: "Recalled from Blend", who: null, amount: big(v.received), detail: "", tranche: null };
    case "harvested":
      return { ...base, kind: "Harvest", who: null, amount: big(v.gross), detail: "", tranche: null };
    case "line_set":
      return { ...base, kind: "Line updated", who: null, amount: big(v.notional_cap), detail: `Line #${String(v.id ?? a)} ${v.active ? "active" : "inactive"}`, tranche: null };
    case "config_set":
      return { ...base, kind: "Config changed", who: null, amount: null, detail: "via Timelock", tranche: null };
    default:
      return typeof name === "string" ? { ...base, kind: name, who: null, amount: null, detail: "", tranche: null } : null;
  }
}

function fmt(v: bigint | null): string {
  if (v === null) return "—";
  return (Number(v) / 1e7).toLocaleString("en-US", { maximumFractionDigits: 2 });
}
