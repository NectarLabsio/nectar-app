import { NET } from "@/lib/networks";
import { getSnapshot, tvl, coverageBps, instantLiquidity, lineLive } from "@/lib/state";
import { fmtAmount, fmtBps, sharePrice, fmtCompact } from "@/lib/format";
import { Card, Stat, Badge, PageHead, ChainError, Meter } from "@/components/ui";

export const revalidate = 30;

export default async function Home() {
  const s = await getSnapshot(NET);
  const cov = coverageBps(s);
  const breaker = s.collateral.some((c) => c.paused);
  const stale = s.collateral.some((c) => !c.paused && !c.price);
  const live = s.lines.filter((l) => lineLive(l));
  const pending = s.timelock?.queued.length ?? 0;
  // The mainnet beta has no supply adapter (ADR 0006): idle USDC stays in the pool and there is no base yield.
  const hasAdapter = s.adapter.address !== null;
  const vaults = [
    { kind: "senior", name: "Senior", t: s.senior, cap: s.config?.senior_cap ?? 0n, blurb: hasAdapter
      ? "Protected tranche. Earns base yield from the Blend supply adapter plus a share of premiums and liquidation profit. Paid after Junior absorbs losses."
      : "Protected tranche. Earns a share of premiums and liquidation profit; idle USDC stays in the pool during the beta. Paid after Junior absorbs losses." },
    { kind: "junior", name: "Junior", t: s.junior, cap: s.config?.junior_cap ?? 0n, blurb: `First-loss tranche. Earns ${s.config?.junior_weight ?? 3}× weight on premiums and liquidation profit in exchange for absorbing losses first.` },
  ] as const;
  return (
    <div className="stack-lg">
      <PageHead
        eyebrow="Nectar vaults"
        title="Committed liquidity for Stellar lending"
        lede="Deposit USDC into a tranche. The pool commits liquidation capacity to Blend markets; bonded operators settle each liquidation atomically, and profit flows back to depositors in the same transaction."
        right={
          <div className="row">
            <Badge kind={s.paused ? "warn" : "good"}>{s.paused ? "Deposits paused" : "Deposits open"}</Badge>
            <a href="/risk"><Badge kind={breaker ? "danger" : stale ? "warn" : "good"}>{breaker ? "Breaker tripped" : stale ? "Oracle price stale" : "Oracle breaker armed"}</Badge></a>
            <a href="/governance"><Badge kind={pending ? "info" : undefined}>{pending} pending governance</Badge></a>
          </div>
        }
      />
      {!s.ok ? <ChainError error={s.error} /> : null}
      <div className="stats">
        <Stat big k="Total deposits" v={fmtAmount(tvl(s), 0)} unit="USDC" />
        <Stat big k="Instantly withdrawable" v={fmtAmount(instantLiquidity(s), 0)} unit="USDC" s="Pool cash, excluding fees and prepaid premiums" />
        <Stat big k="Committed to lines" v={fmtAmount(s.committedTotal, 0)} unit="USDC" s={`${live.length} live line${live.length === 1 ? "" : "s"}`} />
        <Stat big k="Junior coverage" v={cov === null ? "—" : fmtBps(cov, 1)} s={`Minimum ${fmtBps(s.config?.min_coverage_bps ?? 0)}`} />
      </div>
      <div className="grid g2">
        {vaults.map((v) => (
          <a key={v.kind} href={`/vault/${v.kind}`} className="card vault-card">
            <div className="between">
              <div className="row">
                <span className={`tag ${v.kind}`}>{v.name[0]}</span>
                <div className="stack-sm">
                  <h2>{v.name}</h2>
                  <span className="xs dim">USDC · {v.kind === "senior" ? "protected" : "first loss"}</span>
                </div>
              </div>
              <span className="btn sm">Open vault →</span>
            </div>
            <p className="small dim">{v.blurb}</p>
            <dl className="kv">
              <dt>Deposits</dt><dd>{fmtAmount(v.t.assets, 0)} USDC</dd>
              <dt>Share price</dt><dd>{fmtAmount(sharePrice(v.t.assets, v.t.shares), 6)}</dd>
              <dt>Return since launch</dt><dd className="pos">+{fmtBps(Number(((sharePrice(v.t.assets, v.t.shares) - 10_000_000n) * 10_000n) / 10_000_000n), 2)}</dd>
              <dt>Cap</dt><dd>{fmtCompact(v.cap)} USDC</dd>
            </dl>
            <Meter value={v.t.assets} max={v.cap} label={`${v.name} utilisation of cap`} />
          </a>
        ))}
      </div>
      <div className="grid g3">
        <Card title="How profit is made" sub="Three income sources, never blended">
          <ul className="small dim" style={{ paddingLeft: 18, margin: 0, lineHeight: 1.7 }}>
            {hasAdapter
              ? <li><b>Base yield</b>: idle USDC supplied to Blend through the adapter (buffer kept at {fmtBps(s.config?.adapter_buffer_bps ?? 0)} of deposits).</li>
              : <li><b>Base yield</b>: off during the beta. No supply adapter is set, so idle USDC stays in the pool; enabling Blend supply takes a 7-day Timelock proposal after the audit.</li>}
            <li><b>Premiums</b>: markets prepay for committed liquidation capacity.</li>
            <li><b>Liquidation profit</b>: the discount captured when a Blend auction is filled.</li>
          </ul>
        </Card>
        <Card title="Realized so far">
          <dl className="kv">
            <dt>Liquidation profit</dt><dd>{fmtAmount(s.lines.reduce((a, l) => a + l.total_profit, 0n))} USDC</dd>
            <dt>Executions</dt><dd>{s.lines.reduce((a, l) => a + l.executions, 0n).toString()}</dd>
            <dt>Protocol fees accrued</dt><dd>{fmtAmount(s.feesAccrued)} USDC</dd>
            <dt>Supplied to Blend</dt><dd>{hasAdapter ? `${fmtAmount(s.adapter.principal, 0)} USDC` : "None (off during the beta)"}</dd>
          </dl>
        </Card>
        <Card title="Safety rails">
          <ul className="small dim" style={{ paddingLeft: 18, margin: 0, lineHeight: 1.7 }}>
            <li>Atomic settlement: capital never leaves the pool across transactions.</li>
            <li>Oracle circuit breaker at {fmtBps(s.collateral[0]?.maxDeviationBps ?? 500)} deviation.</li>
            <li>{NET.freezeTag === "audit-freeze-v2" ? "48h timelock on every admin change; 7 days for upgrades." : "48h timelock on admin changes; 7 days for upgrades and anything that can move or freeze funds."}</li>
            <li>Guardian can pause deposits, never withdrawals.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
