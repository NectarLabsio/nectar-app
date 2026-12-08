// Network configuration. Contract addresses come from nectar-contracts/deployments/<network>.json.
// Mainnet stays `null` until the private-beta deployment is recorded; the app then falls back to testnet
// everywhere except where a page explicitly needs mainnet.

export type NetworkId = "testnet" | "mainnet";

export interface NetworkConfig {
  id: NetworkId;
  label: string;
  passphrase: string;
  rpcUrl: string;
  horizonUrl: string;
  explorer: string;
  contracts: {
    pool: string;
    registry: string;
    timelock: string;
    adapter: string;
    executor: string;
  };
  assets: {
    usdc: string;
    /** Classic asset code:issuer behind the USDC SAC (for trustlines). */
    usdcClassic: { code: string; issuer: string };
    xlm: string;
  };
  oracles: { external: string; dex: string; mock: boolean };
  blendPool: string;
  roles: { adminMultisig: string; adminThreshold: string; guardianMultisig: string; guardianThreshold: string };
  /** Testnet only: the in-app faucet for test USDC. */
  faucet: boolean;
}

export const TESTNET: NetworkConfig = {
  id: "testnet",
  label: "Testnet",
  passphrase: "Test SDF Network ; September 2015",
  rpcUrl: process.env.NEXT_PUBLIC_TESTNET_RPC ?? "https://soroban-testnet.stellar.org",
  horizonUrl: "https://horizon-testnet.stellar.org",
  explorer: "https://stellar.expert/explorer/testnet",
  contracts: {
    pool: "CDWWZE7LC77RFBTRAU3DIIAHTOHTC7R47LEGEVO4KMPSXEFBSRUT6XKK",
    registry: "CB6U4TRNAMODI5NUP2ZMQNIMCA24VC2YT3ROI4ADYERI4QGWIC24U25L",
    timelock: "CBFOI6OV22UNN634NEYX75LLWM6AXRT5SG57G2EFTGDXL66NC26WHG3Y",
    adapter: "CB64W32LTLGB7OX66L4XZYQZITVWBJB6B5ZXEWE5PCMTMHGQXPEYG7K4",
    executor: "CBF2YYIA2RUDCCVL5FTQ5WNMMFRWV7A5UPFRDS7WIUCXYRELJ6O655LP",
  },
  assets: {
    usdc: "CDRSS7TQMBDAQR7COY73LAIQCGZWGCGBHZV5ASVNV7G32PRCDDTYEHKU",
    usdcClassic: { code: "USDC", issuer: "GC4AHXJR7UORTE42SAKBCQ2U6PLWICL2UWZN6AGVZPYTEIYFYYPKNYXD" },
    xlm: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  },
  oracles: {
    external: "CAYM4P6U3IJ56SOFOJLLZ6ZELHUPMKGYELARZPDH6OU362KQMQZDIENG",
    dex: "CBATBFJOTMF6GLMZ7WRMEFKZOKAV7JPWPIUCY7QTLDK2DTLNTKPXQ3EC",
    mock: true,
  },
  blendPool: "CCOF7FHC7L7RCB2SAILUA4RINWHRXXKUA4DCWHI74Z43LUW5QXSP4BMC",
  roles: {
    adminMultisig: "GCP57EDYCCXOJFSIOYDFAQ53LFB7KUQJ2PCSAR5XEG5M3WD5OL3UKTAG",
    adminThreshold: "3-of-5",
    guardianMultisig: "GAOWXOCSY4LQYJGVOUZP32GSPLZVOLCW4P7IGMSZQULO2LNIJDDABUMR",
    guardianThreshold: "2-of-3",
  },
  faucet: true,
};

/** Filled in from deployments/mainnet-beta.json once the private beta is deployed. */
export const MAINNET: NetworkConfig | null = null;

/**
 * The network this deployment serves, fixed at build time by NEXT_PUBLIC_NETWORK so pages can be statically
 * regenerated. testnet.nectarlabs.io is built with NEXT_PUBLIC_NETWORK=testnet; nectarlabs.io serves mainnet once
 * MAINNET is filled in and falls back to testnet until then.
 */
export function currentNetwork(): NetworkConfig {
  if (process.env.NEXT_PUBLIC_NETWORK === "testnet") return TESTNET;
  return MAINNET ?? TESTNET;
}

export const NET = currentNetwork();

export const DECIMALS = 7;
export const UNIT = 10n ** 7n;
