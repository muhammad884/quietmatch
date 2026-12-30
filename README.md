# QuietMatch

**Confidential deal-interest discovery for OTC trades.** Built on the Zama Protocol (FHEVM), on BNB Smart Chain testnet.

- Live app: https://quietmatch.vercel.app
- Contract address and deployment transaction: [`deployment.json`](deployment.json)
- Testnet contract: [`0x78F05c38091697AfDd395Ac71afd1b6A7f26f8f`](https://testnet.bscscan.com/address/0x78F05c38091697AfDd395Ac71afd1b6A7f26f8f)
- Threat model: [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md)
- Testnet evidence: [`evidence/TESTNET.md`](evidence/TESTNET.md)

## The problem
In OTC trading, showing interest is itself sensitive. If a desk learns you want to deal and does not want to deal with you, you have leaked your position for nothing.

In a group of 5 wallets trading one public asset, each member privately picks at most one other member, or nobody, with a side (buy or sell) and a limit price. A pair matches only if both picked each other, they take opposite sides, and the buyer’s maximum is at least the seller’s minimum. Other members cannot read that result.

## Why public transactions are not enough
Everything written to a public chain can be read. A normal contract would publish every pick. A commit-reveal scheme hides picks only until reveal, then exposes the one-sided ones.

## Why FHE
Fully homomorphic encryption lets the contract compare two picks while both stay encrypted. There is no reveal step for individual choices and no matching server that sees them.

## How it works
1. `createGroup` records 5 unique wallets, a deadline and a public asset label, and returns a public group ID.
2. `submit`: the browser encrypts 4 booleans (one per other member), the side and a whole-number limit price. If two or more booleans are YES, all four become encrypted false, without reverting.
3. `computeMatches`: after all 5 submit or after the deadline, the contract checks each of the 10 pairs under encryption: mutual pick, opposite sides, and seller’s minimum ≤ buyer’s maximum. A missing submission counts as false.
4. Each member decrypts their own 4 pair results with a wallet signature.

## Who can decrypt what
| Encrypted value | Who is allowed | Lifetime |
|---|---|---|
| Submitted inputs, YES count, validity flag, helper values | the contract, transient | cleared when the transaction ends |
| Stored choice, side and price | the contract only | persistent |
| Pair match result | the contract and the two members of the pair | persistent |

The contract marks nothing publicly decryptable. It has no owner and no upgrade path. Every pair result has its own handle, including pairs with missing members, which are encrypted false. A pair member already knows their result and could choose to share it. Details: [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md).

## Decrypted values in the browser
The app gives the Zama SDK in-memory storage for permits, transport keys and decrypted values, and the app code writes nothing to browser storage. A page reload or wallet change discards the session. The source of `@zama-fhe/sdk` 3.10.0 shows it uses the storage the app supplies. We have not reviewed the lower-level `@fhevm/sdk`, or inspected storage in a real browser.

## What has been verified
- **Logic tests** (`forge test`): a cleartext mock of FHEVM. They check rules and permissions, not real cryptography.
- **Fuzz tests** (`test/QuietMatch.fuzz.t.sol`): randomised ballots checked against a reference model, on the same mock.
- **Static analysis** (**Slither** workflow): no High findings; the Medium and Low findings are reviewed in [`docs/AUDIT.md`](docs/AUDIT.md). This is not an independent audit.
- **Testnet run** ([`evidence/TESTNET.md`](evidence/TESTNET.md)): real encryption, decryption and on-chain permissions. The run of 30 December 2026 on `0x78F05c38091697AfDd395Ac71afd1b6A7f26f8f` passed, including a price gap that must not match, distinct result handles and pair-only permissions for all ten pairs, with and without missing submissions.
- **Frontend rule tests** (`npm test --prefix web`): pure functions only.
- **Screen tests** (`web/ui`, **Website screen tests** workflow): the built app in a browser with a fake wallet and a mocked chain. They were written for the earlier version without side and price and have not yet been updated.

## Honest limitations
- Member addresses, group creator, deadline, submission status and transaction timing are public.
- If there is no match, you cannot tell whether the pick was not mutual or the side or price did not fit. A match tells you the other side’s limit is compatible with yours.
- Repeated groups can be used to probe a counterparty’s price limit.
- The app matches interest only. It does not agree a trade price or settle the trade.
- A member can test one person per group. New groups with the same people allow more attempts.
- **The creator controls membership. Someone who controls the other 4 wallets in your group can learn your pick.** Only take part in groups where you know who holds each wallet.
- Anyone can list your address in a group. There is no approval step; not submitting is how you decline.
- FHE does not hide application metadata, such as IP addresses seen by the host, RPC provider and relayer.
- This is testnet software and has not been audited.

## Architecture
- **Contract** (`src/QuietMatch.sol`): group rules, encrypted one-choice check, ten encrypted pair results and their access list.
- **Browser app** (`web/`): encrypts the choice with the Zama SDK, sends the transaction through the wallet, decrypts after a wallet signature. No backend or database of our own.
- **Zama Protocol**: performs the encrypted computation and authorises decryption through its relayer.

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
