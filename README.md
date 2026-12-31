# QuietMatch

**Confidential OTC matching and settlement.** Built on the Zama Protocol (FHEVM), on BNB Smart Chain testnet.

- Live app: https://quietmatch.vercel.app
- Contract and token addresses: [`settlement.json`](settlement.json)
- Testnet evidence: [`evidence/TESTNET.md`](evidence/TESTNET.md)
- Threat model: [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md)

## The problem
In OTC trading, showing interest is itself sensitive. A desk that learns you want to deal, and does not deal with you, has learned your position for nothing.

## What it does
Five wallets form a group to trade tBTC against tUSD. Each privately picks at most one member, a side, a limit price and an amount. A pair trades only if both picked each other, they take opposite sides, the prices cross and both escrows are complete. The fill is the smaller amount, at the midpoint of the two limits.

## Flow
1. `createGroup`: 5 unique wallets and a deadline at most 7 days away.
2. `submit` (3 wallet confirmations the first time: one per test token, which also allows escrow, then the order): encrypted picks, side, price and amount. The contract computes what each member owes and escrows both tokens, one of them as an encrypted zero, so the side stays hidden.
3. `settle`: after all 5 submit or after the deadline, anyone settles the 10 pairs, 3 per transaction to stay within FHE computation limits.
4. `withdraw`: each member takes back unused funds plus what they bought or earned.

## Who can decrypt what
| Value | Who |
|---|---|
| Picks, side, limit price, amount | the contract only |
| Match flag, fill and trade price of a pair | the two members of the pair |
| Token balance | its owner (and the contract, for its own escrow) |

## What is public
Member addresses, deadline, who submitted, who withdrew, and the timing and sender of every transaction.

## Verification
- **Mock tests** (`forge test`): partial fill at the midpoint, price gap, underfunded buyer, double withdrawal, early withdrawal, the deadline cap, and a fuzz test of final balances against a plain model. A cleartext mock, not real cryptography.
- **Testnet run** (31 December 2026, current contract): real encryption and decryption from faucet to withdrawal. All five members’ final balances were checked, and a third member could not decrypt a fill.
- **Manual run** (30 December 2026): a trade between two wallets on a phone, on an earlier deployment without the combined token step and the 7-day cap.
- **Slither** (31 December 2026): no High findings. The Medium and Low ones (reentrancy around calls to the fixed FHE and token contracts, default-zero locals, ignored `FHE.allow` returns, deadline timestamps) were reviewed by the authors and judged not exploitable with these tokens. `withdraw` does not check the amount the token moved, which must be revisited for other tokens.
- **Screen tests** (31 December 2026): the built app in a browser with a fake wallet and a mocked chain. They do not test real encryption, a successful decryption or a real wallet.
- **Not done:** no independent audit.

## Limitations
- **Someone who controls the other 4 wallets in your group can learn your pick.** Only join groups where you know who holds each wallet.
- A matched pair learns a lot about each other: the midpoint reveals the other limit to within 1, and a partial fill reveals the smaller amount.
- Repeated groups can be used to probe a member’s terms.
- The tokens are our own testnet tokens with an open faucet. They have no value and implement only part of ERC-7984.
- Testnet software. Do not use with real funds.

## Code
- `src/QuietSettle.sol`: matching, escrow and settlement.
- `src/ConfidentialTestToken.sol`: confidential test token.
- `src/QuietMatch.sol`: the earlier matching-only contract.
- `web/`: browser app, no backend or database of our own.

## Run it
    npm install
    forge test
    cd web && npm install && npm run dev

## Path to mainnet
1. Independent audit.
2. Member consent or verified identities against fake-member groups.
3. Audited ERC-7984 tokens in place of the test tokens.
4. A settlement price rule that reveals less about each limit.
