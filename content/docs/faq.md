---
title: FAQ
group: Start
order: 8
---
# FAQ

## Can an operator run off with the money?
No. Operators never receive pool funds. The pool lends to an allow-listed executor contract inside one transaction and checks its own balance before the transaction can complete.

## Can withdrawals be frozen?
Not by the guardian and not by the circuit breaker. A withdrawal can fail only if the pool and the Blend adapter together don't have the cash at that moment (`Illiquid`), or during your post-deposit cooldown.

## Where does the yield come from?
Blend supply interest on idle cash, premiums paid by markets for committed capacity, and the discount on liquidation fills. Each is shown separately. During the mainnet private beta there is no Blend supply: no adapter is set, so idle cash stays in the pool and earns nothing until the adapter is enabled.

## What happens if a liquidation goes wrong?
The transaction reverts and nothing changes. An execution can only complete if the pool ends up with at least as much USDC as it started with.

## Is it audited?
Not yet. See [Security](/docs/security).

## Which wallets work?
Any wallet supported by Stellar Wallets Kit: Varial (Freighter), xBull, Lobstr, Hana, Albedo, Rabet, Klever, OneKey, Bitget and others. MetaMask (Stellar Snap) is available on mainnet.
