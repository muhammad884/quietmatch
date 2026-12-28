# Privacy review

Status before the CI, deployment and testnet runs of the hardened contract. This is a self-review, not an audit.

| Area | Status | Evidence |
|---|---|---|
| Independent pair handles | NOT TESTED | Fixed in code. Tests written; CI and testnet run pending |
| Input proof validation | PASS (logic tests) | Proof reuse by another member, repeat and non-member submissions are rejected in mock tests; real proofs accepted on testnet |
| One-choice enforcement | PASS (logic tests, old testnet run) | No branch on secret values; two, three and four YES void |
| Pair-specific ACL | NOT TESTED | Full ten-pair matrix written; pending |
| Unauthorized decryption prevention | NOT TESTED | Passed for the previous contract; must be rerun |
| Missing submission handling | NOT TESTED | Changed in this revision; pending |
| SDK cache isolation | PASS (code review only) | `MemoryStorage` for `storage` and `permitStorage`; not tested in a browser |
| Wallet switching | PASS (unit test of the reset rule) | Not tested with a real wallet |
| Repeated-group risk documentation | PASS | README, threat model, app warnings |
| Real testnet verification | NOT TESTED | New deployment required |
| Frontend tests | PASS (pure rules) | Loading, error and success screens: NOT TESTED |
| Lint | NOT APPLICABLE | No linter is configured |
| Documentation accuracy | NOT TESTED | Recheck after the testnet run |
