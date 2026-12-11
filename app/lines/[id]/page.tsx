import { notFound } from "next/navigation";
import { NET, collateralSymbol } from "@/lib/networks";
import { getSnapshot, lineHeadroom, lineLive } from "@/lib/state";
import { fmtAmount, fmtBps, fmtPct } from "@/lib/format";
import { Card, Stat, Badge, PageHead, Addr, Meter } from "@/components/ui";
import { Activity } from "@/components/Activity";

export const revalidate = 30;

export default async function LinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await getSnapshot(NET);
  const l = s.lines.find((x) => x.id.toString() === id);
  if (!l) notFound();
  const p = l.params;
  const expiry = p.expiry === 0n ? "never" : new Date(Number(p.expiry) * 1000).toISOString().slice(0, 10);
  return (
    <div className="stack-lg">
      <PageHead crumbs={[{ href: "/lines", label: "Lines" }, { href: `/lines/${id}`, label: `#${id}` }]} eyebrow={p.premium_bps_per_year === 0 ? "House line" : "Paid line"} title={`Line #${id}`}
        right={lineLive(l) ? <Badge kind="good">live</Badge> : <Badge kind="warn">inactive</Badge>} />
      <div className="stats">
        <Stat k="Notional cap" v={fmtAmount(p.notional_cap, 0)} unit="USDC" />
        <Stat k="Per execution" v={fmtAmount(p.per_exec_cap, 0)} unit="USDC" />
        <Stat k="Headroom now" v={fmtAmount(lineHeadroom(l), 0)} unit="USDC" />
        <Stat k="Profit realized" v={fmtAmount(l.total_profit)} unit="USDC" s={`${l.executions} execution${l.executions === 1n ? "" : "s"} · ${fmtPct(l.total_profit, l.total_drawn, 2)} on drawn`} />
      </div>
      <div className="grid g2">
        <Card title="Terms">
          <dl className="kv">
            <dt>Market</dt><dd><Addr a={p.market} /></dd>
            <dt>Collateral</dt><dd>{collateralSymbol(NET, p.collateral)} <Addr a={p.collateral} /></dd>
            <dt>Executor</dt><dd><Addr a={p.executor} /></dd>
            <dt>Mode</dt><dd>{Number(p.mode) === 0 || (Array.isArray(p.mode) && p.mode[0] === "Atomic") ? "Atomic" : "Hold"}</dd>
            <dt>Discount floor vs oracle</dt><dd>{fmtBps(p.discount_floor_bps)}</dd>
            <dt>Haircut</dt><dd>{fmtBps(p.haircut_bps)}</dd>
            <dt>Premium</dt><dd>{fmtBps(p.premium_bps_per_year)} / year</dd>
            <dt>Payer</dt><dd>{p.payer ? <Addr a={p.payer} /> : "— (house)"}</dd>
            <dt>Expiry</dt><dd>{expiry}</dd>
          </dl>
        </Card>
        <Card title="Usage">
          <div className="stack">
            <div className="stack-sm"><div className="between small"><span>In flight</span><span className="num">{fmtAmount(l.used, 0)} / {fmtAmount(p.notional_cap, 0)}</span></div><Meter value={l.used} max={p.notional_cap} label="In-flight vs notional cap" /></div>
            <dl className="kv">
              <dt>Total drawn (lifetime)</dt><dd>{fmtAmount(l.total_drawn)} USDC</dd>
              <dt>Executions</dt><dd>{l.executions.toString()}</dd>
              <dt>Prepaid premium left</dt><dd>{fmtAmount(l.prepaid_premium)} USDC</dd>
              <dt>Premium exhausted</dt><dd>{l.exhausted_at === 0n ? "no" : new Date(Number(l.exhausted_at) * 1000).toISOString().slice(0, 16)}</dd>
            </dl>
            <p className="xs faint">In Atomic mode &quot;in flight&quot; is always 0 between transactions: USDC leaves and returns inside one execute.</p>
          </div>
        </Card>
      </div>
      <Activity filter="execs" title="Executions" />
    </div>
  );
}
