# X thread draft

1/
In OTC trading, just showing interest can cost you.

QuietMatch: five wallets each pick a counterparty in private. A pair learns it matched only if both picked each other.

Built with @zama for the BNB Privacy Hackathon 🧵

2/
Public chains show everything. Commit-reveal still exposes one-sided picks at reveal.

With FHE, the contract compares picks while they stay encrypted.

3/
Encrypt on your device → the contract matches on encrypted data → only the two members of a pair can decrypt their result.

4/
Tested on BSC testnet: the mutual pair decrypted their match. A third member and an outsider were refused. Nobody tested could read a stored pick.

5/
The limits: addresses and timing are public. Whoever controls the other 4 wallets in your group can learn your pick. Testnet only, not audited.

6/
Try it: https://quietmatch.vercel.app
Code: https://github.com/muhammad884/quietmatch
