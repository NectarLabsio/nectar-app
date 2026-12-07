import { notFound } from "next/navigation";
import { NET } from "@/lib/networks";
import { getSnapshot, statusName } from "@/lib/state";
import { fmtAmount, fmtPct, shortAddr } from "@/lib/format";
import { Card, Stat, Badge, PageHead, Addr } from "@/components/ui";

export const revalidate = 30;

export default async function OperatorPage({ params }: { params: Promise<{ addr: string }> }) {
  const { addr } = await params;
  const s = await getSnapshot(NET);
  const o = s.operators.find((x) => x.address === addr);
  if (!o) notFound();
  const st = statusName(o.status);
  return (
    <div className="stack-lg">
      <PageHead crumbs={[{ href: "/operators", label: "Operators" }, { href: `/operators/${addr}`, label: shortAddr(addr) }]} eyebrow="Operator" title={o.name || shortAddr(addr)}
        right={st === "Active" || st === "0" ? <Badge kind="good">active</Badge> : <Badge kind="warn">{st}</Badge>} />
      <div className="stats">
        <Stat k="Bond" v={fmtAmount(o.bond, 0)} unit="USDC" />
        <Stat k="Executions" v={o.executions.toString()} s={`${fmtPct(o.successes, o.executions, 0)} success`} />
        <Stat k="Profit generated" v={fmtAmount(o.total_profit)} unit="USDC" />
        <Stat k="Registered" v={new Date(Number(o.registered_at) * 1000).toISOString().slice(0, 10)} />
      </div>
      <Card title="Details">
        <dl className="kv">
          <dt>Address</dt><dd><Addr a={o.address} head={8} tail={8} /></dd>
          <dt>Unlock time (if exiting)</dt><dd>{o.unlock_at === 0n ? "—" : new Date(Number(o.unlock_at) * 1000).toISOString().slice(0, 16)}</dd>
          <dt>Successes / executions</dt><dd>{o.successes.toString()} / {o.executions.toString()}</dd>
        </dl>
      </Card>
    </div>
  );
}
