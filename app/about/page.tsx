import type { Metadata } from "next";
import { NET } from "@/lib/networks";
import { getSnapshot, tvl, coverageBps, lineLive } from "@/lib/state";
import { fmtAmount, fmtBps } from "@/lib/format";

export const revalidate = 60;
export const metadata: Metadata = { title: "About", description: "Committed liquidity for Stellar lending. Senior and junior USDC tranches fund atomic, bonded liquidations." };

// Mainnet beta: no supply adapter (ADR 0006) and the v2.1 Timelock (7 days for fund-moving calls).
const BLEND_SUPPLY = Boolean(NET.contracts.adapter);
const SLOW = NET.freezeTag !== "audit-freeze-v2";

const FAQ: Array<[string, string]> = [
  ["Can an operator take depositor funds?", "No. Capital is lent to an allow-listed executor contract inside one transaction, and the pool checks its own balance before the transaction can complete. If anything is short, everything reverts."],
  ["Can withdrawals be paused?", "No. The guardian can pause deposits and executions, and the circuit breaker stops executions on a collateral, but neither can block a withdrawal."],
  ["Where does the yield come from?", BLEND_SUPPLY
    ? "Blend supply interest on idle cash, premiums paid by markets for committed capacity, and the discount captured on liquidation fills. Each is reported separately."
    : "Premiums paid by markets for committed capacity, and the discount captured on liquidation fills. Each is reported separately. Blend supply interest on idle cash is off during the beta: no supply adapter is set, so idle USDC stays in the pool."],
  ["Is Nectar audited?", "Not yet. The code is frozen and submitted to the Stellar Audit Bank. The mainnet private beta runs with tight caps until the report is published and remediated."],
  ["Who controls upgrades?", SLOW
    ? "A 3-of-5 multisig, through a Timelock: 48 hours for most parameter changes, 7 days for upgrades and anything that can move or freeze funds. Every queued action is public."
    : "A 3-of-5 multisig, through a Timelock: 48 hours for parameter changes, 7 days for upgrades. Every queued action is public."],
];

export default async function About() {
  const s = await getSnapshot(NET);
  const cov = coverageBps(s);
  return (
    <div>
      <section className="hero">
        <span className="eyebrow">Nectar · on Stellar</span>
        <h1>Liquidity that shows up <em>when liquidations do</em>.</h1>
        <p className="lede">Nectar is a USDC pool that commits capacity to Stellar lending markets. Bonded operators settle every liquidation atomically against it, and depositors earn the profit.</p>
        <div className="row"><a className="btn primary" href="/">Open the app</a><a className="btn" href="/docs">Read the docs</a></div>
        <div className="stats" style={{ marginTop: 18 }}>
          <div className="stat"><span className="k">Total deposits</span><span className="v">{fmtAmount(tvl(s), 0)}<small>USDC</small></span></div>
          <div className="stat"><span className="k">Junior coverage</span><span className="v">{cov === null ? "—" : fmtBps(cov, 1)}</span></div>
          <div className="stat"><span className="k">Live lines</span><span className="v">{s.lines.filter((l) => lineLive(l)).length}</span></div>
          <div className="stat"><span className="k">Operators</span><span className="v">{s.operators.length}</span></div>
        </div>
        <p className="xs faint">Live from {NET.label.toLowerCase()} contracts.</p>
      </section>

      <section className="section">
        <div className="wrap" style={{ paddingInline: 0 }}>
          <h2>How it works</h2>
          <p className="lede" style={{ marginBottom: 22 }}>One transaction lends, liquidates, sells and repays. If the pool doesn&apos;t end up with more USDC than it started with, nothing happens.</p>
          <ol className="flow">
            <li>A Blend position becomes unhealthy and an auction opens.</li>
            <li>A bonded operator simulates <code>execute</code> against a Nectar line.</li>
            <li>The pool checks caps, the oracle breaker and the operator&apos;s bond.</li>
            <li>The executor fills the auction and sells the collateral with an oracle-bounded minimum.</li>
            <li>Principal and profit return to the pool in the same transaction.</li>
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="wrap grid g3" style={{ paddingInline: 0 }}>
          <div className="card actor"><span className="n">01 · Depositors</span><h3>Pick your risk</h3><p className="small dim">Senior is protected by Junior capital. Junior takes first loss for a 3× weight on premiums and liquidation profit. Withdraw any time after a short cooldown.</p><a className="link small" href="/docs/depositors">For depositors →</a></div>
          <div className="card actor"><span className="n">02 · Markets and issuers</span><h3>Buy committed capacity</h3><p className="small dim">A commitment line guarantees liquidation liquidity for your collateral, paid with a prefunded premium and created publicly through the Timelock.</p><a className="link small" href="/docs/lines">Commitment lines →</a></div>
          <div className="card actor"><span className="n">03 · Operators</span><h3>Run a keeper, keep no custody</h3><p className="small dim">Post a refundable 1,000 USDC bond, run the open-source keeper in Docker, and earn 10% of the profit on every liquidation you execute.</p><a className="link small" href="/docs/operators">Run a keeper →</a></div>
        </div>
      </section>

      <section className="section">
        <div className="wrap" style={{ paddingInline: 0 }}>
          <h2>Transparency, built in</h2>
          <div className="grid g4" style={{ marginTop: 18 }}>
            {[
              ["Atomic settlement", "Capital never leaves the pool across transactions."],
              ["Oracle circuit breaker", "Executions stop when Reflector feeds go stale or disagree by more than 5%."],
              ["Timelocked admin", "48h for parameters, 7 days for upgrades, 3-of-5 multisig."],
              ["Withdrawals always open", "No pause or breaker can block an exit."],
            ].map(([t, d]) => <div key={t} className="card"><h3>{t}</h3><p className="small dim" style={{ marginTop: 8 }}>{d}</p></div>)}
          </div>
          <p className="small" style={{ marginTop: 16 }}><a className="link" href="/risk">Risk dashboard</a> · <a className="link" href="/security">Security</a> · <a className="link" href="/governance">Governance</a> · <a className="link" href="https://github.com/NectarLabsio" target="_blank" rel="noreferrer noopener">Source on GitHub</a></p>
        </div>
      </section>

      <section className="section">
        <div className="wrap" style={{ paddingInline: 0, maxWidth: 860, marginInline: 0 }}>
          <h2>FAQ</h2>
          {FAQ.map(([q, a]) => <details key={q} className="faq"><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </section>
    </div>
  );
}
