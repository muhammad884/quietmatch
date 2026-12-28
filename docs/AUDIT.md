# Privacy review

Contract `0x432fB02B752501E7fa8340cb71127ff3e01F16d4`, BNB Smart Chain testnet, 28 December 2026. This is a self-review, not an independent audit.

| Area | Status | Evidence |
|---|---|---|
| Independent pair handles | PASS | Testnet: ten distinct handles with all members submitted and with three missing ([`evidence/TESTNET.md`](../evidence/TESTNET.md)); logic tests |
| Input proof validation | PASS | Logic tests reject proof reuse by another wallet, repeat and non-member submissions; real proofs accepted on testnet |
| One-choice enforcement | PASS | Logic tests for two, three and four YES; testnet check for two YES |
| Pair-specific ACL | PASS | On-chain permission reads for all ten pairs against five members and an outsider, two groups |
| Unauthorized decryption prevention | PASS | Sampled refusals through the relayer on testnet: third member, outsider, chooser, picked member, missing pair |
| Missing submission handling | PASS | Testnet group with three missing members; logic tests |
| SDK cache isolation | PASS (code review only) | `MemoryStorage` for `storage` and `permitStorage`. Not tested in a browser; library caches not audited |
| Wallet switching | PASS (unit test only) | The reset rule is tested with a fake wallet, not a real one |
| Repeated-group risk documentation | PASS | README, threat model, app warnings. The risk itself remains |
| Real testnet verification | PASS | 23 of 23 checks ([`evidence/TESTNET.md`](../evidence/TESTNET.md)) |
| Source verification (new contract) | PASS | Sourcify `exact_match`, deploy workflow log, 28 Dec 2026 |
| Frontend tests | PASS (rules only) | 12 tests, typecheck and build in CI. Loading, error and success screens: NOT TESTED |
| Lint | NOT APPLICABLE | No linter is configured |
| Documentation accuracy | PASS (self-review) | README and threat model compared with the code and testnet run |

## Remaining weaknesses
- Whoever controls the other four wallets in a group can learn the fifth member's pick.
- Repeated groups with the same people allow one more test each.
- Addresses, submission status, timing and network metadata are public.
- A pair member can share their own result.
- The served frontend and the Zama Protocol must be trusted. Unaudited, testnet only.
