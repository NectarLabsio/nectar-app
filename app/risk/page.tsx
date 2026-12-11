import type { Metadata } from "next";
import { NET } from "@/lib/networks";
import { getSnapshot, tvl, coverageBps, juniorRatioBps, bufferRequired, instantLiquidity } from "@/lib/state";
import { fmtAmount, fmtBps, fmtAgo, fmtDuration } from "@/lib/format";
import { Card, Stat, Badge, PageHead, ChainError, Addr, Meter } from "@/components/ui";
import { Activity } from "@/components/Activity";

export const revalidate = 30;
export const metadata: Metadata = { title: "Risk" };

export default async function Risk() {
  const s = await getSnapshot(NET);
  const cov = coverageBps(s);
  const jr = juniorRatioBps(s);
  const buf = bufferRequired(s);
  const liq = instantLiquidity(s);
  const c = s.config;
  return (
    <div className="stack-lg">
      <PageHead eyebrow="Risk dashboard" title="Risk" lede="Live figures read straight from the contracts. Every limit here is enforced on-chain; this page only displays them." />
      {!s.ok ? <ChainError error={s.error} /> : null}
      <div className="stats">
        <Stat k="Junior coverage of commitments" v={cov === null ? "—" : fmtBps(cov, 1)} s={`Minimum ${fmtBps(c?.min_coverage_bps ?? 0)}`} />
        <Stat k="Junior share of deposits" v={jr === null ? "—" : fmtBps(jr, 1)} s={`Minimum ${fmtBps(c?.min_junior_ratio_bps ?? 0)}`} />
        <Stat k="Cash buffer" v={fmtAmount(liq, 0)} unit="USDC" s={`Required ≥ ${fmtAmount(buf, 0)}`} />
        <Stat k="Guardian pause" v={s.paused ? "Paused" : "Not paused"} s="Pauses deposits and executions only" />
      </div>
      <div className="grid g2">
        <Card title="Coverage and buffer">
          <div className="stack">
            <div className="stack-sm"><div className="between small"><span>Junior coverage</span><span className="num">{cov === null ? "—" : fmtBps(cov, 1)}</span></div>
              <Meter value={cov ?? 0} max={10_000} tick={(c?.min_coverage_bps ?? 0) / 100} tone={cov !== null && c && cov < c.min_coverage_bps ? "danger" : undefined} label="Junior coverage" /></div>
            <div className="stack-sm"><div className="between small"><span>Junior ratio</span><span className="num">{jr === null ? "—" : fmtBps(jr, 1)}</span></div>
              <Meter value={jr ?? 0} max={10_000} tick={(c?.min_junior_ratio_bps ?? 0) / 100} label="Junior ratio" /></div>
            <div className="stack-sm"><div className="between small"><span>Cash vs required buffer</span><span className="num">{fmtAmount(liq, 0)} / {fmtAmount(buf, 0)}</span></div>
              <Meter value={liq} max={tvl(s)} tick={c ? c.adapter_buffer_bps / 100 : 0} tone={liq < buf ? "warn" : undefined} label="Cash buffer" /></div>
            <p className="xs faint">Ticks mark the on-chain minimums. {s.adapter.address !== null ? "The adapter can only be supplied while the buffer holds; withdrawals recall from the adapter automatically." : "No supply adapter is set during the beta, so all USDC stays in the pool."}</p>
          </div>
        </Card>
        <Card title="Oracle circuit breaker" sub="Reflector external feed vs Stellar DEX feed. Anyone can trip it; only the guardian or admin can clear it once prices are fresh.">
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Collateral</th><th className="r">Price</th><th>Updated</th><th className="r">Max deviation</th><th className="r">Max staleness</th><th>State</th></tr></thead>
              <tbody>
                {s.collateral.map((x) => (
                  <tr key={x.asset}>
                    <td>{x.symbol} <Addr a={x.asset} /></td>
                    <td className="r num">{x.price ? `$${(Number(x.price.price) / 10 ** x.price.decimals).toFixed(5)}` : "—"}</td>
                    <td className="small dim">{x.price ? fmtAgo(x.price.timestamp) : "stale or unavailable"}</td>
                    <td className="r num">{fmtBps(x.maxDeviationBps ?? 0)}</td>
                    <td className="r num">{fmtDuration(Number(x.maxStalenessSecs ?? 0n))}</td>
                    <td>{x.paused ? <Badge kind="danger">tripped</Badge> : x.price ? <Badge kind="good">armed</Badge> : <Badge kind="warn">stale</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="kv" style={{ marginTop: 12 }}>
            <dt>External feed</dt><dd><Addr a={NET.oracles.external} /></dd>
            <dt>DEX feed</dt><dd><Addr a={NET.oracles.dex} /></dd>
            <dt>Health endpoint</dt><dd><a className="link" href="/api/oracle/health">/api/oracle/health</a></dd>
          </dl>
          {NET.oracles.mock ? <p className="xs faint" style={{ marginTop: 8 }}>Testnet uses settable mock feeds so prices can be moved for tests; they are refreshed on demand and often show as stale.</p> : null}
        </Card>
      </div>
      <Card title="Limits in force">
        <div className="grid g3">
          <dl className="kv">
            <dt>Senior cap</dt><dd>{fmtAmount(c?.senior_cap ?? 0n, 0)}</dd>
            <dt>Junior cap</dt><dd>{fmtAmount(c?.junior_cap ?? 0n, 0)}</dd>
            <dt>Senior 24h limit / address</dt><dd>{fmtAmount(c?.senior_daily_limit ?? 0n, 0)}</dd>
            <dt>Cooldown after deposit</dt><dd>{fmtDuration(Number(c?.cooldown_secs ?? 0n))}</dd>
          </dl>
          <dl className="kv">
            <dt>Capacity</dt><dd>{fmtBps(c?.capacity_bps ?? 0)} of deposits</dd>
            <dt>Adapter buffer</dt><dd>{fmtBps(c?.adapter_buffer_bps ?? 0)}</dd>
            <dt>Premium grace</dt><dd>{fmtDuration(Number(c?.premium_grace_secs ?? 0n))}</dd>
            <dt>Junior weight</dt><dd>{c?.junior_weight ?? "—"}×</dd>
          </dl>
          <dl className="kv">
            <dt>Fee on base yield</dt><dd>{fmtBps(c?.fee_base_bps ?? 0)}</dd>
            <dt>Fee on premiums</dt><dd>{fmtBps(c?.fee_premium_bps ?? 0)}</dd>
            <dt>Fee on liquidation discount</dt><dd>{fmtBps(c?.fee_discount_bps ?? 0)}</dd>
            <dt>Operator share of discount</dt><dd>{fmtBps(c?.keeper_bps ?? 0)}</dd>
          </dl>
        </div>
      </Card>
      <Card title="Losses">
        <p className="small dim">Losses are written off against Junior first, then Senior. Every loss emits a <code>loss_realized</code> event with the split; it appears in the activity feed below.</p>
      </Card>
      <Activity title="Recent pool events" />
    </div>
  );
}
