"use client";
// Deposit / withdraw panel with a single stepped action button (connect → trustline → amount → simulate → sign → confirmed).
import { useCallback, useEffect, useState } from "react";
import { useWallet } from "./wallet";
import { NET } from "@/lib/networks";
import { tryRead } from "@/lib/chain";
import { invoke, preflight, accountInfo, addTrustline, type Step } from "@/lib/tx";
import { parseAmount, fmtAmount, fmtDuration } from "@/lib/format";
import { explainError } from "@/lib/errors";

type Kind = "senior" | "junior";
const FNS = {
  senior: { deposit: "deposit", withdraw: "withdraw", max: "max_withdraw", bal: "balance", conv: "convert_to_assets", tranche: 0 },
  junior: { deposit: "junior_deposit", withdraw: "junior_withdraw", max: "junior_max_withdraw", bal: "junior_balance", conv: "junior_convert_to_assets", tranche: 1 },
} as const;

interface Me {
  usdc: bigint;
  trustline: boolean;
  exists: boolean;
  xlm: string;
  shares: bigint;
  value: bigint;
  maxWithdraw: bigint;
  lastDeposit: bigint;
  windowStart: bigint;
  windowAmount: bigint;
}

const IDS = { pool: NET.contracts.pool, usdc: NET.assets.usdc };
const STEP_LABEL: Record<Step, string> = { simulate: "Simulating", sign: "Waiting for your signature", submit: "Submitting", confirm: "Confirming on ledger" };

export function VaultPanel({ kind, paused, cooldownSecs, dailyLimit }: { kind: Kind; paused: boolean; cooldownSecs: number; dailyLimit: string | null }) {
  const { address, connect, sign } = useWallet();
  const f = FNS[kind];
  const [mode, setMode] = useState<"deposit" | "withdraw">("deposit");
  const [amount, setAmount] = useState("");
  const [me, setMe] = useState<Me | null>(null);
  const [check, setCheck] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [step, setStep] = useState<Step | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ hash: string; text: string } | null>(null);
  const [faucetMsg, setFaucetMsg] = useState<string | null>(null);
  // Private beta: deposits through the app are invite-only (withdrawals never are).
  const [invited, setInvited] = useState<boolean | null>(NET.inviteOnly ? null : true);

  useEffect(() => {
    if (!NET.inviteOnly || !address) return;
    let live = true;
    setInvited(null);
    fetch("/api/beta/invited", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address }) })
      .then((r) => r.json())
      .then((j) => { if (live) setInvited(!!j.invited); })
      .catch(() => { if (live) setInvited(false); });
    return () => { live = false; };
  }, [address]);

  const load = useCallback(async () => {
    if (!address) return setMe(null);
    const [acct, shares, maxW, pos] = await Promise.all([
      accountInfo(NET, address),
      tryRead<bigint>(NET, NET.contracts.pool, f.bal, { owner: address }),
      tryRead<bigint>(NET, NET.contracts.pool, f.max, { owner: address }),
      tryRead<{ last_deposit: bigint; window_start: bigint; window_amount: bigint }>(NET, NET.contracts.pool, "position", { tranche: f.tranche, owner: address }),
    ]);
    const sh = shares ?? 0n;
    const value = sh > 0n ? ((await tryRead<bigint>(NET, NET.contracts.pool, f.conv, { shares: sh })) ?? 0n) : 0n;
    setMe({
      usdc: parseAmount(acct.usdc) ?? 0n, trustline: acct.trustline, exists: acct.exists, xlm: acct.xlm,
      shares: sh, value, maxWithdraw: maxW ?? 0n,
      lastDeposit: pos?.last_deposit ?? 0n, windowStart: pos?.window_start ?? 0n, windowAmount: pos?.window_amount ?? 0n,
    });
  }, [address, f]);

  useEffect(() => { load(); }, [load]);

  const amt = parseAmount(amount);
  const fn = mode === "deposit" ? f.deposit : f.withdraw;
  const args = address && amt ? (mode === "deposit" ? { from: address, assets: amt } : { owner: address, assets: amt }) : null;

  // Debounced preflight: show the contract's own refusal before the user signs.
  useEffect(() => {
    setCheck(null);
    if (!args || !address) return;
    const t = setTimeout(async () => {
      setChecking(true);
      setCheck(await preflight(NET, NET.contracts.pool, fn, args, address));
      setChecking(false);
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, amount, mode]);

  const now = BigInt(Math.floor(Date.now() / 1000));
  const cooldownLeft = me && me.lastDeposit > 0n ? Number(me.lastDeposit + BigInt(cooldownSecs) - now) : 0;

  let reason: string | null = null;
  if (!address) reason = null;
  else if (!me) reason = "Loading your account…";
  else if (!me.exists) reason = NET.id === "testnet" ? "Fund this account with testnet XLM first (Friendbot)." : "This account isn't funded yet.";
  else if (mode === "deposit" && invited === null) reason = "Checking your beta invitation…";
  else if (mode === "deposit" && !invited) reason = "Deposits are invite-only during the private beta. Withdrawals are always open.";
  else if (!me.trustline) reason = null;
  else if (!amount) reason = "Enter an amount";
  else if (amt === null || amt <= 0n) reason = "Enter a valid amount (up to 7 decimals)";
  else if (mode === "deposit" && paused) reason = "Deposits are paused by the guardian";
  else if (mode === "deposit" && amt > me.usdc) reason = "Amount exceeds your USDC balance";
  else if (mode === "withdraw" && cooldownLeft > 0) reason = `Cooldown: withdrawals open in ${fmtDuration(cooldownLeft)}`;
  else if (mode === "withdraw" && amt > me.maxWithdraw) reason = `Amount exceeds what you can withdraw now (${fmtAmount(me.maxWithdraw)} USDC)`;
  else if (checking) reason = "Checking with the contract…";
  else if (check) reason = explainError(check, IDS);

  const busy = step !== null;

  async function run() {
    setError(null); setDone(null);
    try {
      if (!address) return await connect();
      if (me && !me.trustline) {
        setStep("sign");
        const h = await addTrustline(NET, address, sign);
        setDone({ hash: h, text: "USDC trustline added." });
        await load();
        return;
      }
      if (!args) return;
      const r = await invoke(NET, NET.contracts.pool, fn, args, address, sign, setStep);
      setDone({ hash: r.hash, text: mode === "deposit" ? `Deposited ${fmtAmount(amt!)} USDC into ${kind === "senior" ? "Senior" : "Junior"}.` : `Withdrew ${fmtAmount(amt!)} USDC.` });
      setAmount("");
      await load();
    } catch (e) {
      setError(explainError(e, IDS));
    } finally {
      setStep(null);
    }
  }

  async function faucet() {
    if (!address) return;
    setFaucetMsg("Requesting test USDC…");
    try {
      const r = await fetch("/api/faucet", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address }) });
      const j = await r.json();
      setFaucetMsg(r.ok ? `Sent ${j.amount} test USDC.` : j.error ?? "Faucet unavailable.");
      if (r.ok) await load();
    } catch {
      setFaucetMsg("Faucet unavailable.");
    }
  }

  const label = !address ? "Connect wallet" : me && me.exists && !me.trustline ? "Add USDC trustline" : mode === "deposit" ? "Deposit" : "Withdraw";
  const max = me ? (mode === "deposit" ? me.usdc : me.maxWithdraw) : 0n;

  return (
    <div className="card stack sticky" aria-label={`${kind} vault actions`}>
      <div className="tabs" role="tablist">
        {(["deposit", "withdraw"] as const).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(null); setDone(null); }}>
            {m === "deposit" ? "Deposit" : "Withdraw"}
          </button>
        ))}
      </div>

      <div className="field">
        <label htmlFor={`amt-${kind}`}>
          <span>Amount</span>
          {me ? (
            <button className="btn ghost sm" style={{ height: 22, padding: "0 6px" }} onClick={() => setAmount(fmtAmount(max, 7).replace(/,/g, ""))} disabled={max <= 0n}>
              {mode === "deposit" ? "Balance" : "Available"}: {fmtAmount(max)} · Max
            </button>
          ) : null}
        </label>
        <div className="amount">
          <input id={`amt-${kind}`} inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} disabled={busy} autoComplete="off" />
          <span className="unit">USDC</span>
        </div>
      </div>

      {address && me ? (
        <dl className="kv">
          <dt>Your position</dt><dd>{fmtAmount(me.value)} USDC</dd>
          <dt>Shares</dt><dd>{fmtAmount(me.shares, 4)}</dd>
          {kind === "senior" && dailyLimit ? (<><dt>24h deposit limit</dt><dd>{fmtAmount(me.windowStart + 86400n > now ? me.windowAmount : 0n, 0)} / {fmtAmount(BigInt(dailyLimit), 0)}</dd></>) : null}
          <dt>Cooldown</dt><dd>{cooldownLeft > 0 ? fmtDuration(cooldownLeft) : `${fmtDuration(cooldownSecs)} after a deposit`}</dd>
        </dl>
      ) : null}

      {busy ? (
        <ol className="steps" aria-live="polite">
          {(["simulate", "sign", "submit", "confirm"] as Step[]).map((s, i, all) => {
            const at = all.indexOf(step!);
            return <li key={s} className={i < at ? "done" : i === at ? "active" : ""}>{STEP_LABEL[s]}</li>;
          })}
        </ol>
      ) : null}

      <button className="btn primary block" onClick={run} disabled={busy || (!!address && !!me && me.trustline && !!reason) || (!!address && !me)}>
        {busy ? <span className="spin" aria-hidden="true" /> : null}
        {label}
      </button>
      {address && reason && !busy ? <p className="small dim" role="status">{reason}</p> : null}
      {error ? <p className="note err" role="alert">{error}</p> : null}
      {done ? (
        <p className="note ok" role="status">
          {done.text} {done.hash ? <a className="link" href={`${NET.explorer}/tx/${done.hash}`} target="_blank" rel="noreferrer noopener">View transaction</a> : null}
        </p>
      ) : null}

      {NET.faucet && address && me?.trustline ? (
        <div className="note">
          Testnet: <button className="btn sm" onClick={faucet}>Get 1,000 test USDC</button>{" "}
          {faucetMsg ? <span className="small">{faucetMsg}</span> : null}
        </div>
      ) : null}
      {NET.id === "testnet" && address && me && !me.exists ? (
        <a className="btn sm" href={`https://friendbot.stellar.org/?addr=${address}`} target="_blank" rel="noreferrer noopener" onClick={() => setTimeout(load, 6000)}>Fund with Friendbot</a>
      ) : null}
      <p className="xs faint">
        {kind === "senior"
          ? "Senior is paid after Junior absorbs losses. Withdrawals are never blocked by the guardian or the circuit breaker."
          : "Junior takes first loss in exchange for a larger share of premiums and liquidation profit. Withdrawals must keep junior coverage above the minimum."}
      </p>
    </div>
  );
}
