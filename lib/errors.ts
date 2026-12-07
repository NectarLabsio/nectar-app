// NectarPool error codes (contracts/nectar-pool/src/errors.rs) with user-facing explanations.
import { contractErrorCode } from "./format.ts";

export const POOL_ERRORS: Record<number, { name: string; user: string }> = {
  1: { name: "InvalidConfig", user: "The pool configuration rejected this call." },
  2: { name: "InvalidAmount", user: "Enter an amount greater than zero." },
  3: { name: "ZeroShares", user: "The amount is too small to mint a share." },
  4: { name: "MathOverflow", user: "The amount is too large." },
  5: { name: "Paused", user: "Deposits are paused by the guardian. Withdrawals stay open." },
  6: { name: "TrancheCapExceeded", user: "This deposit would take the tranche over its cap." },
  7: { name: "DailyLimitExceeded", user: "This address has reached its 24-hour senior deposit limit." },
  8: { name: "InsufficientJuniorCover", user: "Senior deposits need more junior cover first (minimum junior ratio)." },
  9: { name: "CooldownActive", user: "You deposited recently. Withdrawals open after the cooldown." },
  10: { name: "InsufficientShares", user: "You don't hold that many shares." },
  11: { name: "Illiquid", user: "Not enough cash in the pool right now. Funds are recalled from the adapter automatically; try a smaller amount or retry shortly." },
  12: { name: "JuniorCoverageBreached", user: "This junior withdrawal would take coverage below the minimum." },
  13: { name: "NoSeniorDepositors", user: "There are no senior depositors." },
  14: { name: "NothingToClaim", user: "Nothing to claim." },
  15: { name: "NotConfigured", user: "This part of the pool isn't configured yet." },
  16: { name: "ConditionNotMet", user: "The breaker condition isn't met." },
  17: { name: "NoDexFeed", user: "No DEX price feed for this collateral." },
  18: { name: "CollateralPaused", user: "The circuit breaker has paused this collateral." },
  19: { name: "OracleUnavailable", user: "The oracle price is stale or unavailable." },
  20: { name: "Unauthorized", user: "This address isn't allowed to do that." },
  21: { name: "ModeNotSupported", user: "Hold mode isn't enabled." },
  22: { name: "LineNotFound", user: "No such commitment line." },
  23: { name: "CapacityExceeded", user: "Committed notional would exceed pool capacity." },
  24: { name: "Reentrant", user: "Reentrant call refused." },
  25: { name: "LineInactive", user: "The line is inactive or expired." },
  26: { name: "PremiumExhausted", user: "The line's prepaid premium has run out." },
  27: { name: "LineCapExceeded", user: "Over the line's cap." },
  28: { name: "OperatorInactive", user: "The operator is not bonded and active." },
  29: { name: "NotProfitable", user: "The execution would not return principal plus profit." },
  30: { name: "AdapterInUse", user: "The adapter still holds funds." },
  31: { name: "BufferBreached", user: "The pool must keep its cash buffer." },
};

/** Stellar Asset Contract (USDC) error codes. */
export const TOKEN_ERRORS: Record<number, string> = {
  4: "The token refused authorization.",
  6: "The account doesn't exist.",
  8: "Negative amount.",
  10: "Insufficient USDC balance for this amount.",
  11: "Your USDC trustline is not authorized by the issuer.",
  12: "The amount overflows the token's limits.",
  13: "Your account has no USDC trustline. Add one first.",
};

/**
 * Explain an error for users. `ids` names the pool and the USDC token so a code is read against the contract that
 * raised it (token #10/#13 differ from pool #10/#13). Without an origin, pool codes are assumed.
 */
export function explainError(e: unknown, ids: { pool?: string; usdc?: string } = {}): string {
  const msg = e instanceof Error ? e.message : String(e);
  const origin = /@(C[A-Z0-9]{55})/.exec(msg)?.[1];
  const tcode = contractErrorCode(msg);
  if (origin && tcode !== null && origin === ids.usdc) return `${TOKEN_ERRORS[tcode] ?? `Token error #${tcode}.`} (USDC, #${tcode})`;
  if (/User declined|rejected|denied/i.test(msg)) return "You declined the request in your wallet.";
  if (/trustline|op_no_trust|TrustLineMissing/i.test(msg)) return "Your account has no USDC trustline. Add one first.";
  if (/balance|insufficient|op_underfunded|#10\b/i.test(msg) && !/Contract, #/.test(msg)) return "Insufficient balance for this amount plus fees.";
  const code = tcode;
  if (code !== null && origin && ids.pool && origin !== ids.pool) return `Contract ${origin.slice(0, 6)}… refused the call (#${code}).`;
  if (code !== null) {
    const e = POOL_ERRORS[code];
    return e ? `${e.user} (${e.name}, #${code})` : `Contract error #${code}.`;
  }
  return msg.length > 220 ? msg.slice(0, 220) + "…" : msg;
}
