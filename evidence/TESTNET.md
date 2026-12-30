# BSC testnet end-to-end evidence

Run: 2026-12-30T11:00:56.726Z. Contract: `0x78F05c38091697AfDd395Ac71afd1b6A7f26f8f0`. Group: 1, 2 and 3. Result: **PASSED**.

Real network run with throwaway wallets. Group A picks: 0↔1, 2→0, 3→4, 4→0 and 3 (two picks, so both void). Group B: only 0↔1 submit. Group C: 0↔1 with a price gap.
Decryption checks go through the Zama relayer. ACL checks are on-chain reads. Neither is a security audit.

## Checks
- ✅ member 0 decrypts pair (0,1): mutual match
- ✅ member 1 decrypts pair (0,1): mutual match
- ✅ one-sided pick (0,2) is not a match
- ✅ two YES voids member 4: pair (3,4) is not a match
- ✅ third member cannot decrypt pair (0,1)
- ✅ outsider cannot decrypt pair (0,1)
- ✅ stored choice handle found
- ✅ ACL: the chooser has no permission on the stored choice
- ✅ ACL: the contract has permission on the stored choice
- ✅ chooser cannot decrypt the stored choice
- ✅ picked member cannot decrypt the stored choice
- ✅ stored choice is not publicly decryptable
- ✅ match result is not publicly decryptable
- ✅ group A: ten distinct result handles
- ✅ group A: ACL allows each result to its own pair and the contract only
- ✅ group A: no result is publicly decryptable
- ✅ group B: ten distinct result handles
- ✅ group B: ACL allows each result to its own pair and the contract only
- ✅ group B: no result is publicly decryptable
- ✅ group B: member 0 decrypts the mutual match
- ✅ group B: a pair with two missing members decrypts to no match
- ✅ group B: member 4 cannot decrypt the missing pair (2,3)
- ✅ group B: member 0 cannot decrypt the missing pair (2,3)
- ✅ group C: mutual pick with a price gap is not a match

## Transactions
| Step | Transaction | Gas used |
|---|---|---|
| fund member 0 | [0xe58095f3…](https://testnet.bscscan.com/tx/0xe58095f3bdbe29efd19d1c27a69f95403151e89028e4a32f58fa96b934710c4e) | 21000 |
| fund member 1 | [0x5f307f84…](https://testnet.bscscan.com/tx/0x5f307f847393bb5fd99ac54174707dc2809871fd7513ec62a6cdbdf261dae078) | 21000 |
| fund member 2 | [0xa40e490a…](https://testnet.bscscan.com/tx/0xa40e490a60f32b52457c0be3fdee92fe9ddee89008ebbd25282b7101fb3096d2) | 21000 |
| fund member 3 | [0x2c59a2e6…](https://testnet.bscscan.com/tx/0x2c59a2e6b5e09e59de6aee563cf2eded983e7336fe09c15fe82efd0eb27c5477) | 21000 |
| fund member 4 | [0x03099d3d…](https://testnet.bscscan.com/tx/0x03099d3db1fbe9d46798479e871d0fb542036dbd51ca1b55ceb882c7dfcfa08c) | 21000 |
| createGroup | [0xf5e302db…](https://testnet.bscscan.com/tx/0xf5e302db8fff1a8899058ec189d4a10952087babdd7a0e8432bc4f46724ee787) | 214748 |
| submit member 0 | [0x44015fef…](https://testnet.bscscan.com/tx/0x44015fef94b0a93c264e928f29566067b1e37ac93e836c85be9111eaef7b2906) | 964381 |
| submit member 1 | [0x7b46bdf9…](https://testnet.bscscan.com/tx/0x7b46bdf9fb5dfb4531df0a593b78f190206a604b68ab0d295c4149c5f92485fe) | 966530 |
| submit member 2 | [0x057dad4e…](https://testnet.bscscan.com/tx/0x057dad4ed23f9ce15149968232bcb5a8df5ded56158c8af347842a66c9a2a1e5) | 968679 |
| submit member 3 | [0x966d3dcb…](https://testnet.bscscan.com/tx/0x966d3dcb3c91611d8627e476fe91eea52327ad64e8b8e3367ed48888a2369aae) | 970780 |
| submit member 4 | [0xa251a89e…](https://testnet.bscscan.com/tx/0xa251a89ee15817355168d1e43640dfc188fffaafd83fa21e4622220090539ab5) | 972929 |
| computeMatches | [0x1e2d2972…](https://testnet.bscscan.com/tx/0x1e2d2972c38a44f3198b85fc6817cb7b55b453102a2aa2e04eb8d7314b699abb) | 2563832 |
| createGroup B (missing members) | [0xa2de015e…](https://testnet.bscscan.com/tx/0xa2de015eada6f80c9713b51b3ba7b211d701d60035ee9f4978578f99bc3b0cfb) | 197648 |
| submit B member 0 | [0xb3ae6cc3…](https://testnet.bscscan.com/tx/0xb3ae6cc3c18ceb98459d94202bd124f4f51e5f4ace37504cfbbf05fbb9233248) | 964333 |
| submit B member 1 | [0x1e9d32a1…](https://testnet.bscscan.com/tx/0x1e9d32a112351161f47a7ea690e72ab287cd3d335fd4f7a882c81e6b66ae2f95) | 966470 |
| computeMatches B | [0x5c370818…](https://testnet.bscscan.com/tx/0x5c37081842568da93d9cdf0e57b30e8128c18a3771bc6532c9491852e2659925) | 1653116 |
| createGroup C (price gap) | [0xa1a864ef…](https://testnet.bscscan.com/tx/0xa1a864ef240f7515f3592a75489ce5b5531b628d819eb08be515eb21d3ed1896) | 197648 |
| submit C member 0 | [0x9a11c8e9…](https://testnet.bscscan.com/tx/0x9a11c8e99a2093532e269bc07b8d4bae68baf4021259d8b87ea49d33c47cf9f2) | 964345 |
| submit C member 1 | [0x49640d5b…](https://testnet.bscscan.com/tx/0x49640d5b80c76a61d3388cc540b503322fea6366d214549bef26be25747c5c2d) | 966518 |
| computeMatches C | [0xf610aeea…](https://testnet.bscscan.com/tx/0xf610aeeab9a2a5928a919fdadafbaa0abec98db19a423c154db64502e5096cd3) | 1653116 |
