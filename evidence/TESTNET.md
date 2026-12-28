# BSC testnet end-to-end evidence

Run: 2026-12-28T21:24:49.479Z. Contract: `0x432fB02B752501E7fa8340cb71127ff3e01F16d4`. Group: 1 and 2. Result: **PASSED**.

Real network run with throwaway wallets. Group A picks: 0↔1, 2→0, 3→4, 4→0 and 3 (two picks, so both void). Group B: only 0↔1 submit.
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

## Transactions
| Step | Transaction | Gas used |
|---|---|---|
| fund member 0 | [0x451e98ad…](https://testnet.bscscan.com/tx/0x451e98ade0ce4d02d2dc19290976f0acee36b6c03e677728840a6a00ed9e7b35) | 21000 |
| fund member 1 | [0x83c81ec1…](https://testnet.bscscan.com/tx/0x83c81ec1b86f803689936494006b8d26b39edd9c3250b39fc2eab6a01654b547) | 21000 |
| fund member 2 | [0x5041bf53…](https://testnet.bscscan.com/tx/0x5041bf53aba186ecc8fca408c1895a14f0f62029312af0fd5ba67e645bada6ae) | 21000 |
| fund member 3 | [0xcc9b0c88…](https://testnet.bscscan.com/tx/0xcc9b0c889f4cf26bb3314c5f3135113d9bffa1ea7ea45d8024f99f902bc8f15b) | 21000 |
| fund member 4 | [0x87eb91b3…](https://testnet.bscscan.com/tx/0x87eb91b31650f6c18623d91ea7daa8763e2bd70d20b7a298d6c78b19ce95dad4) | 21000 |
| createGroup | [0xa83fee9d…](https://testnet.bscscan.com/tx/0xa83fee9db72a57ffb2d93ffb38d8f0e8c11247205d96d70a85ab76c8c76b636e) | 190530 |
| submit member 0 | [0x33f49349…](https://testnet.bscscan.com/tx/0x33f49349ec87eda32e3d141ab85e7b5ccbf109cfa036775ad820a61466668c43) | 786573 |
| submit member 1 | [0x89341106…](https://testnet.bscscan.com/tx/0x893411063908516993340a7b7105988a30192c84d5442c0b22698d094db995aa) | 788734 |
| submit member 2 | [0x8ea8a716…](https://testnet.bscscan.com/tx/0x8ea8a716c4dd907d93b59c0512afd054974a18f7ad4dd8290da1f1109952ecb1) | 790859 |
| submit member 3 | [0xe296a090…](https://testnet.bscscan.com/tx/0xe296a0904220b38653a4582b5dd910e24c5a67301d449b910e7beebda8d7f999) | 793008 |
| submit member 4 | [0x7aa15c5d…](https://testnet.bscscan.com/tx/0x7aa15c5d6de3fc4ab7928567b3272e84aa1d5473eb8561fdb81a134ec9604e60) | 795133 |
| computeMatches | [0xe5b054ce…](https://testnet.bscscan.com/tx/0xe5b054ce077e634649093bf0d9f6fc454f2388f7c874a27dea867c626e2066b6) | 1409791 |
| createGroup B (missing members) | [0x84886226…](https://testnet.bscscan.com/tx/0x8488622609ac6f45eaff8260d94c765b481ee251941ed37c1869dbecd8d17ae6) | 173430 |
| submit B member 0 | [0xca09b540…](https://testnet.bscscan.com/tx/0xca09b540474ff0d7576d476138f51d71b731276330ba8701452a0a9f54a143a6) | 786597 |
| submit B member 1 | [0x635f2686…](https://testnet.bscscan.com/tx/0x635f26867c25ca25c905452a7f4fcc0c738e4c4d09b80cfbda08ba990e2aa917) | 788722 |
| computeMatches B | [0x5a675e88…](https://testnet.bscscan.com/tx/0x5a675e881d9b45eaf12bca7e56a8463dc491f8008396b1fa7017888b01fef2bf) | 1525712 |
