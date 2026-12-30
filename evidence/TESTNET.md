# BSC testnet settlement evidence

Run: 2026-12-30T21:24:29.049Z. Contract: `0x5eb0f4184de8123EE30b3A726Ae9B8fF2DA5AFf3`. Group: 2. Result: **PASSED**.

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
| fund member 0 | [0x0f76531f…](https://testnet.bscscan.com/tx/0x0f76531f6610dc1dda5dfbd7634a12de60625e78a921cba024e7d7dcd87b4064) | 21000 |
| faucet 0 | [0x83779f17…](https://testnet.bscscan.com/tx/0x83779f17e01b379d107a99b860817f233f2047df8c07ac18e1e19c4b449fc373) | 174363 |
| setOperator 0 | [0x2a256da7…](https://testnet.bscscan.com/tx/0x2a256da7b8e7a8c50c05cbfab0f4f0189995332c846ce92a017237449b279302) | 44313 |
| faucet 0 | [0xa23b0a8c…](https://testnet.bscscan.com/tx/0xa23b0a8c8e53519ab4c59bf31e316de8759a55891d2465f066adb97c4736c2c8) | 174363 |
| setOperator 0 | [0x98a7cab2…](https://testnet.bscscan.com/tx/0x98a7cab2fdcf8b3296d71d3ea8ac06c10d0e431aad0adcee439d3836e265d86f) | 44313 |
| fund member 1 | [0xa305c73a…](https://testnet.bscscan.com/tx/0xa305c73a4bdb339611275a5bca1e6d3512873cc84ba5a75506ee98c6b6cc5814) | 21000 |
| faucet 1 | [0x3bdf6d9f…](https://testnet.bscscan.com/tx/0x3bdf6d9f6a90745a449cefd3885ceb3e41ca42f5a04a531c19ae6f2b7d06eafc) | 174363 |
| setOperator 1 | [0x43df6d2a…](https://testnet.bscscan.com/tx/0x43df6d2aba68656980c148aa9d4110db609c0a4fcf65b9d8df975920f09d71ab) | 44313 |
| faucet 1 | [0x5c8a6ab3…](https://testnet.bscscan.com/tx/0x5c8a6ab37e80a46a6d092fcdaffb1a34add8307f1dd11150b9ce6a2be4295787) | 174363 |
| setOperator 1 | [0xebf5f219…](https://testnet.bscscan.com/tx/0xebf5f219008704c43e20be58c41e21578d4dd7c40dc39cc4ea192b1bcec736fb) | 44313 |
| fund member 2 | [0xf4d6d785…](https://testnet.bscscan.com/tx/0xf4d6d785859b94eea33160df73f57d6d3821eff7865e0574d8d0df84e2d1285f) | 21000 |
| faucet 2 | [0x69e5f388…](https://testnet.bscscan.com/tx/0x69e5f388158a28d7450cca12f496ff0b6a5d7fb6039b145cd50af0d04b333d2a) | 174363 |
| setOperator 2 | [0xc3654557…](https://testnet.bscscan.com/tx/0xc3654557a5ed99f919730140a68979122095645f6847d378c1eff674bd696fd9) | 44313 |
| faucet 2 | [0x9c87e41c…](https://testnet.bscscan.com/tx/0x9c87e41c1bbf3972f5c7b77de9ede0053c57bf8638e3d30230ade210214cf2ff) | 174363 |
| setOperator 2 | [0x61224463…](https://testnet.bscscan.com/tx/0x6122446320639c678663d1bcb61570f24004acd1d5e4e6e250fd1f285f106cf8) | 44313 |
| fund member 3 | [0xfd796ed2…](https://testnet.bscscan.com/tx/0xfd796ed2166c2c69494989564eb483e8b13ccdd171d3edd397d9d95f7e781a05) | 21000 |
| faucet 3 | [0x0c0f49c4…](https://testnet.bscscan.com/tx/0x0c0f49c4aae0ad2ff3f1d3c1348dd173e90d684cc07b1b7b4facc59670c63ae0) | 174363 |
| setOperator 3 | [0x18691870…](https://testnet.bscscan.com/tx/0x18691870da4861d2ce07aec77211fecc2b3cd85670921a0393391a04393c8a94) | 44313 |
| faucet 3 | [0x942bbbaf…](https://testnet.bscscan.com/tx/0x942bbbaf21f6c0fdd7ec4bc682896d2623c2a5389ef361b00bc7b9a22cd1c2e0) | 174363 |
| setOperator 3 | [0x6211dad0…](https://testnet.bscscan.com/tx/0x6211dad0f1d2e8bc32dbe7c177dd1946969e6ecfc858b010604c68553d8e222c) | 44313 |
| fund member 4 | [0xbca88a8a…](https://testnet.bscscan.com/tx/0xbca88a8ae8817af6dbd5acd0da00ce6ed962e91c90cf83b03d6ed0d9b1a8b815) | 21000 |
| faucet 4 | [0xd1eb14dd…](https://testnet.bscscan.com/tx/0xd1eb14dda169c4f78d370cbf3ae8c1ec9d8302a7d1fe63aa5011eacaf0ee88db) | 174363 |
| setOperator 4 | [0x13831068…](https://testnet.bscscan.com/tx/0x138310685383b1439aa009139804e76decb7a584b54f48f1490b81199ab517f8) | 44313 |
| faucet 4 | [0x49349703…](https://testnet.bscscan.com/tx/0x49349703d1eb27e1fe94ba29da56e81be79358072d7548eafd5bc40bb0b7e2c0) | 174363 |
| setOperator 4 | [0x1b864c8c…](https://testnet.bscscan.com/tx/0x1b864c8c3f70c50e8d0b3c6f3f16c5d7c618a8c4d6165d4780f61882b61d30df) | 44313 |
| createGroup | [0x831f65c6…](https://testnet.bscscan.com/tx/0x831f65c640d7ed4b9e86b2f09c7578672d79f3ae031f0795a996f04be4ac12d1) | 173418 |
| submit 0 | [0x9aa2630d…](https://testnet.bscscan.com/tx/0x9aa2630d61982753fd1611d6c994ca0e9302f707e63515d71f1cb208adee66c3) | 1882019 |
| submit 1 | [0x3a42a112…](https://testnet.bscscan.com/tx/0x3a42a1128bf1f8906137af3966fb1428a341a5e609d1dca4c500c7d7f6952adc) | 1884180 |
| submit 2 | [0x91a1a135…](https://testnet.bscscan.com/tx/0x91a1a135231586c9be2c8fd77074551ed5748cb1d4851856c1d07ede8d4bcb44) | 1886305 |
| submit 3 | [0x11a82738…](https://testnet.bscscan.com/tx/0x11a8273834eb99254e370968343cdc09c4c422fc97fc05710cdb3e406a8cd45f) | 1888478 |
| submit 4 | [0x72d7974d…](https://testnet.bscscan.com/tx/0x72d7974d9536c4b7e38b4a3b3ac80b4dcab1c09b93eefe658728b3b61624fdef) | 1890591 |
| settle batch 1 | [0x32827643…](https://testnet.bscscan.com/tx/0x32827643f62482e637baa18714bdbf22522d9c0fa5461d6e98c30cba59c48ca0) | 3241166 |
| settle batch 2 | [0x645afbcc…](https://testnet.bscscan.com/tx/0x645afbcce1476126b416436343d17654d9ff6ee6584de21d95c282a9e37f0190) | 3274125 |
| settle batch 3 | [0xe8233473…](https://testnet.bscscan.com/tx/0xe8233473b6d2013be412940f8b584ac434274fe7b05412d145aa8c0ddfacb91d) | 3241100 |
| settle batch 4 | [0xe33c2dc3…](https://testnet.bscscan.com/tx/0xe33c2dc30d536c4267281b1826dab316cb2cb95a46f0567e76f9e336a2706fa1) | 1147600 |
| withdraw 0 | [0x50c555cd…](https://testnet.bscscan.com/tx/0x50c555cd6f04f41ccf4802b4ec60c9b5715b17a8ed6aef93bd5bb8d0714eadc5) | 599631 |
| withdraw 1 | [0x586bf857…](https://testnet.bscscan.com/tx/0x586bf8576873eed8100ce100bb2dbf660f6d95b307b3f9aecc921b28c4fc2785) | 601862 |
| withdraw 2 | [0x0ed9a9fc…](https://testnet.bscscan.com/tx/0x0ed9a9fca9ce4dee368fc9bb651f3ad9caeb3844b376ce83bf2cbcd7f8b314da) | 604093 |
| withdraw 3 | [0xc6858f8c…](https://testnet.bscscan.com/tx/0xc6858f8c3b3c1ce5b4f269b114614ddffe558601372a52cc4bc048ca27979e0e) | 606324 |
| withdraw 4 | [0x43f975e4…](https://testnet.bscscan.com/tx/0x43f975e42d1c1d33a458adb58cdc785f4b4eae7c98cc9cbecb15392b2abf7c59) | 608555 |
