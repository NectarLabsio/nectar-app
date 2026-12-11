import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { NET } from "@/lib/networks";
import { getSnapshot, tvl, bufferRequired, instantLiquidity, lineLive, coverageBps, juniorRatioBps } from "@/lib/state";
import { fmtAmount, fmtBps, sharePrice, fmtDuration, fmtPct } from "@/lib/format";
import { Card, Stat, Badge, PageHead, ChainError, Meter, Addr } from "@/components/ui";
import { VaultPanel } from "@/components/VaultPanel";
import { Activity } from "@/components/Activity";

export const revalidate = 30;
export function generateStaticParams() {
  return [{ kind: "senior" }, { kind: "junior" }];
}
export async function generateMetadata({ params }: { params: Promise<{ kind: string }> }): Promise<Metadata> {
  const { kind } = await params;
  return { title: kind === "junior" ? "Junior vault" : "Senior vault" };
}

export default async function Vault({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if (kind !== "senior" && kind !== "junior") notFound();
  const s = await getSnapshot(NET);
  const t = kind === "senior" ? s.senior : s.junior;
  const cap = (kind === "senior" ? s.config?.senior_cap : s.config?.junior_cap) ?? 0n;
  const price = sharePrice(t.assets, t.shares);
  const total = tvl(s);
  const cash = s.poolCash - s.feesAccrued - s.prepaidTotal;
  const c = s.config;
  const hasAdapter = s.adapter.address !== null;
  const name = kind === "senior" ? "Senior" : "Junior";
  return (
    <div className="stack-lg">
      <PageHead
        crumbs={[{ href: "/", label: "Vaults" }, { href: `/vault/${kind}`, label: name }]}
        eyebrow={kind === "senior" ? "Protected tranche" : "First-loss tranche"}
        title={`${name} vault`}
        right={<div className="row"><Badge kind={s.paused ? "warn" : "good"}>{s.paused ? "Deposits paused" : "Deposits open"}</Badge><Badge plain>USDC</Badge></div>}
      />
      {!s.ok ? <ChainError error={s.error} /> : null}
      <div className="split">
        <div className="stack-lg">
          <div className="stats">
            <Stat k="Deposits" v={fmtAmount(t.assets, 0)} unit="USDC" s={`${fmtPct(t.assets, cap)} of ${fmtAmount(cap, 0)} cap`} />
            <Stat k="Share price" v={fmtAmount(price, 6)} s="USDC per share" />
            <Stat k="Instantly withdrawable" v={fmtAmount(cash > 0n ? cash : 0n, 0)} unit="USDC" s="Shared by both tranches" />
            <Stat k="Exposure" v={s.lines.filter((l) => lineLive(l)).length} s="Live commitment lines" />
          </div>

          <Card title="Allocation" sub="Where the pool's USDC sits right now (both tranches share one book).">
            <div className="stack">
              <div className="stackbar" aria-hidden="true">
                <span className="c-cash" style={{ width: `${total > 0n ? (Number(cash) / Number(total)) * 100 : 0}%` }} />
                <span className="c-adapter" style={{ width: `${total > 0n ? (Number(s.adapter.principal) / Number(total)) * 100 : 0}%` }} />
              </div>
              <div className="legend"><span><i className="c-cash" />Cash in pool</span>{hasAdapter ? <span><i className="c-adapter" />Blend supply adapter</span> : null}</div>
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead><tr><th>Allocation</th><th className="r">Amount</th><th className="r">Share</th><th>Limit</th></tr></thead>
                  <tbody>
                    <tr><td>Cash (buffer + free)</td><td className="r num">{fmtAmount(cash > 0n ? cash : 0n, 0)}</td><td className="r num">{fmtPct(cash > 0n ? cash : 0n, total)}</td><td className="small dim">Buffer ≥ {fmtAmount(bufferRequired(s), 0)} ({fmtBps(c?.adapter_buffer_bps ?? 0)})</td></tr>
                    {hasAdapter ? <tr><td>Blend supply adapter <Addr a={s.adapter.address} /></td><td className="r num">{fmtAmount(s.adapter.principal, 0)}</td><td className="r num">{fmtPct(s.adapter.principal, total)}</td><td className="small dim">Recalled on demand for withdrawals</td></tr>
                      : <tr><td>Blend supply</td><td className="r num">—</td><td className="r num">—</td><td className="small dim">Off during the beta: no adapter is set, all USDC stays in the pool</td></tr>}
                    {s.lines.map((l) => (
                      <tr key={l.id.toString()}>
                        <td><a className="link" href={`/lines/${l.id}`}>Line #{l.id.toString()}</a> <span className="xs dim">committed</span></td>
                        <td className="r num">{fmtAmount(l.params.notional_cap, 0)}</td>
                        <td className="r num">{fmtPct(l.params.notional_cap, total)}</td>
                        <td>{lineLive(l) ? <Badge kind="good">live</Badge> : <Badge kind="warn">inactive</Badge>} <span className="xs dim">drawn only inside one transaction</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="xs faint">Commitment lines are capacity, not loans: USDC leaves the pool only inside an atomic execute and returns with profit in the same transaction, or the transaction reverts.</p>
            </div>
          </Card>

          <Card title="Performance" sub="Income sources are shown separately, never blended into one APY.">
            <dl className="kv">
              <dt>Return since launch (share price)</dt><dd className="pos">+{fmtBps(Number(((price - 10_000_000n) * 10_000n) / 10_000_000n), 3)}</dd>
              <dt>Liquidation profit realized (pool)</dt><dd>{fmtAmount(s.lines.reduce((a, l) => a + l.total_profit, 0n))} USDC</dd>
              <dt>Base yield: Blend supply</dt><dd>{hasAdapter ? `${fmtAmount(s.adapter.principal, 0)} USDC supplied` : "Off during the beta"}</dd>
              <dt>Premiums prepaid</dt><dd>{fmtAmount(s.prepaidTotal)} USDC</dd>
              <dt>{kind === "junior" ? "Junior weight on premiums and discounts" : "Junior weight (others' share)"}</dt><dd>{c?.junior_weight ?? "—"}×</dd>
            </dl>
            <p className="xs faint" style={{ marginTop: 10 }}>7, 30 and 90-day APY appear once the indexer has that much history.</p>
          </Card>

          <Card title="Risk" sub="Who can change what, and the guards in force.">
            <dl className="kv">
              <dt>Admin</dt><dd>Timelock <Addr a={c?.admin} /> (48h / 7d upgrades)</dd>
              <dt>Timelock admin</dt><dd>{NET.roles.adminThreshold} multisig <Addr a={NET.roles.adminMultisig} /></dd>
              <dt>Guardian</dt><dd>{NET.roles.guardianThreshold} multisig <Addr a={c?.guardian} /></dd>
              <dt>Junior coverage / minimum</dt><dd>{coverageBps(s) === null ? "—" : fmtBps(coverageBps(s)!, 1)} / {fmtBps(c?.min_coverage_bps ?? 0)}</dd>
              <dt>Junior ratio / minimum</dt><dd>{juniorRatioBps(s) === null ? "—" : fmtBps(juniorRatioBps(s)!, 1)} / {fmtBps(c?.min_junior_ratio_bps ?? 0)}</dd>
              {kind === "senior" ? (<><dt>Per-address 24h deposit limit</dt><dd>{fmtAmount(c?.senior_daily_limit ?? 0n, 0)} USDC</dd></>) : null}
              <dt>Withdrawal cooldown after deposit</dt><dd>{fmtDuration(Number(c?.cooldown_secs ?? 0n))}</dd>
              <dt>Oracle</dt><dd>{s.collateral.map((x) => <span key={x.asset}>{x.symbol}: {x.price ? <Badge kind="good">fresh</Badge> : <Badge kind="warn">stale</Badge>} </span>)} <a className="link" href="/risk">details</a></dd>
            </dl>
            <p className="small dim" style={{ marginTop: 12 }}>
              {kind === "senior"
                ? `Subordination: any loss from a liquidation${hasAdapter ? " or the adapter" : ""} is written off against Junior first. Senior is only touched once Junior is exhausted.`
                : "Subordination: Junior absorbs losses first. If a loss exceeds Junior's assets the tranche is wiped and a new epoch starts, so new depositors are not diluted."}{" "}
              <a className="link" href="/legal/risk">Read the risk disclosures</a>.
            </p>
          </Card>

          <Activity filter={kind} />
        </div>
        <VaultPanel kind={kind} paused={s.paused} cooldownSecs={Number(c?.cooldown_secs ?? 3600n)} dailyLimit={kind === "senior" && c ? c.senior_daily_limit.toString() : null} />
      </div>
    </div>
  );
}
