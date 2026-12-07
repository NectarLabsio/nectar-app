---
title: Run a keeper
group: Operate
order: 5
---
# Run a keeper

Operators run the open-source [nectar-keeper](https://github.com/NectarLabsio/nectar-keeper). The keeper watches Blend for liquidation auctions on markets a Nectar line serves, simulates `execute`, and submits only when the simulated profit clears your threshold. You never hold depositor funds: the pool lends to the executor and gets everything back in the same transaction.

## What you need

- A Stellar account for the operator, funded with XLM for fees.
- The registry's minimum bond in USDC (1,000 USDC at launch). The bond is refundable after a 7-day unbonding period.
- Docker, or Go 1.25 to build from source.

## Quick start (testnet)

```bash
docker run --rm --env-file keeper.env -p 8080:8080 ghcr.io/nectarlabsio/nectar-keeper:latest
```

`keeper.env` holds settings and a path to your key, never the key in plain text in shared places. The full variable reference, bonding steps and troubleshooting by error code are in the keeper repository's [operator guide](https://github.com/NectarLabsio/nectar-keeper/blob/main/docs/OPERATORS.md).

## Earnings

On every successful execute you receive the operator share of the liquidation profit (10% at launch), paid in USDC in the same transaction. Failed simulations cost nothing; a failed submission costs only the network fee.

## Common refusals

| Code | Meaning | What to do |
|---|---|---|
| #19 OracleUnavailable | The price is stale | Wait for the next oracle update |
| #18 CollateralPaused | The circuit breaker tripped | Wait for the guardian to clear it |
| #27 LineCapExceeded | Amount above the line's caps | Fill a smaller share of the auction |
| #28 OperatorInactive | Not bonded or deactivated | Register and bond, or check your status |
| #29 NotProfitable | The fill would lose money | Wait for the auction to mature |
| #5 Paused | Guardian paused executions | Wait |
