import { test } from "node:test";
import assert from "node:assert/strict";
import { decode } from "./events.ts";

const base = { id: "1", ledger: 1, closedAt: "2026-01-01T00:00:00Z", txHash: "ab", contractId: "C" };

test("decodes deposits, executions, losses", () => {
  const d = decode({ ...base, topics: ["deposit", 1, "GABC"], value: { assets: 50n, shares: 49n } })!;
  assert.equal(d.kind, "Deposit"); assert.equal(d.tranche, "junior"); assert.equal(d.amount, 50n); assert.equal(d.who, "GABC");
  const e = decode({ ...base, topics: ["executed", 1n, "GOP"], value: { amount: 487458000n, profit: 141926246n, keeper: 1n } })!;
  assert.equal(e.kind, "Liquidation"); assert.match(e.detail, /Line #1/);
  const l = decode({ ...base, topics: ["loss_realized"], value: { amount: 10n, junior_hit: 10n, senior_hit: 0n } })!;
  assert.equal(l.kind, "Loss");
});

test("unknown events degrade gracefully", () => {
  assert.equal(decode({ ...base, topics: ["mystery"], value: null })!.kind, "mystery");
  assert.equal(decode({ ...base, topics: [null], value: null }), null);
});
