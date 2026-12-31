# BSC testnet settlement evidence

Run: 2026-12-31T05:46:24.997Z. Contract: `0xf687990d11a973FeD63818BdE47e86231eC95e1f`. Group: 1. Result: **PASSED**.

Throwaway wallets and test tokens: faucet, escrow, settlement in four transactions, withdrawal.
Decryption checks go through the Zama relayer. ACL checks are on-chain reads. Neither is a security audit.

## Checks
- ✅ pair (0,1) is a match
- ✅ fill is 4, the smaller amount
- ✅ price is 100, the midpoint
- ✅ a third member cannot decrypt the fill
- ✅ member 0 final tBTC balance is correct
- ✅ member 0 final tUSD balance is correct
- ✅ member 1 final tBTC balance is correct
- ✅ member 1 final tUSD balance is correct
- ✅ member 2 final tBTC balance is correct
- ✅ member 2 final tUSD balance is correct
- ✅ member 3 final tBTC balance is correct
- ✅ member 3 final tUSD balance is correct
- ✅ member 4 final tBTC balance is correct
- ✅ member 4 final tUSD balance is correct

## Transactions
| Step | Transaction | Gas used |
|---|---|---|
| fund member 0 | [0x552a3093…](https://testnet.bscscan.com/tx/0x552a30935fd23b2055d4c292978c51737d55d8a278781771a6956f0f5ff332a8) | 21000 |
| faucet and allow 0 | [0x25a1af40…](https://testnet.bscscan.com/tx/0x25a1af40c1eff1c92989d2466fd3618e9baccdbba4fcc1d6bcf032786d1234e8) | 197495 |
| faucet and allow 0 | [0x014f02bd…](https://testnet.bscscan.com/tx/0x014f02bdd14d450d23bdc8ca0d9ab83912ecbf167f00639a8db023bc96dd6cac) | 197495 |
| fund member 1 | [0x2e67e53e…](https://testnet.bscscan.com/tx/0x2e67e53e64d6263bcb3b750108a5a3255f858b08ab6e7c6d01063ec1f5074ae0) | 21000 |
| faucet and allow 1 | [0x8c6a5bf5…](https://testnet.bscscan.com/tx/0x8c6a5bf5af872998e8414ffddd1e7423487b449a5d481e2882c396e48c504c70) | 197495 |
| faucet and allow 1 | [0x22b72295…](https://testnet.bscscan.com/tx/0x22b72295c0d29a68333907072b0d3de780107e0b53f51cbc4b495853bd87ba24) | 197495 |
| fund member 2 | [0x4211efcb…](https://testnet.bscscan.com/tx/0x4211efcb257fced096e42f986a12efda64b7fcbc60406e0a116b142067409ef8) | 21000 |
| faucet and allow 2 | [0x7d6555ff…](https://testnet.bscscan.com/tx/0x7d6555ff7f0c4ae61d538a1b143e030b4340cccf264fe0542b3a76870f849801) | 197495 |
| faucet and allow 2 | [0xf4fa7cc4…](https://testnet.bscscan.com/tx/0xf4fa7cc448cd76394e1ade1c6eae971a8692678f545c53de507dc92d09ba3f6d) | 197495 |
| fund member 3 | [0xa91af831…](https://testnet.bscscan.com/tx/0xa91af831bbbd34889eaef9b26b326a9da42160fa36eba960cf42acba521c0637) | 21000 |
| faucet and allow 3 | [0x6ff1bcf6…](https://testnet.bscscan.com/tx/0x6ff1bcf675cb067ed86b0c549c4fbf2712cc9af6e8093243a2eb3a14fa517704) | 197495 |
| faucet and allow 3 | [0xc3c79e38…](https://testnet.bscscan.com/tx/0xc3c79e38ac67d0ee0f287c441b1868fe0a62c37d5bbc0e9472d371321c1721cd) | 197495 |
| fund member 4 | [0x4a37e274…](https://testnet.bscscan.com/tx/0x4a37e27478010472224880ca90805e7a3bcfe010840f14dcfecce88ed63151e0) | 21000 |
| faucet and allow 4 | [0xf1002298…](https://testnet.bscscan.com/tx/0xf1002298bdab057405f3cff8076008fe95f76e99d81f6699b062b7271d1de7c4) | 197495 |
| faucet and allow 4 | [0xfc6789d3…](https://testnet.bscscan.com/tx/0xfc6789d3bfe53c7175c97cff7f6bdeb0f454cc22a124d68caab03994943c28e4) | 197495 |
| createGroup | [0x4a67a0a3…](https://testnet.bscscan.com/tx/0x4a67a0a3ffe70f38ab6bf19c663675116cadac221ef5deb66ded85e422c712bf) | 190621 |
| submit 0 | [0x224e6dfb…](https://testnet.bscscan.com/tx/0x224e6dfb9f30915626707da7568298826cdff0546f1009904a1a51ecff72377d) | 1929753 |
| submit 1 | [0xd2199aa6…](https://testnet.bscscan.com/tx/0xd2199aa69bdef201677184943b00072b894ed90784bf3ea40e47cee77b19623b) | 1884188 |
| submit 2 | [0x7b260ee3…](https://testnet.bscscan.com/tx/0x7b260ee3e203c527720e39e7524e606ce2a9be2a6c42fc5cdb413f89a3d57692) | 1886373 |
| submit 3 | [0xe04996e0…](https://testnet.bscscan.com/tx/0xe04996e07959bab9d695484fa9b2897d209bcc98ef82372bca624ff074c0ba6a) | 1888522 |
| submit 4 | [0x044d40c4…](https://testnet.bscscan.com/tx/0x044d40c457dcab44fcf9c391cc7dd1e5d22108f597d048dc2f5ff9d3e262802c) | 1890671 |
| settle batch 1 | [0x8d74e38d…](https://testnet.bscscan.com/tx/0x8d74e38de73038f082574edc01eaafc55598dd570740970be5073c436277a6c8) | 3241188 |
| settle batch 2 | [0x4625c1a7…](https://testnet.bscscan.com/tx/0x4625c1a7a78ea93a8d12a002dace0fe0d3fbbdc9c95a881dd80c55f8392b17c3) | 3274147 |
| settle batch 3 | [0x060a9253…](https://testnet.bscscan.com/tx/0x060a9253064c6a7f293b42864fd17545616194dd537d3fb335ba528f912d67f2) | 3241122 |
| settle batch 4 | [0xdd73963f…](https://testnet.bscscan.com/tx/0xdd73963fba24a5e6f7037f7643b6fe034292252e35912d75d1b144a3f72b958f) | 1147622 |
| withdraw 0 | [0x35e4e329…](https://testnet.bscscan.com/tx/0x35e4e329866b0c81dedc5278447085fc2ed2b4c1cdbd4a719a0656e53963bd5e) | 599631 |
| withdraw 1 | [0x8e2aca18…](https://testnet.bscscan.com/tx/0x8e2aca18082986463579dfc5d93eadb288902f2cd4221f9e670699970c7ed645) | 601862 |
| withdraw 2 | [0x20fccd50…](https://testnet.bscscan.com/tx/0x20fccd50d87439df69ed6df539046c9022a02c9dcf7dd6983fa4c786d136f984) | 604093 |
| withdraw 3 | [0x81597ac3…](https://testnet.bscscan.com/tx/0x81597ac3cbfb4bae30a5ae29c607d64e6554f6433c7ae2e529c7d850f78d468a) | 606324 |
| withdraw 4 | [0x6058891c…](https://testnet.bscscan.com/tx/0x6058891c7f10c4443f1f6bef20d79b664efb35e205c97df1e54e4c99505be9e8) | 608555 |
