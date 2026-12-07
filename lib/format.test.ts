import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAmount, fmtAmount, fmtBps, fmtPct, shortAddr, fmtDuration, sharePrice, contractErrorCode } from "./format.ts";

test("parseAmount", () => {
  assert.equal(parseAmount("1"), 10_000_000n);
  assert.equal(parseAmount("1.5"), 15_000_000n);
  assert.equal(parseAmount("0.0000001"), 1n);
  assert.equal(parseAmount("1,000.25"), 10_002_500_000n);
  assert.equal(parseAmount(".5"), 5_000_000n);
  assert.equal(parseAmount("0.00000001"), null, "more than 7 decimals");
  assert.equal(parseAmount("-1"), null);
  assert.equal(parseAmount("1e5"), null);
  assert.equal(parseAmount(""), null);
  assert.equal(parseAmount("."), null);
  assert.equal(parseAmount("abc"), null);
  assert.equal(parseAmount("170141183460469231731687303715884105727"), 1701411834604692317316873037158841057270000000n, "no precision loss for huge input");
});

test("fmtAmount truncates, never rounds up", () => {
  assert.equal(fmtAmount(19_999_999n, 2), "1.99");
  assert.equal(fmtAmount(12_345_678_900_000n, 0), "1,234,567");
  assert.equal(fmtAmount(-15_000_000n, 1), "-1.5");
  assert.equal(fmtAmount(null), "—");
  assert.equal(fmtAmount("10000000", 2), "1.00");
});

test("round trip parse/format at 7dp", () => {
  for (const s of ["0.0000001", "123.4567891", "1000000.1234567"]) assert.equal(fmtAmount(parseAmount(s)!, 7).replace(/,/g, ""), s);
});

test("bps, pct, duration, addresses", () => {
  assert.equal(fmtBps(2000), "20%");
  assert.equal(fmtBps(1234, 2), "12.34%");
  assert.equal(fmtPct(1n, 4n), "25.0%");
  assert.equal(fmtPct(1n, 0n), "—");
  assert.equal(shortAddr("GABCDEFGHIJKLMNOP"), "GABC…MNOP");
  assert.equal(fmtDuration(3600), "1h");
  assert.equal(fmtDuration(90061), "1d 1h");
  assert.equal(fmtDuration(0), "0s");
});

test("sharePrice", () => {
  assert.equal(sharePrice(0n, 0n), 10_000_000n);
  assert.equal(sharePrice(200n, 100n), 20_000_000n);
});

test("contractErrorCode", () => {
  assert.equal(contractErrorCode("HostError: Error(Contract, #19) @CABC"), 19);
  assert.equal(contractErrorCode("random"), null);
});
