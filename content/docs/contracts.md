---
title: Contracts
group: Trust
order: 7
---
# Contracts

Live addresses for the network this site serves are on the [Security](/security) page, each linked to Stellar Expert.

## Verify the code

```bash
git clone https://github.com/NectarLabsio/nectar-contracts && cd nectar-contracts
git checkout audit-freeze-v2
STELLAR_CLI_VERSION=30.0.1 stellar contract build
shasum -a 256 target/wasm32v1-none/release/*.wasm
```

Compare the hashes with `FREEZE-NOTE.md` and with the WASM hash of each deployed contract on Stellar Expert.

## Source

| Contract | Role |
|---|---|
| NectarPool | Tranches, commitment book, execute and settle, waterfall, circuit breaker |
| OperatorRegistry | Bonds, operator status, execution records |
| Timelock | Delayed admin for every contract |
| BlendSupplyAdapter | Supplies idle USDC to Blend |
| BlendLiquidationExecutor | Fills Blend auctions and sells the lot with an oracle-bounded minimum |

Specification: [SPEC.md](https://github.com/NectarLabsio/nectar-contracts/blob/main/docs/SPEC.md) · Invariants: [INVARIANTS.md](https://github.com/NectarLabsio/nectar-contracts/blob/main/docs/INVARIANTS.md) · Threat model: [THREAT_MODEL.md](https://github.com/NectarLabsio/nectar-contracts/blob/main/docs/THREAT_MODEL.md)

## Public API

- `GET /api/state`: full protocol snapshot as JSON (amounts in 7-decimal base units as strings).
- `GET /api/oracle/health`: per-collateral price, age and breaker state; returns 503 when any feed is stale or tripped.
