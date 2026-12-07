---
title: Commitment lines
group: Use
order: 4
---
# Commitment lines

A line commits part of the pool's capacity to one lending market and one collateral asset.

| Term | Meaning |
|---|---|
| Market | The lending pool whose liquidations the line serves (a Blend pool) |
| Collateral | The asset the executor receives and sells |
| Executor | The allow-listed contract that performs the fill |
| Notional cap | The most that can be in flight on this line |
| Per-execution cap | The most a single execute can draw |
| Discount floor | The minimum discount versus the oracle the executor must capture |
| Premium | Yearly rate the payer prefunds; 0 for the house line |
| Expiry | After this, anyone can close the line |

## Capacity rules

Creating or growing a line must keep:

- total committed notional ≤ capacity (100% of deposits at launch),
- committed notional per collateral ≤ that collateral's cap,
- Junior assets ≥ minimum coverage (10%) of total committed notional.

## Premiums

The payer calls `fund_premium`. Premium streams per second into the income waterfall. When prepaid premium runs out the line keeps working for a grace period (1 day at launch), then stops until it is topped up. Closing a line refunds unearned premium to the payer.

## The house line

The house line serves the main Blend pool at no premium. On mainnet it is created through the Timelock after deposits are large enough to cover it.

## Getting a line

Lines are created by the Timelock (48-hour delay), so terms are public before they take effect. Markets and issuers interested in committed liquidity can open a discussion on [GitHub](https://github.com/NectarLabsio).
