import type { Metadata } from "next";
import { NET } from "@/lib/networks";
import { getSnapshot } from "@/lib/state";
import { fmtDuration } from "@/lib/format";
import { Card, Badge, PageHead, Addr } from "@/components/ui";

export const revalidate = 300;
export const metadata: Metadata = { title: "Security" };

const WASM: Record<string, { name: string; sha: string }> = {
  pool: { name: "NectarPool", sha: "51b9b60df53acba4413fa7487d36a1e4675100c48d4db8110ca11bac7800fccc" },
  registry: { name: "OperatorRegistry", sha: "30db892ffd12b4a69997b5424fc042611b22d48aab69d90f194eaf3b491ad6c8" },
  timelock: { name: "Timelock", sha: "c4d3f328b335b22a47ae212140a5bdc0a8a24e561c13a04bcd303b0cf6b9c4ec" },
  adapter: { name: "BlendSupplyAdapter", sha: "11ed49d07cd7efa6f1d29456a02eb97071db7b1734dd0e877edf0c38613d5b13" },
  executor: { name: "BlendLiquidationExecutor", sha: "aebde55d88b300c7fcc2b7ff25dcc22445f375d1c6f16b23510b9bbf232d3e9a" },
};

const POWERS: Array<[string, string, string]> = [
  ["set_config, set_oracles, set_collateral, set_collateral_cap, set_registry, set_adapter", "Admin (Timelock)", "48h"],
  ["create_line, update_line, write_down_adapter, claim_fees", "Admin (Timelock)", "48h"],
  ["close_line", "Admin (Timelock), or anyone after expiry", "48h / none after expiry"],
  ["supply_to_adapter, harvest, accrue_premium, add_profit", "Anyone", "none (bounded by the buffer and on-chain rules)"],
  ["upgrade, set_admin", "Admin (Timelock)", "7 days"],
  ["set_guardian", "Admin (Timelock)", "48h"],
  ["set_paused (deposits and executions)", "Guardian multisig", "none (protective only)"],
  ["recall_from_adapter", "Guardian or admin", "none (moves funds back to the pool only)"],
  ["clear_breaker", "Guardian or admin", "none (only once prices are fresh)"],
  ["trip_stale, trip_deviation", "Anyone", "none (only when the condition holds)"],
  ["deactivate / reactivate operator", "Guardian (registry)", "none"],
  ["Withdrawals", "Nobody can block them", "—"],
];

export default async function Security() {
  const s = await getSnapshot(NET);
  return (
    <div className="stack-lg">
      <PageHead eyebrow="Trust and verification" title="Security" lede="Who controls what, which delays apply, and how to verify the deployed code yourself." />
      <div className="grid g3">
        <Card title="Audit" tone="tint">
          <div className="stack-sm">
            <Badge kind="warn">In progress</Badge>
            <p className="small">The audit-scope code is frozen at tag <a className="link mono" href="https://github.com/NectarLabsio/nectar-contracts/tree/audit-freeze-v2" target="_blank" rel="noreferrer noopener">audit-freeze-v2</a> and submitted to the Stellar Audit Bank. Until the report is published, treat the contracts as unaudited.</p>
          </div>
        </Card>
        <Card title="Bug reports">
          <p className="small">Report vulnerabilities privately through <a className="link" href="https://github.com/NectarLabsio/nectar-contracts/security/advisories/new" target="_blank" rel="noreferrer noopener">GitHub security advisories</a>. Please don&apos;t open public issues for security problems.</p>
        </Card>
        <Card title="Design choices">
          <ul className="small dim" style={{ paddingLeft: 18, margin: 0, lineHeight: 1.7 }}>
            <li>No keeper custody: settlement is atomic.</li>
            <li>Executor allow-list per line.</li>
            <li>Profit checked by balance delta in the pool.</li>
            <li>Reentrancy guard on execute.</li>
          </ul>
        </Card>
      </div>
      <Card title="Roles">
        <dl className="kv">
          <dt>Admin of all four core contracts</dt><dd>Timelock <Addr a={NET.contracts.timelock} /></dd>
          <dt>Timelock admin</dt><dd>{NET.roles.adminThreshold} multisig <Addr a={NET.roles.adminMultisig} /></dd>
          <dt>Guardian (pool, registry)</dt><dd>{NET.roles.guardianThreshold} multisig <Addr a={NET.roles.guardianMultisig} /></dd>
          <dt>Standard delay</dt><dd>{fmtDuration(Number(s.timelock?.standard_delay ?? 172800n))}</dd>
          <dt>Upgrade / admin handover delay</dt><dd>{fmtDuration(Number(s.timelock?.upgrade_delay ?? 604800n))}</dd>
        </dl>
      </Card>
      <Card title="Timelock coverage" sub="Every privileged function and the delay that applies. Functions without a delay are flagged.">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Function</th><th>Caller</th><th>Delay</th></tr></thead>
            <tbody>
              {POWERS.map(([f, who, d]) => (
                <tr key={f}><td className="mono small">{f}</td><td className="small">{who}</td><td>{d.startsWith("none") ? <Badge kind="warn">{d}</Badge> : <span className="num">{d}</span>}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Contracts" sub={`Deployed on ${NET.label}. Compare the on-chain WASM hash with a reproducible build (FREEZE-NOTE.md in nectar-contracts).`}>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Contract</th><th>Address</th><th>Version</th><th>WASM sha256 (audit-freeze-v2)</th></tr></thead>
            <tbody>
              {Object.entries(NET.contracts).map(([k, id]) => (
                <tr key={k}><td>{WASM[k]?.name ?? k}</td><td><Addr a={id} head={6} tail={6} /></td><td className="num">{s.versions[k] ?? "—"}</td><td className="mono xs">{WASM[k]?.sha.slice(0, 24)}…</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
