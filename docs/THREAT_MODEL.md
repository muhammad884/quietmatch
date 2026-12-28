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
