import { NET } from "@/lib/networks";

export const dynamic = "force-dynamic";

/**
 * Private beta (ADR 0006): the app offers deposits only to invited addresses. The list is the server-side
 * BETA_ALLOWLIST env var (G-addresses, comma or whitespace separated) so it never ships in the client bundle.
 * This gates the app only: the frozen contracts have no on-chain allowlist, and withdrawals are never gated.
 */
export async function POST(req: Request) {
  if (!NET.inviteOnly) return Response.json({ invited: true });
  let address = "";
  try {
    address = String((await req.json())?.address ?? "").trim().toUpperCase();
  } catch {
    // malformed body → not invited
  }
  const list = (process.env.BETA_ALLOWLIST ?? "").split(/[\s,]+/).map((a) => a.trim().toUpperCase()).filter(Boolean);
  const invited = /^G[A-Z2-7]{55}$/.test(address) && list.includes(address);
  return Response.json({ invited }, { headers: { "cache-control": "no-store" } });
}
