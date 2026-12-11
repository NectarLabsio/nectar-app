---
title: Risk disclosures
order: 3
---
# Risk disclosures

Depositing into Nectar can lose money. Read each risk below.

## Smart contract risk
The contracts are unaudited. An audit is in progress. A bug could lead to the loss of some or all deposits. The private beta caps total deposits to limit the damage a bug could do, but caps do not remove the risk.

## Subordination (Junior)
Junior absorbs every loss before Senior. A large enough loss can wipe out the Junior tranche entirely.

## Senior risk
Senior is protected only up to the size of Junior. A loss larger than Junior's assets reaches Senior.

## Counterparty and integration risk
Once Blend supply is enabled, idle cash is supplied to Blend (during the mainnet private beta no supply adapter is set and idle cash stays in the pool). The executors also fill Blend liquidation auctions in every phase. If Blend suffers a loss, bad debt or a freeze, part of the pool's assets may be lost or temporarily unavailable, and the admin may write down the adapter (through the Timelock: 7 days on the mainnet contracts), which is a realized loss.

## Oracle risk
Liquidations depend on Reflector prices. The circuit breaker stops executions when feeds are stale or disagree by more than the limit, but a manipulated or wrong price that stays within the limit could still cause a loss on a fill.

## Liquidity risk
Withdrawals are paid from cash and from Blend. If Blend cannot return funds at that moment, a withdrawal fails with `Illiquid` and must be retried later. There is no withdrawal queue.

## Governance risk
A 3-of-5 multisig controls the Timelock. It can change parameters or upgrade contracts after a 48-hour (parameters) or 7-day (upgrades) delay. If you disagree with a queued change, you can withdraw before it takes effect.

## Stablecoin risk
USDC is issued by Circle and can lose its peg, be frozen, or be clawed back by its issuer.

## Regulatory risk
Laws on digital assets change. A change could restrict access to the interface or affect the protocol.
