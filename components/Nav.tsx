"use client";
import { usePathname } from "next/navigation";
import { WalletButton } from "./wallet";
import { NET } from "@/lib/networks";

const LINKS = [
  { href: "/", label: "Vaults", match: ["/", "/vault"] },
  { href: "/lines", label: "Lines" },
  { href: "/operators", label: "Operators" },
  { href: "/risk", label: "Risk" },
  { href: "/analytics", label: "Analytics" },
  { href: "/security", label: "Security" },
  { href: "/governance", label: "Governance" },
  { href: "/docs", label: "Docs" },
];

function current(l: { href: string; match?: string[] }, p: string) {
  return (l.match ?? [l.href]).some((m) => (m === "/" ? p === "/" : p === m || p.startsWith(m + "/")));
}

export function Lockup() {
  return (
    <a className="lockup" href="/">
      <img src="/brand/mark-flat-96.png" alt="" width={32} height={32} />
      <img className="wm only-dark" src="/brand/wordmark-muted-100.png" alt="nectar" height={17} width={67} />
      <img className="wm only-light" src="/brand/wordmark-dark-100.png" alt="nectar" height={17} width={67} />
      <span className="sr-only">Nectar home</span>
    </a>
  );
}

export function Nav() {
  const p = usePathname() ?? "/";
  return (
    <header className="nav">
      <div className="wrap nav-in">
        <Lockup />
        <nav className="nav-links" aria-label="Main">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} aria-current={current(l, p) ? "page" : undefined}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="nav-right">
          <span className={NET.id === "mainnet" ? "netchip main" : "netchip"}>{NET.label}</span>
          <WalletButton />
        </div>
      </div>
    </header>
  );
}

export function ThemeToggle() {
  return (
    <button
      type="button"
      className="btn ghost sm"
      onClick={() => {
        const r = document.documentElement;
        const dark = r.dataset.theme ? r.dataset.theme === "dark" : !matchMedia("(prefers-color-scheme: light)").matches;
        r.dataset.theme = dark ? "light" : "dark";
        try { localStorage.setItem("nectar.theme", r.dataset.theme); } catch { /* blocked */ }
      }}
    >
      Toggle theme
    </button>
  );
}
