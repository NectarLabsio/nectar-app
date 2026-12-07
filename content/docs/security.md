---
title: Security
group: Trust
order: 6
---
# Security

## Status

The contracts are **not yet audited**. The audit-scope code is frozen at tag `audit-freeze-v2` and has been submitted to the Stellar Audit Bank. The mainnet private beta runs before the report with tight caps: 20,000 USDC Senior, 5,000 USDC Junior, and a 1,000 USDC per-execution cap. Only deposit what you can afford to lose.

## Roles

- **Admin** of every core contract is the **Timelock**. The Timelock's own admin is a 3-of-5 multisig.
- Standard changes wait **48 hours**; upgrades and admin handovers wait **7 days**. Queued actions are shown on the [Governance](/governance) page.
- The **guardian** (2-of-3 multisig) can pause deposits and executions and recall funds from the adapter. It can never block withdrawals or move funds anywhere but back into the pool.

## Circuit breaker

Each collateral has a deviation limit (5%) between the Reflector external feed and the Stellar DEX feed, and a staleness limit (10 minutes). Anyone can trip the breaker when a condition holds; only the guardian or admin can clear it, and only once prices are healthy again. A tripped breaker stops executions for that collateral and never blocks withdrawals.

## Limits enforced on-chain

Tranche caps, a per-address 24-hour Senior deposit limit, a withdrawal cooldown, per-line and per-execution caps, per-collateral caps, a minimum Junior coverage and ratio, a cash buffer for the adapter, and hard ceilings in code on every fee.

## Reporting a vulnerability

Use [GitHub private security advisories](https://github.com/NectarLabsio/nectar-contracts/security/advisories/new). Please do not open public issues for security problems.
