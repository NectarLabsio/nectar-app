import { test } from "node:test";
import assert from "node:assert/strict";
import { tvl, coverageBps, juniorRatioBps, bufferRequired, instantLiquidity, capacity, lineHeadroom, lineLive, type Line, type PoolConfig } from "./state.ts";

const cfg = { adapter_buffer_bps: 2000, capacity_bps: 10000 } as PoolConfig;
const s = { senior: { assets: 800n, shares: 800n }, junior: { assets: 200n, shares: 200n }, committedTotal: 1000n, config: cfg, poolCash: 500n, feesAccrued: 20n, prepaidTotal: 30n };

test("derived metrics", () => {
  assert.equal(tvl(s), 1000n);
  assert.equal(coverageBps(s), 2000);
  assert.equal(coverageBps({ ...s, committedTotal: 0n }), null);
  assert.equal(juniorRatioBps(s), 2000);
  assert.equal(juniorRatioBps({ senior: { assets: 0n, shares: 0n }, junior: { assets: 0n, shares: 0n } }), null);
  assert.equal(bufferRequired(s), 200n);
  assert.equal(instantLiquidity(s), 450n);
  assert.equal(instantLiquidity({ poolCash: 10n, feesAccrued: 20n, prepaidTotal: 0n }), 0n, "never negative");
  assert.equal(capacity(s), 1000n);
  assert.equal(bufferRequired({ ...s, config: null }), 0n);
});

const line = (o: Partial<Line> & { cap?: bigint; per?: bigint; expiry?: bigint }): Line => ({
  id: 1n, active: true, used: 0n, total_drawn: 0n, total_profit: 0n, executions: 0n, prepaid_premium: 0n, last_accrual: 0n, exhausted_at: 0n,
  params: { market: "", collateral: "", executor: "", mode: 0, notional_cap: o.cap ?? 100n, per_exec_cap: o.per ?? 30n, haircut_bps: 0, discount_floor_bps: 0, premium_bps_per_year: 0, payer: null, expiry: o.expiry ?? 0n },
  ...o,
});

test("line headroom = min(cap - used, per_exec), never negative", () => {
  assert.equal(lineHeadroom(line({})), 30n);
  assert.equal(lineHeadroom(line({ used: 90n })), 10n);
  assert.equal(lineHeadroom(line({ used: 120n })), 0n);
});

test("lineLive respects active and expiry", () => {
  assert.equal(lineLive(line({}), 100n), true);
  assert.equal(lineLive(line({ active: false }), 100n), false);
  assert.equal(lineLive(line({ expiry: 50n }), 100n), false);
  assert.equal(lineLive(line({ expiry: 150n }), 100n), true);
});
