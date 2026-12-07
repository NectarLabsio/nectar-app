// End-to-end check of the app's own write path (lib/tx.ts + lib/chain.ts) on testnet, with a throwaway account
// standing in for the browser wallet. Exercises: trustline, faucet API, preflight refusals, deposit, withdraw,
// junior deposit, and the error explanations shown to users.
//   APP=http://localhost:3200 node --experimental-strip-types scripts/e2e-write.ts
import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import { TESTNET as NET } from "../lib/networks.ts";
import { invoke, preflight, accountInfo, addTrustline } from "../lib/tx.ts";
import { tryRead } from "../lib/chain.ts";
import { explainError } from "../lib/errors.ts";

const APP = process.env.APP ?? "http://localhost:3200";
const kp = Keypair.random();
const me = kp.publicKey();
const sign = async (xdr: string) => {
  const tx = TransactionBuilder.fromXDR(xdr, NET.passphrase);
  tx.sign(kp);
  return tx.toXDR();
};
const results: Array<{ name: string; ok: boolean; detail: string }> = [];
const check = (name: string, ok: boolean, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`); };
const U = 10_000_000n;
const IDS = { pool: NET.contracts.pool, usdc: NET.assets.usdc };

await fetch(`https://friendbot.stellar.org/?addr=${me}`);
check("account funded", (await accountInfo(NET, me)).exists);

// Deposit before trustline must be refused with a clear reason.
const pre0 = await preflight(NET, NET.contracts.pool, "deposit", { from: me, assets: 10n * U }, me);
check("deposit without trustline refused, explained as token error", pre0 !== null && /trustline/.test(explainError(pre0, IDS)), explainError(pre0 ?? "", IDS));

const tl = await addTrustline(NET, me, sign);
check("trustline added", (await accountInfo(NET, me)).trustline, tl.slice(0, 8));

const f = await fetch(`${APP}/api/faucet`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address: me }) });
const fj = await f.json();
check("faucet sends 1,000 test USDC", f.ok, JSON.stringify(fj));
const f2 = await fetch(`${APP}/api/faucet`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address: me }) });
check("faucet rate-limits a second request", f2.status === 429, String(f2.status));
const fbad = await fetch(`${APP}/api/faucet`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address: "not-an-address" }) });
check("faucet rejects invalid address", fbad.status === 400);

const pre1 = await preflight(NET, NET.contracts.pool, "deposit", { from: me, assets: 5_000n * U }, me);
check("over-balance deposit refused, explained as balance error", pre1 !== null && /Insufficient USDC/.test(explainError(pre1, IDS)), explainError(pre1 ?? "", IDS));

const d = await invoke(NET, NET.contracts.pool, "deposit", { from: me, assets: 100n * U }, me, sign);
check("senior deposit 100", typeof d.value === "bigint" && (d.value as bigint) > 0n, `shares=${String(d.value)} tx=${d.hash.slice(0, 8)}`);
const bal = (await tryRead<bigint>(NET, NET.contracts.pool, "balance", { owner: me })) ?? 0n;
check("share balance matches minted", bal === d.value, `${bal}`);

const pre2 = await preflight(NET, NET.contracts.pool, "withdraw", { owner: me, assets: 10n * U }, me);
check("withdraw during cooldown refused (#9)", pre2 !== null && /#9\b/.test(pre2), explainError(pre2 ?? "", IDS));

const j = await invoke(NET, NET.contracts.pool, "junior_deposit", { from: me, assets: 50n * U }, me, sign);
check("junior deposit 50", typeof j.value === "bigint" && (j.value as bigint) > 0n, `tx=${j.hash.slice(0, 8)}`);

try {
  await invoke(NET, NET.contracts.pool, "withdraw", { owner: me, assets: 10n * U }, me, sign);
  check("invoke surfaces contract refusal", false, "withdraw unexpectedly succeeded");
} catch (e) {
  check("invoke surfaces contract refusal", /Cooldown|#9/.test(explainError(e, IDS)), explainError(e, IDS));
}

const maxW = await tryRead<bigint>(NET, NET.contracts.pool, "max_withdraw", { owner: me });
check("max_withdraw readable", maxW !== null, `${maxW}`);

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed · account ${me}`);
process.exit(failed.length ? 1 : 0);
