# BSC testnet end-to-end evidence

Run: 2026-12-28T20:26:59.705Z. Contract: `0xADfc56dE0dB387aA1759C46649AAf48bc792Ff24`. Group: 3. Result: **PASSED**.

Scripted picks by throwaway wallets: 0↔1, 2→0, 3→4, 4→0 and 3 (two picks, so both void).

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

## Transactions
| Step | Transaction | Gas used |
|---|---|---|
| fund member 0 | [0x9dbca4ac…](https://testnet.bscscan.com/tx/0x9dbca4ac1bd3fa7ea0c314eeee97d5e5cb2f3e850064f32cff4aa52e35966e57) | 21000 |
| fund member 1 | [0xd1960828…](https://testnet.bscscan.com/tx/0xd1960828e91bf33b43eb157c9077d88fb22e9d20a13a153183fb59d496cf291a) | 21000 |
| fund member 2 | [0x08f29e7a…](https://testnet.bscscan.com/tx/0x08f29e7aa41daf34c49461bb93ee7f9b8e7857ea5535b49780e4be7e8513b7b1) | 21000 |
| fund member 3 | [0xe12c586e…](https://testnet.bscscan.com/tx/0xe12c586e001e5756767e6ee9c9f06381c09f496ca60b9431f84089375514be70) | 21000 |
| fund member 4 | [0xf47de86f…](https://testnet.bscscan.com/tx/0xf47de86f0952d0bb5b797dad2b1412bc5464853226835d3e93f62c193d51287a) | 21000 |
| createGroup | [0xa2d14d0d…](https://testnet.bscscan.com/tx/0xa2d14d0d764053b66a9b2fd451055a6713028b8451c9e1936fa770a0dc2562be) | 173430 |
| submit member 0 | [0x78ea4f6c…](https://testnet.bscscan.com/tx/0x78ea4f6c85cf1044698892a4d011bfe5b9ca38be95a2244f498c7c448cf3c9fb) | 786573 |
| submit member 1 | [0x960e5918…](https://testnet.bscscan.com/tx/0x960e59182cc357c2c976958d0cafaa66b9847383f7ef709ecc52e43888c03adc) | 788746 |
| submit member 2 | [0x9f408eb2…](https://testnet.bscscan.com/tx/0x9f408eb296271c5aee43d15d6729df5c0a56ddf999b23ff1c51ff8410e836962) | 790871 |
| submit member 3 | [0xabc10420…](https://testnet.bscscan.com/tx/0xabc104207957115605c79873630bf82918163f1a16cf11999a6896efe2b31e2e) | 793032 |
| submit member 4 | [0x54619621…](https://testnet.bscscan.com/tx/0x54619621d9f8a62e58bebda859e3087610dcf0cd27c4d1bbdec4b1ba707c193b) | 795181 |
| computeMatches | [0xb0498bf8…](https://testnet.bscscan.com/tx/0xb0498bf8f69f587164911400c0c2dd734195a1867e3a78367573af5649cf27b8) | 1412641 |
