import type { Metadata } from "next";
import { NET } from "@/lib/networks";
import { getSnapshot, lineHeadroom, lineLive, capacity } from "@/lib/state";
import { fmtAmount, fmtBps, fmtPct } from "@/lib/format";
import { Card, Stat, Badge, PageHead, ChainError, Addr, Meter } from "@/components/ui";

export const revalidate = 30;
export const metadata: Metadata = { title: "Commitment lines" };

export default async function Lines() {
  const s = await getSnapshot(NET);
  const cap = capacity(s);
  return (
    <div className="stack-lg">
      <PageHead eyebrow="Commitment book" title="Commitment lines" lede="Each line commits pool capacity to one lending market and collateral. Operators can draw against a line only inside a single atomic execute that must return principal plus profit. The house line charges no premium; paid lines prepay a yearly premium." />
      {!s.ok ? <ChainError error={s.error} /> : null}
      <div className="stats">
        <Stat k="Committed notional" v={fmtAmount(s.committedTotal, 0)} unit="USDC" />
        <Stat k="Capacity" v={fmtAmount(cap, 0)} unit="USDC" s={`${fmtBps(s.config?.capacity_bps ?? 0)} of deposits`} />
        <Stat k="Utilisation of capacity" v={fmtPct(s.committedTotal, cap)} />
        <Stat k="Prepaid premiums held" v={fmtAmount(s.prepaidTotal)} unit="USDC" />
      </div>
      <Card title="Lines">
        {s.lines.length === 0 ? <p className="empty">No lines yet.</p> : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Line</th><th>Market</th><th>Collateral</th><th className="r">Notional cap</th><th className="r">Per execution</th><th className="r">Headroom</th><th className="r">Premium</th><th className="r">Executions</th><th className="r">Profit</th><th>Status</th></tr></thead>
              <tbody>
                {s.lines.map((l) => (
                  <tr key={l.id.toString()}>
                    <td><a className="link" href={`/lines/${l.id}`}>#{l.id.toString()}</a> {l.params.premium_bps_per_year === 0 ? <span className="xs dim">house</span> : null}</td>
                    <td><Addr a={l.params.market} /> <span className="xs dim">Blend</span></td>
                    <td>{l.params.collateral === NET.assets.xlm ? "XLM" : <Addr a={l.params.collateral} />}</td>
                    <td className="r num">{fmtAmount(l.params.notional_cap, 0)}</td>
                    <td className="r num">{fmtAmount(l.params.per_exec_cap, 0)}</td>
                    <td className="r num">{fmtAmount(lineHeadroom(l), 0)}</td>
                    <td className="r num">{fmtBps(l.params.premium_bps_per_year)}/yr</td>
                    <td className="r num">{l.executions.toString()}</td>
                    <td className="r num pos">{fmtAmount(l.total_profit)}</td>
                    <td>{lineLive(l) ? <Badge kind="good">live</Badge> : <Badge kind="warn">inactive</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Card title="Collateral exposure" sub="Per-collateral caps bound how much committed notional any one asset can carry.">
        <div className="stack">
          {s.collateral.map((c) => (
            <div key={c.asset} className="stack-sm">
              <div className="between small"><span>{c.symbol} <Addr a={c.asset} /></span><span className="num">{fmtAmount(c.committed, 0)} / {fmtAmount(c.cap, 0)} USDC</span></div>
              <Meter value={c.committed} max={c.cap} label={`${c.symbol} committed vs cap`} />
            </div>
          ))}
        </div>
      </Card>
      <Card title="Want a line for your market?" tone="tint">
        <p className="small">Lending markets and issuers can buy committed liquidation capacity for their collateral. Lines are created through the Timelock with a prefunded premium. Read <a className="link" href="/docs/lines">how lines work</a> or reach out on <a className="link" href="https://github.com/NectarLabsio" target="_blank" rel="noreferrer noopener">GitHub</a>.</p>
      </Card>
    </div>
  );
}
