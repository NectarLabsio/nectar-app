import type { Metadata } from "next";
import { NET } from "@/lib/networks";
import { getSnapshot } from "@/lib/state";
import { server } from "@/lib/chain";
import { fmtAgo } from "@/lib/format";
import { Card, Badge, PageHead } from "@/components/ui";

export const revalidate = 30;
export const metadata: Metadata = { title: "Status" };

async function rpcHealth() {
  const t = Date.now();
  try {
    const l = await server(NET).getLatestLedger();
    return { ok: true, ms: Date.now() - t, ledger: l.sequence };
  } catch {
    return { ok: false, ms: Date.now() - t, ledger: 0 };
  }
}

export default async function Status() {
  const [s, rpc] = await Promise.all([getSnapshot(NET), rpcHealth()]);
  const now = Math.floor(Date.now() / 1000);
  const oracleOk = s.collateral.every((c) => c.price && !c.paused);
  const lastExec = s.operators.reduce((a, o) => a + o.executions, 0n);
  const checks: Array<[string, boolean | null, string]> = [
    ["Soroban RPC", rpc.ok, rpc.ok ? `ledger ${rpc.ledger}, ${rpc.ms} ms` : "not responding"],
    ["Pool contract", s.ok, s.ok ? `v${s.versions.pool ?? "?"} readable` : "reads failing"],
    ["Deposits", s.ok ? !s.paused : null, s.paused ? "paused by guardian" : "open"],
    ["Oracle feeds", s.ok ? oracleOk : null, oracleOk ? "fresh, breaker armed" : "stale or breaker tripped (testnet mocks go stale between tests)"],
    ["Operators", s.ok ? s.operators.length > 0 : null, `${s.operators.length} registered · ${lastExec} executions`],
  ];
  return (
    <div className="stack-lg">
      <PageHead eyebrow={NET.label} title="Status" lede={`Checked ${fmtAgo(Math.floor(s.fetchedAt / 1000), now)}. Machine-readable: /api/state and /api/oracle/health.`} />
      <Card>
        <div className="tbl-wrap">
          <table className="tbl">
            <tbody>
              {checks.map(([k, ok, d]) => (
                <tr key={k}><td>{k}</td><td>{ok === null ? <Badge>unknown</Badge> : ok ? <Badge kind="good">operational</Badge> : <Badge kind="warn">degraded</Badge>}</td><td className="small dim">{d}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
