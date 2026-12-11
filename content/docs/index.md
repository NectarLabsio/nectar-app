---
title: Overview
group: Start
order: 1
---
# Nectar

Nectar is a USDC liquidity pool on Stellar that commits liquidation capacity to lending markets such as Blend. Depositors choose a tranche. Bonded operators use the pool's capital to fill liquidation auctions, and every fill settles in one atomic transaction that returns principal plus profit to the pool.

## Why it exists

Lending markets are only as safe as their liquidations. When collateral falls fast, liquidators need cash at exactly that moment, and on thin markets they often don't have it. The result is bad debt that lenders absorb. Nectar keeps a standing, pre-committed pool of USDC for those moments and pays depositors for providing it.

## The three actors

- **Depositors** put USDC into the Senior or Junior tranche and earn premiums and liquidation profit, plus base yield from Blend supply once it is enabled (it is off during the mainnet beta).
- **Markets and issuers** buy commitment lines: guaranteed liquidation capacity for their collateral, paid for with a prefunded premium. The house line serves Blend at no premium.
- **Operators** run the open-source keeper, post a refundable bond, and earn a share of the profit on every liquidation they execute. They never hold depositor funds.

## Where to go next

- [How it works](/docs/how-it-works): the execute flow, step by step.
- [For depositors](/docs/depositors): tranches, income, losses, limits.
- [Commitment lines](/docs/lines): how markets buy capacity.
- [Run a keeper](/docs/operators): become an operator.
- [Security](/docs/security): roles, timelock, circuit breaker, audit status.
- [Contracts](/docs/contracts): addresses and how to verify them.
