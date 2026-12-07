import { test } from "node:test";
import assert from "node:assert/strict";
import { explainError, POOL_ERRORS } from "./errors.ts";

const POOL = "CDWWZE7LC77RFBTRAU3DIIAHTOHTC7R47LEGEVO4KMPSXEFBSRUT6XKK";
const USDC = "CDRSS7TQMBDAQR7COY73LAIQCGZWGCGBHZV5ASVNV7G32PRCDDTYEHKU";
const OTHER = "CB6U4TRNAMODI5NUP2ZMQNIMCA24VC2YT3ROI4ADYERI4QGWIC24U25L";
const ids = { pool: POOL, usdc: USDC };

test("every pool code 1..31 has an explanation", () => {
  for (let i = 1; i <= 31; i++) assert.ok(POOL_ERRORS[i], `missing #${i}`);
});

test("token codes are not read as pool codes", () => {
  assert.match(explainError(`HostError: Error(Contract, #13) @${USDC}`, ids), /trustline/);
  assert.match(explainError(`HostError: Error(Contract, #10) @${USDC}`, ids), /Insufficient USDC/);
});

test("pool codes from the pool", () => {
  assert.match(explainError(`HostError: Error(Contract, #9) @${POOL}`, ids), /CooldownActive/);
  assert.match(explainError(`HostError: Error(Contract, #10) @${POOL}`, ids), /InsufficientShares/);
  assert.match(explainError(`Error(Contract, #5)`, ids), /Paused/);
});

test("other contracts are named, not mislabelled", () => {
  assert.match(explainError(`HostError: Error(Contract, #3) @${OTHER}`, ids), /refused the call \(#3\)/);
});

test("wallet rejection", () => {
  assert.match(explainError(new Error("User declined access")), /declined/);
});
