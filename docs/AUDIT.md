# Security and privacy review

Contract `0x432fB02B752501E7fa8340cb71127ff3e01F16d4`, BNB Smart Chain testnet, 29 December 2026. This is a self-review, not an independent audit.

## Findings
| Area | Finding | Severity | Action |
|---|---|---|---|
| Contract: proofs, one-choice, replay, group rules | No issue found in this review | NO ISSUE FOUND | Unchanged |
| Contract: handles and ACL | No issue found in this review | NO ISSUE FOUND | Unchanged |
| Group membership | No approval step; four wallets under one person reveal the fifth pick | HIGH (design limit) | Documented and warned. Approval would not stop it |
| Repeated groups | One more person can be tested per group | MEDIUM (design limit) | Documented and warned |
| Deploy workflow | Deployer key was visible to every step, including package install | MEDIUM | Key limited to the deploy step |
| Deploy workflow | Tests did not run before deployment | MEDIUM | `forge test` added before deploy |
| Dependencies | No lockfile; actions pinned by tag | LOW | Open |
| Website | Could be embedded in another site | LOW | Framing headers in `web/vercel.json` |
| Group screen | A failed refresh left old data shown without saying so | LOW | Notice added |
| Address bar | Lost the contract and network checks of the invitation link | LOW | Full link kept |
| Wallet change | Session was dropped without explanation | LOW | Notice added |
| Create group | No confirmation step | LOW | Added |
| Deadline | No maximum | LOW | Documented |

## Static analysis and fuzz tests
Slither 0.11.3, run in GitHub Actions on 29 December 2026 (**Slither** workflow), with dependencies and tests filtered out. 11 results: none High, 5 Medium, 6 Low. The triage below is our own review.

| Detector | Count | Assessment |
|---|---|---|
| `uninitialized-local` (Medium) | 1 | False positive: the `picked` array is filled by the loop before it is read |
| `unused-return` (Medium) | 4 | False positive: the return value of `FHE.allow` / `FHE.allowThis` is not needed here |
| `reentrancy-benign`, `reentrancy-events` (Low) | 3 | Accepted: the calls go to the Zama Protocol contracts set by the library configuration, and the repeat guards (`submittedMask`, `computed`) are written before them |
| `timestamp` (Low) | 3 | Accepted: a validator can shift block time slightly, which only matters right at a deadline |

Fuzz tests (`test/QuietMatch.fuzz.t.sol`): two properties, configured for 200 runs each, compare all ten pair results and their permissions with a plain reference model, including ballots with several YES values. They passed with `forge test` in GitHub Actions. They run on the cleartext FHEVM mock, so they do not test real cryptography.

## Acceptance criteria
| Requirement | Status | Evidence |
|---|---|---|
| Encrypted individual choices | PASS | Testnet: chooser and picked member refused on a stored pick ([`evidence/TESTNET.md`](../evidence/TESTNET.md)) |
| Encrypted one-choice enforcement | PASS | Testnet two-YES case; mock tests for two, three and four |
| Independent pair handles | PASS | Testnet: ten distinct handles, with and without missing members |
| Pair-specific ACL | PASS | On-chain permission reads for all ten pairs; decryption itself sampled |
| Unauthorized decryption denied | PASS (sampled) | Script with throwaway wallets through the relayer, not through the website |
| Missing submission privacy | PASS | Testnet group with three missing members |
| Input proof authorization | PASS | Code review and mock tests. A stolen proof was not tried on testnet |
| Replay protection | PASS | Mock tests for repeat submission and repeat computation |
| Wallet session isolation | PASS (fake wallet) | Screen tests: account, chain and disconnect events end the session, clear the choice and re-check membership. Not tried with a real wallet. Clearing an already decrypted result is not tested |
| Browser storage behavior | NOT TESTED | No inspection in a browser. Source review of the app and of `@zama-fhe/sdk` 3.10.0: decrypted values, permits and the transport key go to the storage the app supplies, which is memory only. `@fhevm/sdk` was not reviewed |
| Member consent | PASS (limitation documented) | Not implemented; see the threat model |
| Repeated-group probing | PASS | Threat model and app warnings. The risk remains |
| Mobile usability | PASS (limited) | Manual use on one Android phone; screen test at 360px on the group screen |
| Frontend error handling | PASS (partly) | Screen tests: rejected connection and transaction, unknown group, wrong invitation, failed refresh, failed decryption. Encryption failure and relayer errors: NOT TESTED |
| Successful decryption screen | NOT TESTED (automated) | Seen manually on the website; the screen tests block the relayer |
| Documentation accuracy | PASS (self-review) | Compared with the code |
| Testnet deployment | PASS | 23 of 23 checks; Sourcify `exact_match`; one manual mutual match on the website |

## Not built
- Dashboard of your groups and invitations, and showing the group creator: both need event-log lookups.
- Lint: no linter is configured.
