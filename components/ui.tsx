// Server-safe presentational components.
import type { ReactNode } from "react";
import { NET } from "@/lib/networks";
import { shortAddr } from "@/lib/format";

export function Card({ title, sub, actions, tone, children, className, id }: { title?: ReactNode; sub?: ReactNode; actions?: ReactNode; tone?: "tint" | "warn" | "danger"; children?: ReactNode; className?: string; id?: string }) {
  return (
    <section className={["card", tone, className].filter(Boolean).join(" ")} id={id}>
      {title || actions ? (
        <div className="card-head">
          <div className="stack-sm">
            {title ? <h2>{title}</h2> : null}
            {sub ? <p className="dim small">{sub}</p> : null}
          </div>
          {actions ? <div className="row">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Stat({ k, v, unit, s, big }: { k: ReactNode; v: ReactNode; unit?: string; s?: ReactNode; big?: boolean }) {
  return (
    <div className={big ? "stat big" : "stat"}>
      <span className="k">{k}</span>
      <span className="v">
        {v}
        {unit ? <small>{unit}</small> : null}
      </span>
      {s ? <span className="s">{s}</span> : null}
    </div>
  );
}

export function Badge({ kind, children, title, plain }: { kind?: "good" | "warn" | "danger" | "info"; children: ReactNode; title?: string; plain?: boolean }) {
  return (
    <span className={["badge", kind, plain && "plain"].filter(Boolean).join(" ")} title={title}>
      {children}
    </span>
  );
}

export function Meter({ value, max, tick, tone, label }: { value: bigint | number; max: bigint | number; tick?: number; tone?: "warn" | "danger"; label: string }) {
  const v = Number(value), m = Number(max);
  const pct = m > 0 ? Math.min(100, Math.max(0, (v / m) * 100)) : 0;
  return (
    <div className={["meter", tone].filter(Boolean).join(" ")} role="meter" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${pct}%` }} />
      {tick !== undefined ? <i className="tick" style={{ left: `${Math.min(100, tick)}%` }} /> : null}
    </div>
  );
}

export function Addr({ a, label, head = 4, tail = 4 }: { a: string | null | undefined; label?: string; head?: number; tail?: number }) {
  if (!a) return <span className="dim">—</span>;
  const kind = a.startsWith("C") ? "contract" : "account";
  return (
    <a className="link mono" href={`${NET.explorer}/${kind}/${a}`} target="_blank" rel="noreferrer noopener" title={a}>
      {label ?? shortAddr(a, head, tail)}
    </a>
  );
}

export function Tx({ h }: { h: string }) {
  return (
    <a className="link mono" href={`${NET.explorer}/tx/${h}`} target="_blank" rel="noreferrer noopener" title={h}>
      {h.slice(0, 8)}…
    </a>
  );
}

export function PageHead({ eyebrow, title, lede, crumbs, right }: { eyebrow?: ReactNode; title: ReactNode; lede?: ReactNode; crumbs?: Array<{ href: string; label: string }>; right?: ReactNode }) {
  return (
    <header className="ph">
      {crumbs ? (
        <nav className="crumbs" aria-label="Breadcrumb">
          {crumbs.map((c, i) => (
            <span key={c.href}>
              {i > 0 ? " / " : ""}
              <a href={c.href}>{c.label}</a>
            </span>
          ))}
        </nav>
      ) : null}
      <div className="between">
        <div className="stack-sm">
          {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
          <h1>{title}</h1>
        </div>
        {right}
      </div>
      {lede ? <p className="lede">{lede}</p> : null}
    </header>
  );
}

export function ChainError({ error }: { error?: string }) {
  return (
    <Card tone="warn" title="Chain data unavailable">
      <p className="small">The Soroban RPC didn&apos;t answer, so live figures are missing. The page retries on the next load.{error ? <span className="dim mono xs"> ({error.slice(0, 160)})</span> : null}</p>
    </Card>
  );
}
