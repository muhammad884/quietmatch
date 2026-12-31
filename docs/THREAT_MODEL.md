# Threat model (QuietSettle)

## Trusted
The Zama Protocol (coprocessors and key management), BNB Smart Chain, the user’s wallet and device, and the web page that encrypts the order.

## Adversaries
| Adversary | Learns | Does not learn |
|---|---|---|
| Outside observer | members, submissions, withdrawals, timing | picks, side, price, amount, who matched, balances |
| Member who did not match you | that you took part | your terms or trades |
| Your matched counterparty | your pick, side, limit (within 1) and, on a partial fill, possibly your amount | your other balances |
| Owner of the other 4 wallets | your pick, and your terms if one of them matches you | — |

## Design choices
- Both tokens are escrowed by every submitter, so deposits do not show the side.
- Every submitted pair runs the same operations, so settlement does not show who matched.
- No branch or revert depends on an encrypted value.
- Permissions on match flag, fill and price go to the pair only.

## Funds
- An insufficient balance moves nothing and the member cannot trade.
- A deadline is at most 7 days away, which limits how long a missing member can delay others’ funds.
- Anyone can settle after the deadline, so funds do not depend on one member acting. Someone must pay the gas.
- Withdrawal is allowed once, only after all 10 pairs are settled.
- The contract has no owner and no upgrade path, so a bug cannot be patched in place.

## Open risks
Unaudited code, fake-member groups, probing through repeated groups, and network metadata seen by the host, RPC and relayer.
