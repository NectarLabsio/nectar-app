"use client";
// Wallet connection via Stellar Wallets Kit 2.8. MetaMask (Stellar Snap) is offered on mainnet only (ADR-0001 D10).
// The dApp builds, simulates and submits transactions itself; wallets only sign.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { NET } from "@/lib/networks";
import { shortAddr } from "@/lib/format";

type Kit = typeof import("@creit.tech/stellar-wallets-kit/sdk").StellarWalletsKit;

interface WalletCtx {
  address: string | null;
  ready: boolean;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  sign(xdr: string): Promise<string>;
}

const Ctx = createContext<WalletCtx | null>(null);
const STORE = "nectar.wallet";

export function WalletProvider({ children }: { children: ReactNode }) {
  const kitRef = useRef<Kit | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const loadKit = useCallback(async (): Promise<Kit> => {
    if (kitRef.current) return kitRef.current;
    const [{ StellarWalletsKit }, { defaultModules }, types] = await Promise.all([
      import("@creit.tech/stellar-wallets-kit/sdk"),
      import("@creit.tech/stellar-wallets-kit/modules/utils"),
      import("@creit.tech/stellar-wallets-kit/types"),
    ]);
    StellarWalletsKit.init({
      modules: defaultModules({ filterBy: (m) => NET.id === "mainnet" || m.productId !== "metamask" }),
      network: NET.id === "mainnet" ? types.Networks.PUBLIC : types.Networks.TESTNET,
      authModal: { showInstallLabel: true, hideUnsupportedWallets: false },
    });
    kitRef.current = StellarWalletsKit;
    return StellarWalletsKit;
  }, []);

  useEffect(() => {
    let saved: { id: string; address: string } | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(STORE) ?? "null");
    } catch {
      saved = null;
    }
    if (saved?.address) setAddress(saved.address);
    setReady(true);
    if (saved?.id) {
      loadKit().then((k) => {
        try {
          k.setWallet(saved!.id);
        } catch {
          /* wallet no longer available */
        }
      });
    }
  }, [loadKit]);

  const connect = useCallback(async () => {
    const k = await loadKit();
    const { address } = await k.authModal();
    setAddress(address);
    try {
      localStorage.setItem(STORE, JSON.stringify({ id: k.selectedModule?.productId, address }));
    } catch {
      /* storage blocked */
    }
  }, [loadKit]);

  const disconnect = useCallback(async () => {
    const k = kitRef.current;
    try {
      await k?.disconnect();
    } catch {
      /* ignore */
    }
    setAddress(null);
    try {
      localStorage.removeItem(STORE);
    } catch {
      /* ignore */
    }
  }, []);

  const sign = useCallback(
    async (xdr: string) => {
      const k = await loadKit();
      const { signedTxXdr } = await k.signTransaction(xdr, { networkPassphrase: NET.passphrase, address: address ?? undefined });
      return signedTxXdr;
    },
    [address, loadKit],
  );

  const value = useMemo(() => ({ address, ready, connect, disconnect, sign }), [address, ready, connect, disconnect, sign]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWallet(): WalletCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useWallet outside WalletProvider");
  return c;
}

export function WalletButton() {
  const { address, ready, connect, disconnect } = useWallet();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  if (!ready) return <button className="btn sm" disabled>Wallet</button>;
  if (!address)
    return (
      <button
        className="btn sm primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await connect();
          } catch {
            /* closed modal */
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? <span className="spin" aria-hidden="true" /> : null}
        Connect wallet
      </button>
    );
  return (
    <div style={{ position: "relative" }}>
      <button className="btn sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="mono">{shortAddr(address)}</span>
      </button>
      {open ? (
        <div className="card" style={{ position: "absolute", right: 0, top: 40, width: 240, padding: 10, zIndex: 40 }} onMouseLeave={() => setOpen(false)}>
          <div className="stack-sm">
            <a className="btn sm ghost" href="/portfolio">Portfolio</a>
            <a className="btn sm ghost" href={`${NET.explorer}/account/${address}`} target="_blank" rel="noreferrer noopener">View on explorer</a>
            <button className="btn sm ghost" onClick={() => navigator.clipboard?.writeText(address)}>Copy address</button>
            <button className="btn sm ghost" onClick={() => { setOpen(false); disconnect(); }}>Disconnect</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
