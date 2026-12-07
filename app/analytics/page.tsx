import type { Metadata } from "next";
import { NET } from "@/lib/networks";
import { getSnapshot, tvl } from "@/lib/state";
import { recentEvents } from "@/lib/chain";
import { decode } from "@/lib/events";
import { fmtAmount, fmtPct } from "@/lib/format";
import { Card, Stat, PageHead } from "@/components/ui";
import { BarChart } from "@/components/Chart";

export const revalidate = 60;
export const metadata: Metadata = { title: "Analytics" };

export default async function Analytics() {
  const [s, ev] = await Promise.all([getSnapshot(NET), recentEvents(NET, [NET.contracts.pool])]);
  const rows = ev.map(decode).filter((r): r is NonNullable<typeof r> => r !== null);
  const byDay = new Map<string, { dep: bigint; wd: bigint; profit: bigint }>();
  for (const r of rows) {
    const d = r.at.slice(0, 10);
    const b = byDay.get(d) ?? { dep: 0n, wd: 0n, profit: 0n };
    if (r.kind === "Deposit" && r.amount) b.dep += r.amount;
    if (r.kind === "Withdraw" && r.amount) b.wd += r.amount;
    byDay.set(d, b);
  }
  const days = [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b));
  const profit = s.lines.reduce((a, l) => a + l.total_profit, 0n);
  const drawn = s.lines.reduce((a, l) => a + l.total_drawn, 0n);
  const execs = s.lines.reduce((a, l) => a + l.executions, 0n);
  return (
    <div className="stack-lg">
      <PageHead eyebrow="Protocol analytics" title="Analytics" lede="Lifetime totals read from contract state, and daily flows from the last seven days of pool events." />
      <div className="stats">
        <Stat k="Total deposits" v={fmtAmount(tvl(s), 0)} unit="USDC" />
        <Stat k="Liquidations executed" v={execs.toString()} />
        <Stat k="Capital drawn (lifetime)" v={fmtAmount(drawn, 0)} unit="USDC" />
        <Stat k="Profit / drawn" v={fmtPct(profit, drawn, 2)} s={`${fmtAmount(profit)} USDC profit`} />
      </div>
      <Card title="Daily deposits and withdrawals" sub="Last seven days (RPC event retention).">
        <BarChart
          data={days.map(([d, b]) => ({ label: d.slice(5), a: Number(b.dep) / 1e7, b: Number(b.wd) / 1e7 }))}
          aLabel="Deposits"
          bLabel="Withdrawals"
        />
        {days.length ? (
          <details style={{ marginTop: 12 }}>
            <summary className="small dim" style={{ cursor: "pointer" }}>View data table</summary>
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Day</th><th className="r">Deposits</th><th className="r">Withdrawals</th></tr></thead>
                <tbody>{days.map(([d, b]) => <tr key={d}><td className="num">{d}</td><td className="r num">{fmtAmount(b.dep)}</td><td className="r num">{fmtAmount(b.wd)}</td></tr>)}</tbody>
              </table>
            </div>
          </details>
        ) : null}
      </Card>
      <Card title="Per line">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Line</th><th className="r">Executions</th><th className="r">Drawn</th><th className="r">Profit</th><th className="r">Margin</th></tr></thead>
            <tbody>{s.lines.map((l) => <tr key={l.id.toString()}><td><a className="link" href={`/lines/${l.id}`}>#{l.id.toString()}</a></td><td className="r num">{l.executions.toString()}</td><td className="r num">{fmtAmount(l.total_drawn)}</td><td className="r num pos">{fmtAmount(l.total_profit)}</td><td className="r num">{fmtPct(l.total_profit, l.total_drawn, 2)}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>
      <p className="xs faint">Longer history (TVL, share price and APY by source over 7/30/90 days) comes from the Nectar indexer once it is live.</p>
    </div>
  );
}
