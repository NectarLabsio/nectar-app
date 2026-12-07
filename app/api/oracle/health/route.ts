import { NET } from "@/lib/networks";
import { getSnapshot } from "@/lib/state";

export const revalidate = 15;

/**
 * Oracle health (SCF Tranche 3 deliverable): per collateral, the price the pool would settle at, its age,
 * the breaker thresholds and whether the breaker is tripped. 200 when every collateral is fresh and armed,
 * 503 otherwise, so uptime monitors can alert on it directly.
 */
export async function GET() {
  const s = await getSnapshot(NET);
  const now = Math.floor(Date.now() / 1000);
  const collateral = s.collateral.map((c) => {
    const age = c.price ? now - Number(c.price.timestamp) : null;
    const fresh = c.price !== null && age !== null && age <= Number(c.maxStalenessSecs ?? 600n);
    return {
      asset: c.asset,
      symbol: c.symbol,
      price: c.price ? Number(c.price.price) / 10 ** c.price.decimals : null,
      price_raw: c.price?.price.toString() ?? null,
      decimals: c.price?.decimals ?? null,
      updated_at: c.price ? Number(c.price.timestamp) : null,
      age_secs: age,
      max_staleness_secs: c.maxStalenessSecs === null ? null : Number(c.maxStalenessSecs),
      max_deviation_bps: c.maxDeviationBps,
      breaker_tripped: c.paused,
      status: c.paused ? "tripped" : fresh ? "ok" : "stale",
    };
  });
  const healthy = s.ok && collateral.length > 0 && collateral.every((c) => c.status === "ok");
  const body = { network: NET.id, pool: NET.contracts.pool, healthy, checked_at: now, feeds: { external: NET.oracles.external, dex: NET.oracles.dex, mock: NET.oracles.mock }, collateral, error: s.ok ? undefined : s.error };
  return Response.json(body, { status: healthy ? 200 : 503, headers: { "cache-control": "public, s-maxage=15", "access-control-allow-origin": "*" } });
}
