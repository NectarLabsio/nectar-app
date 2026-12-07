import type { Metadata } from "next";
import { NET } from "@/lib/networks";
import { getSnapshot, statusName } from "@/lib/state";
import { fmtAmount, fmtDuration, fmtPct } from "@/lib/format";
import { Card, Stat, Badge, PageHead, ChainError, Addr } from "@/components/ui";

export const revalidate = 30;
export const metadata: Metadata = { title: "Operators" };

export default async function Operators() {
  const s = await getSnapshot(NET);
  const ops = [...s.operators].sort((a, b) => Number(b.executions - a.executions));
  const active = ops.filter((o) => statusName(o.status) === "Active" || statusName(o.status) === "0");
  return (
    <div className="stack-lg">
      <PageHead eyebrow="Operator registry" title="Operators" lede="Operators run the open-source keeper. They post a refundable USDC bond, never hold depositor funds, and earn a share of each liquidation's profit. Anyone can join." right={<a className="btn primary" href="/docs/operators">Run a keeper →</a>} />
      {!s.ok ? <ChainError error={s.error} /> : null}
      <div className="stats">
        <Stat k="Active operators" v={active.length} s={`${ops.length} registered`} />
        <Stat k="Total bonded" v={fmtAmount(ops.reduce((a, o) => a + o.bond, 0n), 0)} unit="USDC" />
        <Stat k="Minimum bond" v={fmtAmount(s.registry?.min_bond ?? 0n, 0)} unit="USDC" />
        <Stat k="Unbonding period" v={fmtDuration(Number(s.registry?.unbonding_secs ?? 0n))} />
      </div>
      <Card title="Registered operators">
        {ops.length === 0 ? <p className="empty">No operators yet.</p> : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Operator</th><th>Address</th><th className="r">Bond</th><th className="r">Executions</th><th className="r">Success</th><th className="r">Avg latency</th><th className="r">Profit generated</th><th>Status</th></tr></thead>
              <tbody>
                {ops.map((o) => {
                  const st = statusName(o.status);
                  return (
                    <tr key={o.address}>
                      <td><a className="link" href={`/operators/${o.address}`}>{o.name || "unnamed"}</a></td>
                      <td><Addr a={o.address} /></td>
                      <td className="r num">{fmtAmount(o.bond, 0)}</td>
                      <td className="r num">{o.executions.toString()}</td>
                      <td className="r num">{fmtPct(o.successes, o.executions, 0)}</td>
                      <td className="r num">{o.executions > 0n && o.total_latency_ledgers > 0n ? `${(Number(o.total_latency_ledgers) / Number(o.executions)).toFixed(1)} ledgers` : "—"}</td>
                      <td className="r num pos">{fmtAmount(o.total_profit)}</td>
                      <td>{st === "Active" || st === "0" ? <Badge kind="good">active</Badge> : <Badge kind="warn">{st.toLowerCase()}</Badge>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
