// Network configuration. Contract addresses come from nectar-contracts/deployments/<network>.json.
// nectarlabs.io builds with NEXT_PUBLIC_NETWORK=mainnet (the private beta); testnet.nectarlabs.io with =testnet.

export type NetworkId = "testnet" | "mainnet";

export interface NetworkConfig {
  id: NetworkId;
  label: string;
  passphrase: string;
  rpcUrl: string;
  horizonUrl: string;
  explorer: string;
  /** pool, registry and timelock always; the rest (adapter, executors, shim) vary by deployment. */
  contracts: { pool: string; registry: string; timelock: string; [name: string]: string };
  /** Display name and frozen WASM sha256 for each entry in `contracts`. */
  wasm: Record<string, { name: string; sha: string }>;
  /** Git tag the deployed code was frozen at. */
  freezeTag: string;
  assets: {
    usdc: string;
    /** Classic asset code:issuer behind the USDC SAC (for trustlines). */
    usdcClassic: { code: string; issuer: string };
    xlm: string;
    /** Other listed collateral (SAC id → symbol). */
    collateral: Record<string, string>;
  };
  oracles: { external: string; dex: string; mock: boolean };
  blendPool: string;
  roles: { adminMultisig: string; adminThreshold: string; guardianMultisig: string; guardianThreshold: string };
  /** Testnet only: the in-app faucet for test USDC. */
  faucet: boolean;
  /** Private beta: the app only offers deposits to invited addresses (server-side list, /api/beta/invited). */
  inviteOnly: boolean;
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
  wasm: {
    pool: { name: "NectarPool", sha: "51b9b60df53acba4413fa7487d36a1e4675100c48d4db8110ca11bac7800fccc" },
    registry: { name: "OperatorRegistry", sha: "30db892ffd12b4a69997b5424fc042611b22d48aab69d90f194eaf3b491ad6c8" },
    timelock: { name: "Timelock", sha: "c4d3f328b335b22a47ae212140a5bdc0a8a24e561c13a04bcd303b0cf6b9c4ec" },
    adapter: { name: "BlendSupplyAdapter", sha: "11ed49d07cd7efa6f1d29456a02eb97071db7b1734dd0e877edf0c38613d5b13" },
    executor: { name: "BlendLiquidationExecutor", sha: "aebde55d88b300c7fcc2b7ff25dcc22445f375d1c6f16b23510b9bbf232d3e9a" },
  },
  freezeTag: "audit-freeze-v2",
  assets: {
    usdc: "CDRSS7TQMBDAQR7COY73LAIQCGZWGCGBHZV5ASVNV7G32PRCDDTYEHKU",
    usdcClassic: { code: "USDC", issuer: "GC4AHXJR7UORTE42SAKBCQ2U6PLWICL2UWZN6AGVZPYTEIYFYYPKNYXD" },
    xlm: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
    collateral: {},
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
  inviteOnly: false,
};

const EXECUTOR_V21 = "f28da8eeebea8d309d01cd59fa6af9d43bd094bad2d11f85ed743a6fe998a1ca";

/** From nectar-contracts deployments/mainnet-beta.json (private beta, audit-freeze-v2.1). */
export const MAINNET: NetworkConfig | null = {
  id: "mainnet",
  label: "Mainnet",
  passphrase: "Public Global Stellar Network ; September 2015",
  rpcUrl: process.env.NEXT_PUBLIC_MAINNET_RPC ?? "https://rpc.lightsail.network",
  horizonUrl: "https://horizon.stellar.org",
  explorer: "https://stellar.expert/explorer/public",
  contracts: {
    pool: "CAQZFRQIYEZBKNGU5JPZPEW4XQYUPS7BXNFRW4MRYOHATXSPDO3B2LXU",
    registry: "CAUCAP53K2TLW3ETD3TFSCXSIYMU2RA6MUEAMCUQOPF2DZKYFBS24WBW",
    timelock: "CCCBPBV7R2FQHDEFLQNXYX3VPTEET7IB524VMBMT2PAOVFVCZYNXQHGK",
    executor_blend_xlm: "CB46JDFLBEQNCLRPMPZGQ7RHZQ52IDQEJJMFVQZ6QGLT5UXMLX64ICXU",
    executor_blnt_xlm: "CDFKIMVA567HUE4T44RIV3YZTVCQR5WA3X3VWEPWEBQVPA66UZGCMGFX",
    executor_blnt_eurc: "CBB4M7OT35GMABLDVLFECS6BPG36WMRHXCF4GFFHHMNGF7IWXQK4QZHB",
    shim: "CA5U4OSZDQDSO2OCMGL3BC4WZ6V5PFFAVTX67MMTEYMMQRVGPLEAZB2G",
  },
  wasm: {
    pool: { name: "NectarPool", sha: "51b9b60df53acba4413fa7487d36a1e4675100c48d4db8110ca11bac7800fccc" },
    registry: { name: "OperatorRegistry", sha: "30db892ffd12b4a69997b5424fc042611b22d48aab69d90f194eaf3b491ad6c8" },
    timelock: { name: "Timelock", sha: "553172a83ab8b1304666683be96257fb37817a0a778335cb0f7503cd13534dd1" },
    executor_blend_xlm: { name: "Executor · Blend Fixed V2 / XLM", sha: EXECUTOR_V21 },
    executor_blnt_xlm: { name: "Executor · BLNT Fixed / XLM", sha: EXECUTOR_V21 },
    executor_blnt_eurc: { name: "Executor · BLNT Fixed / EURC", sha: EXECUTOR_V21 },
    shim: { name: "AquariusRouterShim (pinned, not audited)", sha: "58290dc1c1aa7611404c50d651af1571d2c4383494d0992a7e28519b3670c1fb" },
  },
  freezeTag: "audit-freeze-v2.1",
  assets: {
    usdc: "CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75",
    usdcClassic: { code: "USDC", issuer: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN" },
    xlm: "CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA",
    collateral: { CDTKPWPLOURQA2SGTKTUQOWRCBZEORB4BWBOMJ3D3ZTQQSGE5F6JBQLV: "EURC" },
  },
  oracles: {
    external: "CAFJZQWSED6YAWZU3GWRTOCNPPCGBN32L7QV43XX5LZLFTK6JLN34DLN",
    dex: "CALI2BYU2JE6WVRUFYTS6MSBNEHGJ35P4AVCZYF3B6QOE3QKOB2PLE6M",
    mock: false,
  },
  blendPool: "CAJJZSGMMM3PD7N33TAPHGBUGTB43OC73HVIK2L2G6BNGGGYOSSYBXBD",
  roles: {
    adminMultisig: "GDBJHR3OUCROC5PWVBMBFWBMK2HUKYEJKIPKJUCCAE5NETHDDYSEWS5L",
    adminThreshold: "3-of-5",
    guardianMultisig: "GA4QTSUJL7ZEMFXRNZHAZ6ZIY744Z723YSDMZXJOCWLEH2N3QWVN7ZXJ",
    guardianThreshold: "2-of-3",
  },
  faucet: false,
  inviteOnly: true,
};

/** Symbol for a collateral SAC id on this network. */
export function collateralSymbol(net: NetworkConfig, asset: string): string {
  return asset === net.assets.xlm ? "XLM" : net.assets.collateral[asset] ?? asset.slice(0, 4);
}

/**
 * The network this deployment serves, fixed at build time by NEXT_PUBLIC_NETWORK so pages can be statically
 * regenerated. testnet.nectarlabs.io is built with NEXT_PUBLIC_NETWORK=testnet; nectarlabs.io serves mainnet once
 * built with NEXT_PUBLIC_NETWORK=mainnet (or unset).
 */
export function currentNetwork(): NetworkConfig {
  if (process.env.NEXT_PUBLIC_NETWORK === "testnet") return TESTNET;
  return MAINNET ?? TESTNET;
}

export const NET = currentNetwork();

export const DECIMALS = 7;
export const UNIT = 10n ** 7n;
