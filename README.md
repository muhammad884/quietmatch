# QuietMatch

Confidential deal-interest discovery for OTC trades, built on the Zama Protocol (FHEVM) for BNB Smart Chain testnet.

In a group of 5 wallets, each member privately picks at most one other member, or nobody.
A pair learns it matched only if both picked each other.

Status: smart contract and local tests. Not yet deployed. Local tests use a cleartext mock and check logic only.

## Run tests
    npm install
    forge test

## Encrypted handle permissions
| Handle | Who is allowed | Lifetime |
|---|---|---|
| Submitted input, YES count, validity flag | this contract, transient | the `submit` transaction only |
| Stored choice | this contract only | persistent; no member, creator or third party |
| "false" used for a missing member | this contract, transient | the `computeMatches` transaction only |
| Pair match result | this contract and the two members of the pair | persistent |

Nothing is ever marked publicly decryptable.
If two pairs both have two missing members, their results can share one handle. That value is always false,
which is already known from the public submission status.

## Public information
Member addresses, group creator, deadline, who has submitted, and transaction timing are public.
