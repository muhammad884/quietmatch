# QuietMatch

**Confidential deal-interest discovery for OTC trades.** Built on the Zama Protocol (FHEVM), on BNB Smart Chain testnet.

- Live app: https://quietmatch.vercel.app
- Contract address and deployment transaction: [`deployment.json`](deployment.json)
- Threat model: [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md)
- Testnet evidence: [`evidence/TESTNET.md`](evidence/TESTNET.md)

## The problem
In OTC trading, showing interest is itself sensitive. If a desk learns you want to deal and does not want to deal with you, you have leaked your position for nothing.

In a group of 5 wallets, each member privately picks at most one other member, or nobody. A pair learns it matched only if both picked each other. Other members cannot read that result.

## Why public transactions are not enough
Everything written to a public chain can be read. A normal contract would publish every pick. A commit-reveal scheme hides picks only until reveal, then exposes the one-sided ones.

## Why FHE
Fully homomorphic encryption lets the contract compare two picks while both stay encrypted. There is no reveal step for individual choices and no matching server that sees them.

## How it works
1. `createGroup` records 5 unique wallets and a deadline, and returns a public group ID.
2. `submit`: the browser encrypts 4 booleans (one per other member). The contract counts the YES values under encryption. If there are two or more, all four become encrypted false, without reverting.
3. `computeMatches`: after all 5 submit or after the deadline, the contract computes `AND(a picked b, b picked a)` for each of the 10 pairs. A missing submission counts as false.
4. Each member decrypts their own 4 pair results with a wallet signature.

## Who can decrypt what
| Encrypted value | Who is allowed | Lifetime |
|---|---|---|
| Submitted inputs, YES count, validity flag | the contract, transient | the `submit` transaction |
| Stored choice | the contract only | persistent |
| "false" for a missing member | the contract, transient | the `computeMatches` transaction |
| Pair match result | the contract and the two members of the pair | persistent |

Nothing is marked publicly decryptable. The contract has no owner and no upgrade path. If two pairs both have two missing members, their results can share one handle; its value is always false, which the public submission status already shows.

## Decrypted values in the browser
The Zama SDK caches decrypted values in the storage it is given. QuietMatch gives it in-memory storage only, so nothing is written to the device's browser storage. A page reload or account change discards the session.

## What has been verified
- 17 contract tests pass in CI. They use a cleartext mock of FHEVM, so they check logic and permissions, not real cryptography.
- A scripted end-to-end run on BSC testnet passed all 13 checks with real encryption and decryption. See [`evidence/TESTNET.md`](evidence/TESTNET.md) for transaction hashes. It showed:
  - both members of a mutual pair decrypt the match;
  - a third member and an outsider are refused that result;
  - nobody tested, including the chooser, can decrypt a stored choice;
  - two YES picks void that member's choices.
- A manual run through the web app, with wallet signatures, decrypted a mutual match.

- The contract source is verified on Sourcify for chain 97 (`exact_match`).
- 6 frontend tests cover invitation links, the countdown, group status and member status (`npm test --prefix web`).

Not covered: screens and wallet flows have no automated tests. The testnet run checks one group.

## Honest limitations
- Member addresses, group creator, deadline, submission status and transaction timing are public.
- If you picked someone and there is no match, you know they did not pick you.
- A member can test one person per group. New groups with the same people allow more attempts.
- **The creator controls membership. Someone who controls the other 4 wallets in your group can learn your pick.** Only take part in groups where you know who holds each wallet.
- FHE does not hide application metadata, such as IP addresses seen by the host, RPC provider and relayer.
- This is testnet software and has not been audited.

## Run it
Contracts (Foundry and Node.js 22):

    npm install
    forge test

Frontend:

    cd web
    npm install
    npm run dev

Deploy: add a testnet-only `DEPLOYER_PRIVATE_KEY` as a GitHub Actions secret, then run the **Deploy contract** workflow. Never commit a private key.

## Path to mainnet
1. Independent security audit of the contract and frontend.
2. Protection against fake-member groups, such as member consent or verified identities.
3. Production relayer access and RPC, following Zama's mainnet requirements.
4. Real-network tests of every permission rule, and frontend tests.
5. Reproducible, verifiable frontend builds, since users trust the page that encrypts their choice.

## Future uses
Private secondary trades, RWA interest and business partnerships.
