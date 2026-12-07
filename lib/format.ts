// Pure formatting helpers (unit-tested in format.test.ts).

const U = 10_000_000n;

/** Parse a decimal string ("12.5") into 7-decimal stroops. Returns null if invalid or more than 7 decimals. */
export function parseAmount(input: string): bigint | null {
  const s = input.trim().replace(/,/g, "");
  if (!/^\d*(\.\d*)?$/.test(s) || s === "" || s === ".") return null;
  const [whole, frac = ""] = s.split(".");
  if (frac.length > 7) return null;
  return BigInt(whole || "0") * U + BigInt((frac + "0000000").slice(0, 7));
}

/** Stroops → decimal string with up to `dp` decimals, thousands separators. Truncates (never rounds up). */
export function fmtAmount(v: bigint | number | string | null | undefined, dp = 2): string {
  if (v === null || v === undefined) return "—";
  const b = typeof v === "bigint" ? v : BigInt(v);
  const neg = b < 0n;
  const a = neg ? -b : b;
  const whole = a / U;
  const frac = (a % U).toString().padStart(7, "0").slice(0, dp);
  const w = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${neg ? "-" : ""}${w}${dp > 0 ? "." + frac : ""}`;
}

/** Compact USD: 1.2K, 3.4M. */
export function fmtCompact(v: bigint | null | undefined): string {
  if (v === null || v === undefined) return "—";
  const n = Number(v) / 1e7;
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(n);
}

export function fmtBps(bps: number | bigint | null | undefined, dp = 2): string {
  if (bps === null || bps === undefined) return "—";
  return `${(Number(bps) / 100).toFixed(dp).replace(/\.?0+$/, "")}%`;
}

/** Ratio a/b as percent string; "—" when b is 0. */
export function fmtPct(a: bigint, b: bigint, dp = 1): string {
  if (b === 0n) return "—";
  return `${((Number(a) / Number(b)) * 100).toFixed(dp)}%`;
}

export function shortAddr(a: string | null | undefined, head = 4, tail = 4): string {
  if (!a) return "—";
  return a.length <= head + tail + 1 ? a : `${a.slice(0, head)}…${a.slice(-tail)}`;
}

export function fmtDuration(secs: number | bigint): string {
  let s = Number(secs);
  if (s <= 0) return "0s";
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  const parts = [d && `${d}d`, h && `${h}h`, m && `${m}m`, !d && !h && s && `${s}s`].filter(Boolean);
  return parts.slice(0, 2).join(" ");
}

export function fmtAgo(unixSecs: number | bigint, now = Math.floor(Date.now() / 1000)): string {
  const d = now - Number(unixSecs);
  if (d < 0) return `in ${fmtDuration(-d)}`;
  return `${fmtDuration(d)} ago`;
}

/** Share price as assets per share, scaled 1e7; 1.0 when no shares. */
export function sharePrice(assets: bigint, shares: bigint): bigint {
  if (shares === 0n) return U;
  return (assets * U) / shares;
}

/** Contract error code from a simulation/submission error message ("Error(Contract, #19)"). */
export function contractErrorCode(msg: string): number | null {
  const m = /Error\(Contract, #(\d+)\)/.exec(msg);
  return m ? Number(m[1]) : null;
}
