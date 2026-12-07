import { NET } from "@/lib/networks";
import { getSnapshot, tvl, coverageBps, juniorRatioBps, instantLiquidity } from "@/lib/state";

export const revalidate = 30;

const j = (v: unknown) => JSON.stringify(v, (_k, x) => (typeof x === "bigint" ? x.toString() : x), 2);

/** Public JSON snapshot of the protocol (amounts in 7-decimal stroops as strings). */
export async function GET() {
  const s = await getSnapshot(NET);
  const body = { ...s, derived: { tvl: tvl(s), coverage_bps: coverageBps(s), junior_ratio_bps: juniorRatioBps(s), instant_liquidity: instantLiquidity(s) } };
  return new Response(j(body), { status: s.ok ? 200 : 503, headers: { "content-type": "application/json", "cache-control": "public, s-maxage=30, stale-while-revalidate=60", "access-control-allow-origin": "*" } });
}
