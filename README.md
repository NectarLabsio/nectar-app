# nectar-app

The Nectar web app: [nectarlabs.io](https://nectarlabs.io) and [testnet.nectarlabs.io](https://testnet.nectarlabs.io). Next.js 16 (App Router), React 19, `@stellar/stellar-sdk` 17 and Stellar Wallets Kit 2.8.

## What's here

| Route | Purpose |
|---|---|
| `/` | Vaults overview: deposits, instantly withdrawable liquidity, commitments, coverage, breaker and governance state |
| `/vault/senior`, `/vault/junior` | Vault detail with allocation, performance by source, risk, activity, and the deposit/withdraw panel |
| `/lines`, `/lines/[id]` | Commitment lines and collateral exposure |
| `/operators`, `/operators/[addr]` | Bonded keepers from the OperatorRegistry |
| `/risk` | Coverage, buffer, oracle freshness and circuit breaker, limits, losses |
| `/security` | Roles, timelock coverage table, contract addresses and WASM hashes |
| `/governance` | Queued Timelock actions with countdowns |
| `/portfolio` | The connected wallet's positions |
| `/analytics` | Lifetime totals and recent daily flows |
| `/about`, `/docs/*`, `/legal/*`, `/status` | Landing page, documentation, legal pages, status |
| `GET /api/state` | Full protocol snapshot as JSON |
| `GET /api/oracle/health` | Per-collateral oracle health; 503 when stale or tripped |
| `POST /api/faucet` | Testnet only: 1,000 test USDC per address per 24h |

All figures are read from the contracts through Soroban RPC simulation (`lib/chain.ts`, `lib/state.ts`); contract specs are fetched from the chain, so there are no generated bindings to drift. Pages are statically regenerated every 30–60 seconds. Writes are built and simulated in the browser (`lib/tx.ts`); the wallet only signs. The app simulates every action before asking for a signature and shows the contract's own refusal, attributed to the contract that raised it (the USDC token's error codes overlap the pool's).

## Develop

```bash
pnpm install
cp .env.example .env.local
pnpm dev            # http://localhost:3200
pnpm typecheck && pnpm test && pnpm build
pnpm start & npx playwright test                                   # smoke suite, desktop + phone
APP=http://localhost:3200 node --experimental-strip-types scripts/e2e-write.ts   # live testnet write path
```

`scripts/e2e-write.ts` drives the app's real write code with a throwaway testnet account: trustline, faucet, preflight refusals, senior and junior deposits, and cooldown refusal.

## Networks

`lib/networks.ts` holds the contract addresses per network. `NEXT_PUBLIC_NETWORK=testnet` pins a deployment to testnet. `MAINNET` is filled in from `nectar-contracts/deployments/mainnet-beta.json` when the private beta is deployed. MetaMask (Stellar Snap) is offered on mainnet only.

## License

MIT
