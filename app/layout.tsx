import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@/styles/fonts.css";
import "@/styles/tokens.css";
import "@/styles/app.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { WalletProvider } from "@/components/wallet";
import { NET } from "@/lib/networks";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://nectarlabs.io"),
  title: { default: "Nectar · Committed liquidity for Stellar lending", template: "%s · Nectar" },
  description:
    "Nectar pools USDC into senior and junior tranches that commit liquidation capacity to Stellar lending markets. Bonded operators settle liquidations atomically; depositors earn base yield, premiums and liquidation profit.",
  icons: { icon: "/brand/mark-flat-96.png" },
  openGraph: { siteName: "Nectar", type: "website" },
};

export const viewport: Viewport = { themeColor: "#0d0f12", width: "device-width", initialScale: 1, viewportFit: "cover" };

const themeInit = `try{var t=localStorage.getItem("nectar.theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <WalletProvider>
          {NET.id === "testnet" ? (
            <div className="banner">
              <div className="wrap">
                <b>Testnet</b>
                <span>Test assets only, no real value. Mainnet private beta is invite-only while the audit runs.</span>
              </div>
            </div>
          ) : (
            <div className="banner">
              <div className="wrap">
                <b>Private beta</b>
                <span>Unaudited contracts with tight deposit caps. Only deposit what you can afford to lose.</span>
              </div>
            </div>
          )}
          <Nav />
          <main>
            <div className="wrap">{children}</div>
          </main>
          <Footer />
        </WalletProvider>
      </body>
    </html>
  );
}
