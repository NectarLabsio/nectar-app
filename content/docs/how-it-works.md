---
title: How it works
group: Start
order: 2
---
# How it works

## One transaction, start to finish

1. A Blend borrower's position becomes unhealthy and a liquidation auction opens on Blend.
2. An operator's keeper sees the auction, checks that a Nectar line serves that market and collateral, and simulates `NectarPool.execute`.
3. If the simulation shows enough profit, the keeper submits `execute(line_id, operator, amount, params)`.
4. Inside that transaction the pool checks, in order: not paused, not re-entered, amount above zero, the line exists, is active and unexpired, its premium is paid up, the amount fits the per-execution and notional caps, the oracle price is fresh and within the circuit breaker's deviation limit, and the operator is bonded and active.
5. The pool lends the USDC to the line's allow-listed executor. The executor fills the Blend auction, receives the collateral, sells it through the router with a minimum output tied to the oracle price, and sends everything back to the pool.
6. The pool measures its own USDC balance. If it is lower than before the call, the whole transaction reverts. Otherwise the difference is profit.
7. Profit is split: the protocol fee and the operator's share come off the top, and the rest goes to Junior and Senior by the waterfall.

If any step fails, nothing happens: no capital moved, no auction filled, no state changed except fees the operator paid.

## Idle capital

Cash that isn't needed is supplied to Blend through the BlendSupplyAdapter to earn base yield. The pool always keeps a cash buffer (20% of deposits at launch) and recalls from the adapter automatically when a withdrawal needs it.

**Mainnet private beta:** no supply adapter is set, so idle USDC stays in the pool and there is no base yield. Enabling Blend supply later takes a 7-day Timelock proposal, after the audit.

## What the pool trusts

Only its own USDC balance. The adapter, the executor and the oracle are modules; their return values are never used for settlement. A module that lies or reverts can make an execution fail, but it can't make the pool book money it didn't receive.
