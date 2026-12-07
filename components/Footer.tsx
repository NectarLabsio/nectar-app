import { Lockup, ThemeToggle } from "./Nav";
import { NET } from "@/lib/networks";

const COLS = [
  { title: "Protocol", links: [{ href: "/", label: "Vaults" }, { href: "/lines", label: "Commitment lines" }, { href: "/operators", label: "Operators" }, { href: "/portfolio", label: "Portfolio" }] },
  { title: "Transparency", links: [{ href: "/risk", label: "Risk" }, { href: "/security", label: "Security" }, { href: "/governance", label: "Governance" }, { href: "/status", label: "Status" }] },
  { title: "Learn", links: [{ href: "/about", label: "About" }, { href: "/docs", label: "Docs" }, { href: "/docs/operators", label: "Run a keeper" }, { href: "https://github.com/NectarLabsio", label: "GitHub", ext: true }] },
  { title: "Legal", links: [{ href: "/legal/terms", label: "Terms" }, { href: "/legal/privacy", label: "Privacy" }, { href: "/legal/risk", label: "Risk disclosures" }] },
];

export function Footer() {
  return (
    <footer className="site">
      <div className="wrap">
        <nav className="fgrid" aria-label="Footer">
          <div className="brand">
            <Lockup />
            <p>Committed liquidity, verifiable settlement.</p>
            <p className="xs">A Nectar Labs product on Stellar · {NET.id === "testnet" ? "testnet, test assets only" : "mainnet private beta"}</p>
          </div>
          {COLS.map((c) => (
            <div className="fcol" key={c.title}>
              <h2>{c.title}</h2>
              {c.links.map((l) =>
                "ext" in l && l.ext ? (
                  <a key={l.href} href={l.href} target="_blank" rel="noreferrer noopener">{l.label}</a>
                ) : (
                  <a key={l.href} href={l.href}>{l.label}</a>
                ),
              )}
            </div>
          ))}
        </nav>
        <div className="fbar">
          <span>© 2026 Nectar Labs · MIT License · Unaudited software. Audit in progress.</span>
          <ThemeToggle />
        </div>
      </div>
      <div className="giant" aria-hidden="true" />
    </footer>
  );
}
