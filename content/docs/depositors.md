---
title: For depositors
group: Use
order: 3
---
# For depositors

## Two tranches

| | Senior | Junior |
|---|---|---|
| Takes losses | After Junior is exhausted | First |
| Share of premiums and liquidation profit | Pro rata by assets | Weighted ×3 per dollar (launch) |
| Share of base yield | Pro rata | Pro rata |
| Per-address 24h deposit limit | Yes | No |
| Exit rule | Cooldown after deposit | Cooldown, and coverage must stay above minimums |

Shares are not transferable. Each tranche has its own share price, which only goes down when that tranche absorbs a loss.

## Income

Income arrives from three sources, and the app never blends them into one number:

- **Base yield**: interest from supplying idle USDC to Blend.
- **Premiums**: paid by markets that buy commitment lines.
- **Liquidation profit**: the discount captured on each Blend auction fill.

**Mainnet private beta:** no supply adapter is set, so idle USDC stays in the pool and there is no base yield. Enabling Blend supply later takes a 7-day Timelock proposal, after the audit.

For each income event: `fee = gross × fee_bps`, `keeper = gross × keeper_bps` (liquidation profit only), and the rest is split `junior = net × A_j·w / (A_s + A_j·w)`, senior gets the remainder. The parts always add up to the gross amount.

Launch fees: 0% on base yield, 15% on premiums, 10% on liquidation profit plus 10% to the operator.

## Losses

A loss is written off against Junior first. Senior is only touched once Junior's assets reach zero. If a tranche is wiped out, it starts a new epoch so that new depositors are not diluted by worthless old shares.

At launch the only way to realize a loss is an admin write-down of the yield adapter (for example if Blend itself took a loss), which goes through the 48-hour timelock.

## Withdrawals

- Paid from pool cash first, then recalled from the Blend adapter if needed.
- Never blocked by the guardian pause or by the oracle circuit breaker.
- Can fail with `Illiquid` if Blend itself can't return funds at that moment; there is no queue, you simply retry.
- A cooldown (1 hour at launch) applies after each deposit into the same tranche.

## Step by step

1. Connect a Stellar wallet (Varial/Freighter, xBull, Lobstr, Hana, Albedo, Rabet and others; MetaMask on mainnet).
2. Add a USDC trustline if your account doesn't have one.
3. On testnet, use **Get 1,000 test USDC** in the vault panel.
4. Open the Senior or Junior vault, enter an amount, and sign. The app simulates first and shows the contract's own reason if it would refuse.
