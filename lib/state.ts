// Protocol snapshot: everything the public pages show, read from chain in one pass.
import { read, tryRead, tokenBalance } from "./chain.ts";
import { collateralSymbol, type NetworkConfig } from "./networks.ts";

export interface Tranche { assets: bigint; shares: bigint }
export interface PoolConfig {
  usdc: string; admin: string; guardian: string;
  senior_cap: bigint; junior_cap: bigint; senior_daily_limit: bigint; cooldown_secs: bigint;
  min_coverage_bps: number; min_junior_ratio_bps: number;
  fee_base_bps: number; fee_premium_bps: number; fee_discount_bps: number; keeper_bps: number;
  junior_weight: number; capacity_bps: number; premium_grace_secs: bigint; adapter_buffer_bps: number;
}
export interface LineParams {
  market: string; collateral: string; executor: string; mode: unknown;
  notional_cap: bigint; per_exec_cap: bigint; haircut_bps: number; discount_floor_bps: number;
  premium_bps_per_year: number; payer: string | null | undefined; expiry: bigint;
}
export interface Line {
  id: bigint; params: LineParams; active: boolean; used: bigint; total_drawn: bigint; total_profit: bigint;
  executions: bigint; prepaid_premium: bigint; last_accrual: bigint; exhausted_at: bigint;
}
export interface Operator {
  address: string; name: string; bond: bigint; status: unknown; registered_at: bigint; unlock_at: bigint;
  executions: bigint; successes: bigint; total_profit: bigint; total_latency_ledgers: bigint;
}
export interface TimelockOp { id: number; target: string; func: string; eta: bigint; args: unknown[] }

export interface Snapshot {
  network: string;
  fetchedAt: number;
  ok: boolean;
  error?: string;
  config: PoolConfig | null;
  senior: Tranche;
  junior: Tranche;
  paused: boolean;
  committedTotal: bigint;
  feesAccrued: bigint;
  prepaidTotal: bigint;
  poolCash: bigint;
  adapter: { address: string | null; principal: bigint; yieldCash: bigint; value: bigint | null };
  lines: Line[];
  collateral: {
    asset: string; symbol: string; paused: boolean; price: { price: bigint; decimals: number; timestamp: bigint } | null;
    maxDeviationBps: number | null; maxStalenessSecs: bigint | null; committed: bigint; cap: bigint;
  }[];
  operators: Operator[];
  registry: { min_bond: bigint; unbonding_secs: bigint; guardian: string; admin: string } | null;
  timelock: { admin: string; standard_delay: bigint; upgrade_delay: bigint; queued: TimelockOp[] } | null;
  versions: Record<string, number | null>;
}

const Z = 0n;

function statusName(s: unknown): string {
  if (Array.isArray(s)) return String(s[0]);
  if (typeof s === "number") return ["Active", "Deactivated", "Unbonding"][s] ?? String(s);
  if (s && typeof s === "object" && "tag" in s) return String((s as { tag: unknown }).tag);
  return String(s);
}
export { statusName };

const memo = new Map<string, { at: number; p: Promise<Snapshot> }>();
const TTL_MS = 20_000;

/** Cached snapshot (per server instance, 20 s). */
export function getSnapshot(net: NetworkConfig): Promise<Snapshot> {
  const m = memo.get(net.id);
  if (m && Date.now() - m.at < TTL_MS) return m.p;
  const p = snapshot(net);
  memo.set(net.id, { at: Date.now(), p });
  p.then((s) => { if (!s.ok) memo.delete(net.id); });
  return p;
}

export async function snapshot(net: NetworkConfig): Promise<Snapshot> {
  const c = net.contracts;
  const base: Snapshot = {
    network: net.id, fetchedAt: Date.now(), ok: false, config: null,
    senior: { assets: Z, shares: Z }, junior: { assets: Z, shares: Z }, paused: false,
    committedTotal: Z, feesAccrued: Z, prepaidTotal: Z, poolCash: Z,
    adapter: { address: null, principal: Z, yieldCash: Z, value: null },
    lines: [], collateral: [], operators: [], registry: null, timelock: null, versions: {},
  };
  try {
    const [config, sA, sS, jA, jS, paused, committed, fees, prepaid, cash, adapterAddr, adapterPos] = await Promise.all([
      read<PoolConfig>(net, c.pool, "config"),
      read<bigint>(net, c.pool, "total_assets"),
      read<bigint>(net, c.pool, "total_supply"),
      read<bigint>(net, c.pool, "junior_total_assets"),
      read<bigint>(net, c.pool, "junior_total_supply"),
      read<boolean>(net, c.pool, "paused"),
      read<bigint>(net, c.pool, "committed_total"),
      read<bigint>(net, c.pool, "fees_accrued"),
      read<bigint>(net, c.pool, "prepaid_total"),
      tokenBalance(net, net.assets.usdc, c.pool),
      tryRead<string | null>(net, c.pool, "adapter"),
      tryRead<[bigint, bigint]>(net, c.pool, "adapter_position"),
    ]);
    Object.assign(base, {
      config, senior: { assets: sA, shares: sS }, junior: { assets: jA, shares: jS }, paused,
      committedTotal: committed, feesAccrued: fees, prepaidTotal: prepaid, poolCash: cash,
    });
    base.adapter = {
      address: adapterAddr ?? null,
      principal: adapterPos?.[0] ?? Z,
      yieldCash: adapterPos?.[1] ?? Z,
      value: adapterAddr ? await tryRead<bigint>(net, adapterAddr, "total_managed_assets") : null,
    };

    // Lines: ids start at 1 and are never reused; walk until LineNotFound.
    const lines: Line[] = [];
    for (let start = 1; start <= 64; start += 8) {
      const batch = await Promise.all(Array.from({ length: 8 }, (_, i) => tryRead<Line>(net, c.pool, "line", { id: BigInt(start + i) })));
      const found = batch.filter((l): l is Line => l !== null);
      lines.push(...found);
      if (found.length < 8) break;
    }
    base.lines = lines;

    const collaterals = Array.from(new Set([net.assets.xlm, ...Object.keys(net.assets.collateral), ...lines.map((l) => l.params.collateral)]));
    base.collateral = await Promise.all(
      collaterals.map(async (asset) => {
        const [cfg, p, pausedC, exp] = await Promise.all([
          tryRead<{ max_deviation_bps: number; max_staleness_secs: bigint }>(net, c.pool, "collateral_config", { collateral: asset }),
          tryRead<[bigint, number, bigint]>(net, c.pool, "oracle_price", { collateral: asset }),
          tryRead<boolean>(net, c.pool, "collateral_paused", { collateral: asset }),
          tryRead<[bigint, bigint]>(net, c.pool, "collateral_exposure", { collateral: asset }),
        ]);
        return {
          asset, symbol: collateralSymbol(net, asset),
          paused: !!pausedC,
          price: p ? { price: p[0], decimals: p[1], timestamp: p[2] } : null,
          maxDeviationBps: cfg?.max_deviation_bps ?? null, maxStalenessSecs: cfg?.max_staleness_secs ?? null,
          committed: exp?.[0] ?? Z, cap: exp?.[1] ?? Z,
        };
      }),
    );

    const [regCfg, ops, tlCfg] = await Promise.all([
      tryRead<{ admin: string; guardian: string; min_bond: bigint; unbonding_secs: bigint }>(net, c.registry, "config"),
      tryRead<string[]>(net, c.registry, "operators"),
      tryRead<{ admin: string; standard_delay: bigint; upgrade_delay: bigint }>(net, c.timelock, "config"),
    ]);
    base.registry = regCfg;
    base.operators = (
      await Promise.all((ops ?? []).map(async (a) => {
        const o = await tryRead<Omit<Operator, "address">>(net, c.registry, "operator", { operator: a });
        return o ? { address: a, ...o } : null;
      }))
    ).filter((x): x is Operator => x !== null);

    if (tlCfg) {
      // Executed and cancelled operations are deleted, so ids have gaps; scan in batches until a fully empty batch.
      const queued: TimelockOp[] = [];
      for (let start = 1; start <= 400; start += 10) {
        const batch = await Promise.all(Array.from({ length: 10 }, (_, i) =>
          tryRead<{ target: string; func: string; eta: bigint; args: unknown[] }>(net, c.timelock, "operation", { id: BigInt(start + i) })));
        batch.forEach((op, i) => { if (op) queued.push({ id: start + i, ...op }); });
        if (batch.every((b) => b === null) && start > 10) break;
      }
      base.timelock = { ...tlCfg, queued };
    }

    const vs = await Promise.all(Object.entries(c).map(async ([k, id]) => [k, await tryRead<number>(net, id, "version")] as const));
    base.versions = Object.fromEntries(vs);
    base.ok = true;
  } catch (e) {
    base.error = e instanceof Error ? e.message : String(e);
  }
  return base;
}

// ---- derived metrics (pure; unit-tested)

export function tvl(s: Pick<Snapshot, "senior" | "junior">): bigint {
  return s.senior.assets + s.junior.assets;
}

/** Junior coverage of committed notional, in bps (A_j / committed). */
export function coverageBps(s: Pick<Snapshot, "junior" | "committedTotal">): number | null {
  if (s.committedTotal === 0n) return null;
  return Number((s.junior.assets * 10_000n) / s.committedTotal);
}

/** Junior share of total assets, in bps. */
export function juniorRatioBps(s: Pick<Snapshot, "senior" | "junior">): number | null {
  const t = tvl(s);
  if (t === 0n) return null;
  return Number((s.junior.assets * 10_000n) / t);
}

/** Cash the pool must keep (buffer), in stroops. */
export function bufferRequired(s: Pick<Snapshot, "senior" | "junior" | "config">): bigint {
  if (!s.config) return 0n;
  return (tvl(s) * BigInt(s.config.adapter_buffer_bps)) / 10_000n;
}

/** Instantly withdrawable liquidity: pool cash minus fees and prepaid premiums it holds for others. */
export function instantLiquidity(s: Pick<Snapshot, "poolCash" | "feesAccrued" | "prepaidTotal">): bigint {
  const v = s.poolCash - s.feesAccrued - s.prepaidTotal;
  return v > 0n ? v : 0n;
}

export function capacity(s: Pick<Snapshot, "senior" | "junior" | "config">): bigint {
  if (!s.config) return 0n;
  return (tvl(s) * BigInt(s.config.capacity_bps)) / 10_000n;
}

export function lineHeadroom(l: Line): bigint {
  const left = l.params.notional_cap - l.used;
  return left < l.params.per_exec_cap ? (left > 0n ? left : 0n) : l.params.per_exec_cap;
}

export function lineLive(l: Line, now = BigInt(Math.floor(Date.now() / 1000))): boolean {
  return l.active && (l.params.expiry === 0n || l.params.expiry > now);
}
