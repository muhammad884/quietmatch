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
| Wallet session isolation | NOT TESTED | Only the reset rule has a unit test; screens with a real wallet switch are untested |
| Browser storage behavior | NOT TESTED | Code review only: the app uses in-memory SDK storage |
| Member consent | PASS (limitation documented) | Not implemented; see the threat model |
| Repeated-group probing | PASS | Threat model and app warnings. The risk remains |
| Mobile usability | PASS (limited) | Manual use on one Android phone |
| Documentation accuracy | PASS (self-review) | Compared with the code |
| Testnet deployment | PASS | 23 of 23 checks; Sourcify `exact_match`; one manual mutual match on the website |

## Not built
- Dashboard of your groups and invitations, and showing the group creator: both need event-log lookups.
- Automated screen and wallet tests.
- Lint: no linter is configured.
