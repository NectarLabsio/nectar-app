import { NET } from "@/lib/networks";
import { recentEvents } from "@/lib/chain";
import { decode } from "@/lib/events";
import { fmtAmount } from "@/lib/format";
import { Card, Addr, Tx } from "./ui";

export async function Activity({ filter, title = "Activity", limit = 25 }: { filter?: "senior" | "junior" | "execs"; title?: string; limit?: number }) {
  const events = await recentEvents(NET, [NET.contracts.pool]);
  let rows = events.map(decode).filter((r): r is NonNullable<typeof r> => r !== null).reverse();
  if (filter === "senior" || filter === "junior") rows = rows.filter((r) => r.tranche === filter || r.tranche === null);
  if (filter === "execs") rows = rows.filter((r) => r.kind === "Liquidation");
  rows = rows.slice(0, limit);
  return (
    <Card title={title} sub="Pool events from the last seven days (RPC retention).">
      {rows.length === 0 ? (
        <p className="empty">No pool events in the last seven days.</p>
      ) : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Event</th><th>Detail</th><th className="r">Amount</th><th>Account</th><th>When</th><th>Tx</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.kind}</td>
                  <td className="small dim">{r.detail}</td>
                  <td className="r num">{r.amount === null ? "—" : fmtAmount(r.amount)}</td>
                  <td>{r.who ? <Addr a={r.who} /> : <span className="dim">—</span>}</td>
                  <td className="small dim num">{new Date(r.at).toISOString().slice(5, 16).replace("T", " ")}</td>
                  <td><Tx h={r.tx} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
