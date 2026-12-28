# Threat model

## Trust assumptions
QuietMatch relies on the Zama Protocol (coprocessor, key management service, relayer) working as documented, on the user's device and wallet, and on the served frontend being the published code.

| Threat | Protected | Not protected |
|---|---|---|
| Outside observer | Picks and match results stay encrypted | Members, who submitted, timing, gas paid |
| Curious member | Cannot decrypt others' picks or other pairs' results | A missing match tells them their own pick did not pick them |
| Dishonest member | Cannot submit twice, edit, reuse another member's ciphertext, or gain by picking several people | Can choose not to submit; can submit last (without seeing any pick) |
| Malicious creator | Gets no decryption rights from creating a group | Chooses members. With 4 wallets under their control, they learn the 5th member's pick |
| Repeated groups with the same people | Each group is separate | One more person can be tested per group |
| Multiple YES | All of that member's picks become false, silently | The member is not told |
| Missing members | Counted as false | Their absence is public |
| Decrypting another pair's result | Blocked by on-chain access control | Depends on the Zama Protocol enforcing it |
| Transaction metadata | Calldata holds ciphertext only | Sender, time, contract and function are public |
| Network observers and services | No plaintext pick is sent | Host, RPC and relayer can see IP addresses and requests |
| Compromised website or device | Nothing is stored in browser storage | Altered code or malware can read a pick before encryption |

## Permission lifecycle
| Value | How it is permitted | How long |
|---|---|---|
| Inputs, YES count, validity flag, random and false operands | Transient permission to this contract, given by the protocol | Cleared when the transaction ends (transient storage) |
| Stored choices | `FHE.allowThis` | Persistent. There is no revoke |
| Pair results | `FHE.allowThis` and `FHE.allow` for both members | Persistent. There is no revoke |
| User decryption | A wallet-signed permit, plus both the user and the contract being allowed | Until the permit expires; the app keeps it in memory only |

Under account abstraction, bundled operations share one transaction, so transient permissions can outlive a single operation. QuietMatch grants transient permissions to itself only.

## Input proofs
A proof is bound to the contract and the sender, not to a group. Another wallet cannot reuse it. A member can reuse their own ciphertext in another group, which affects only their own pick.

## Result handles
Each pair result has its own handle. Results for pairs with a missing member use a random operand, so they cannot share a handle with another pair.

## What access control cannot stop
- A pair member knows their result and may tell anyone. Zama's ACL also lets an allowed account grant others access to that handle.
- Zama's user-decryption delegation lets a member delegate their own access.
- Repeated groups with the same people let someone test one more person each time. Only join groups whose members you trust.
