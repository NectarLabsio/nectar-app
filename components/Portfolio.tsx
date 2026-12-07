"use client";
import { useEffect, useState } from "react";
import { useWallet } from "./wallet";
import { NET } from "@/lib/networks";
import { tryRead } from "@/lib/chain";
import { accountInfo } from "@/lib/tx";
import { fmtAmount, fmtDuration } from "@/lib/format";

interface Pos { shares: bigint; value: bigint; max: bigint; last: bigint }

export function Portfolio() {
  const { address, connect } = useWallet();
  const [data, setData] = useState<{ senior: Pos; junior: Pos; usdc: string; xlm: string } | null>(null);
  const [cooldown, setCooldown] = useState(3600);

  useEffect(() => {
    if (!address) return setData(null);
    (async () => {
      const get = async (bal: string, conv: string, max: string, tranche: number): Promise<Pos> => {
        const [sh, mx, pos] = await Promise.all([
          tryRead<bigint>(NET, NET.contracts.pool, bal, { owner: address }),
          tryRead<bigint>(NET, NET.contracts.pool, max, { owner: address }),
          tryRead<{ last_deposit: bigint }>(NET, NET.contracts.pool, "position", { tranche, owner: address }),
        ]);
        const shares = sh ?? 0n;
        const value = shares > 0n ? ((await tryRead<bigint>(NET, NET.contracts.pool, conv, { shares })) ?? 0n) : 0n;
        return { shares, value, max: mx ?? 0n, last: pos?.last_deposit ?? 0n };
      };
      const [senior, junior, acct, cfg] = await Promise.all([
        get("balance", "convert_to_assets", "max_withdraw", 0),
        get("junior_balance", "junior_convert_to_assets", "junior_max_withdraw", 1),
        accountInfo(NET, address),
        tryRead<{ cooldown_secs: bigint }>(NET, NET.contracts.pool, "config"),
      ]);
      if (cfg) setCooldown(Number(cfg.cooldown_secs));
      setData({ senior, junior, usdc: acct.usdc, xlm: acct.xlm });
    })();
  }, [address]);

  if (!address)
    return (
      <div className="card stack" style={{ alignItems: "flex-start" }}>
        <p className="dim">Connect a wallet to see your positions.</p>
        <button className="btn primary" onClick={() => connect().catch(() => {})}>Connect wallet</button>
      </div>
    );
  if (!data) return <div className="card"><p className="skeleton">Loading positions…</p></div>;
  const now = Math.floor(Date.now() / 1000);
  const rows = [
    { name: "Senior", href: "/vault/senior", p: data.senior },
    { name: "Junior", href: "/vault/junior", p: data.junior },
  ];
  return (
    <div className="stack-lg">
      <div className="stats">
        <div className="stat"><span className="k">Total in Nectar</span><span className="v">{fmtAmount(data.senior.value + data.junior.value)}<small>USDC</small></span></div>
        <div className="stat"><span className="k">Wallet USDC</span><span className="v">{Number(data.usdc).toLocaleString("en-US", { maximumFractionDigits: 2 })}</span></div>
        <div className="stat"><span className="k">Wallet XLM</span><span className="v">{Number(data.xlm).toLocaleString("en-US", { maximumFractionDigits: 2 })}</span></div>
      </div>
      <section className="card">
        <div className="card-head"><h2>Positions</h2></div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Vault</th><th className="r">Value (USDC)</th><th className="r">Shares</th><th className="r">Withdrawable now</th><th>Cooldown</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => {
                const left = r.p.last > 0n ? Number(r.p.last) + cooldown - now : 0;
                return (
                  <tr key={r.name}>
                    <td>{r.name}</td>
                    <td className="r num">{fmtAmount(r.p.value)}</td>
                    <td className="r num">{fmtAmount(r.p.shares, 4)}</td>
                    <td className="r num">{fmtAmount(r.p.max)}</td>
                    <td className="small dim">{left > 0 ? fmtDuration(left) : "—"}</td>
                    <td className="r"><a className="btn sm" href={r.href}>Manage</a></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="xs faint" style={{ marginTop: 10 }}>Transaction history: <a className="link" href={`${NET.explorer}/account/${address}`} target="_blank" rel="noreferrer noopener">view on Stellar Expert</a>.</p>
      </section>
    </div>
  );
}
