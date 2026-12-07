import type { Metadata } from "next";
import { NET } from "@/lib/networks";
import { getSnapshot } from "@/lib/state";
import { fmtDuration, fmtAgo } from "@/lib/format";
import { Card, Stat, Badge, PageHead, Addr } from "@/components/ui";

export const revalidate = 30;
export const metadata: Metadata = { title: "Governance" };

export default async function Governance() {
  const s = await getSnapshot(NET);
  const now = BigInt(Math.floor(Date.now() / 1000));
  const q = s.timelock?.queued ?? [];
  return (
    <div className="stack-lg">
      <PageHead eyebrow="Timelock" title="Governance" lede="Every admin change to Nectar is queued in the Timelock by the 3-of-5 multisig and can only execute after the delay. Queued actions are public here so depositors can exit before a change they disagree with." />
      <div className="stats">
        <Stat k="Pending actions" v={q.length} />
        <Stat k="Standard delay" v={fmtDuration(Number(s.timelock?.standard_delay ?? 0n))} />
        <Stat k="Upgrade delay" v={fmtDuration(Number(s.timelock?.upgrade_delay ?? 0n))} />
        <Stat k="Timelock admin" v={<Addr a={s.timelock?.admin} />} s={NET.roles.adminThreshold} />
      </div>
      <Card title="Queued actions">
        {q.length === 0 ? <p className="empty">Nothing queued. Any change would appear here at least 48 hours before it can execute.</p> : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>#</th><th>Target</th><th>Function</th><th>Executable</th><th>Status</th></tr></thead>
              <tbody>
                {q.map((o) => (
                  <tr key={o.id}>
                    <td className="num">{o.id}</td>
                    <td><Addr a={o.target} /></td>
                    <td className="mono">{o.func}</td>
                    <td className="small">{new Date(Number(o.eta) * 1000).toISOString().slice(0, 16).replace("T", " ")} UTC <span className="dim">({fmtAgo(o.eta)})</span></td>
                    <td>{o.eta <= now ? <Badge kind="warn">ready</Badge> : <Badge kind="info">waiting</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Card title="How a change happens">
        <ol className="small dim" style={{ paddingLeft: 18, margin: 0, lineHeight: 1.8 }}>
          <li>Three of five admin signers sign <code>queue(target, func, args)</code>. The ETA is now + delay.</li>
          <li>The action appears on this page with its countdown.</li>
          <li>After the ETA (and within a 14-day grace window) anyone can call <code>execute</code>. The multisig can <code>cancel</code> at any time before.</li>
        </ol>
      </Card>
    </div>
  );
}
