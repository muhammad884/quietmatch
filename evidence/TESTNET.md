# BSC testnet settlement evidence

Run: 2026-12-31T05:16:39.926Z. Contract: `0x4Ac367Cc475bdF343180d5094B7df11016eB0d56`. Group: 1. Result: **PASSED**.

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
| fund member 0 | [0x60ec0286…](https://testnet.bscscan.com/tx/0x60ec0286b05a31123759523f7689e78281d08bdfcc75f001d9315af56cd2494e) | 21000 |
| faucet and allow 0 | [0x5cfa2d24…](https://testnet.bscscan.com/tx/0x5cfa2d24af3cece5d15e566c638f19e1cf082a242abf14c21a9438e4431e3082) | 197495 |
| faucet and allow 0 | [0xc540eb52…](https://testnet.bscscan.com/tx/0xc540eb52162c19486fdd7ae39019d6426b685865c503c28cd4b35279e0f4925a) | 197495 |
| fund member 1 | [0x0a8c51ca…](https://testnet.bscscan.com/tx/0x0a8c51caeb03485033da6b8d3c50ee1f3ad5af124112cb2fb08561d929388eb1) | 21000 |
| faucet and allow 1 | [0x25e169a8…](https://testnet.bscscan.com/tx/0x25e169a87ca073e6491c1e574a8a031e04e9c4eee94522096581a6df3b9ded72) | 197495 |
| faucet and allow 1 | [0x28aa3b3a…](https://testnet.bscscan.com/tx/0x28aa3b3ab81c4d6881b7f5c7a7809601ee7b5836893077812cc76798c3526b0f) | 197495 |
| fund member 2 | [0xd3c0b9a3…](https://testnet.bscscan.com/tx/0xd3c0b9a3dd0ae7bd2d70943c3733699a89a7831eb82ac15809b278217fe676b4) | 21000 |
| faucet and allow 2 | [0x90b5077a…](https://testnet.bscscan.com/tx/0x90b5077a5da43f2b2801cab43f5d11fd42b5426801e3a911a2aafda5284ec872) | 197495 |
| faucet and allow 2 | [0xc5b83e16…](https://testnet.bscscan.com/tx/0xc5b83e167f543bdfe19754c63e96aae5333fc06b13d9fb7a4ce70c94f9b2e4bd) | 197495 |
| fund member 3 | [0xc78ba93a…](https://testnet.bscscan.com/tx/0xc78ba93a9f9f8714e7ed800ac75e20b3d65fdaf1890a22163ae0b42d2ea3347b) | 21000 |
| faucet and allow 3 | [0x4d8b5660…](https://testnet.bscscan.com/tx/0x4d8b5660b92f82742f12ae399907cf010d269fac3652f3fb4a6a799f87f83e0d) | 197495 |
| faucet and allow 3 | [0x6f293904…](https://testnet.bscscan.com/tx/0x6f293904d171b07a17604998e556c5b435be6bd6775f269c8b23666c61001c15) | 197495 |
| fund member 4 | [0xb56c2450…](https://testnet.bscscan.com/tx/0xb56c245060bd2128d08ee623cb51cb7c37b85a998a54f15d2288700fd5fe3f4f) | 21000 |
| faucet and allow 4 | [0xfdfe759e…](https://testnet.bscscan.com/tx/0xfdfe759e92102a5c467fcdd3d4d7be8b6ed2d5c0396856dfb733b5a342090b58) | 197495 |
| faucet and allow 4 | [0xbcd0f434…](https://testnet.bscscan.com/tx/0xbcd0f4342258f26f8ee080915cd8f088b007fbbf90c42400d6be5308a36924a5) | 197495 |
| createGroup | [0x4d66d89c…](https://testnet.bscscan.com/tx/0x4d66d89c5e82774a1919d37c9e82113e3d57c49863e931ddd74b3da59f5a8d08) | 190530 |
| submit 0 | [0x5ccd12eb…](https://testnet.bscscan.com/tx/0x5ccd12eb9933ce965932a764a17d5d0a688f81712fa5e7e55418fb3281eb3f3d) | 1929729 |
| submit 1 | [0x2b46fde1…](https://testnet.bscscan.com/tx/0x2b46fde100bede9c616cbaf3a47d84d23adb7143a8c352d63bd6bf33554fd8d0) | 1884200 |
| submit 2 | [0x4a073f12…](https://testnet.bscscan.com/tx/0x4a073f128d006ef77c664aec9b27d274542e46ee4462c1ad5cce8d4b452edf2a) | 1886373 |
| submit 3 | [0x196f65ef…](https://testnet.bscscan.com/tx/0x196f65ef9f6c3019131a2390792dafc4c856c7538bfaf4d07731d24913406999) | 1888522 |
| submit 4 | [0x445dbfd8…](https://testnet.bscscan.com/tx/0x445dbfd85c8969c8564d145af323cbef9cff3599d1f13bed41ce02a55810d7d9) | 1890659 |
| settle batch 1 | [0xd0121d9e…](https://testnet.bscscan.com/tx/0xd0121d9ec12a057749dccf28efe39b6d94f4d12b09934b5ffdf675ec806a16cd) | 3241166 |
| settle batch 2 | [0xd7d261c5…](https://testnet.bscscan.com/tx/0xd7d261c5b7a772e31661c72080969da9a040a27a20683da4af746f80ee2e484b) | 3274125 |
| settle batch 3 | [0xaaa941ff…](https://testnet.bscscan.com/tx/0xaaa941ff3be7a76be1a71d9d0ffe7441a912ebd8175bdccd606bfd73829fe1a2) | 3241100 |
| settle batch 4 | [0xa0d82f36…](https://testnet.bscscan.com/tx/0xa0d82f3696426423e2b0d1c5782777e66096b1904e96f33ff447257db2121273) | 1147600 |
| withdraw 0 | [0xd10b1c5b…](https://testnet.bscscan.com/tx/0xd10b1c5bda6e2fa7f916a68c63888e3bc91ba362b3641d4cc318d035feeaf145) | 599631 |
| withdraw 1 | [0xc55fa5f3…](https://testnet.bscscan.com/tx/0xc55fa5f3a121fb8f7b7cfdc87ad53e51538080c5c9c24267e910c6ca657d5271) | 601862 |
| withdraw 2 | [0xf38b37e5…](https://testnet.bscscan.com/tx/0xf38b37e53f495b261987d9302051c452751e6fd95f2ebbf18ae616ddfcd1d482) | 604093 |
| withdraw 3 | [0xd47222d7…](https://testnet.bscscan.com/tx/0xd47222d7ef47ffb305822e061a7ef7cecb9481d327117acb07da979e068039b8) | 606324 |
| withdraw 4 | [0x4b8affc0…](https://testnet.bscscan.com/tx/0x4b8affc0ce89d0149e2124c00586a2271466f5c93c17efa8033434c74bcc2bd9) | 608551 |
