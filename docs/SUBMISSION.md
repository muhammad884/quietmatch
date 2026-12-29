# QuietMatch: summary for judges

**One line:** five wallets each pick a counterparty in private, and a pair learns of a match only if both picked each other.

## Architecture
1. The browser encrypts four yes/no values for the other members.
2. The contract checks under encryption that at most one is yes.
3. It computes the ten pair results while they stay encrypted.
4. Only the two members of a pair can decrypt that pair's result.

No backend or database of our own, no token, no payments. Built on the Zama Protocol on BNB Smart Chain testnet.

## Testnet evidence
- Contract `0x432fB02B752501E7fa8340cb71127ff3e01F16d4`, source verified on Sourcify (`exact_match`).
- Scripted run of 28 December 2026: 23 of 23 checks, with transaction links in [`evidence/TESTNET.md`](../evidence/TESTNET.md).

## Privacy in brief
| Private | Public |
|---|---|
| Who each member picked | Member addresses, creator, deadline |
| Pair results, from anyone outside the pair | Who submitted, and when |

## Known limitations
- One person holding four of the wallets can learn the fifth member's pick.
- Repeated groups with the same people allow one more test each.
- Network services can see IP addresses and requests.
- Testnet only and not audited.

## Demo
See [`VIDEO_SCRIPT.md`](VIDEO_SCRIPT.md).
