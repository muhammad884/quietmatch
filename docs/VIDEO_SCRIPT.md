# 3-minute video script

| Time | Show | Say |
|---|---|---|
| 0:00–0:25 | Home page | "In OTC trading, showing interest is risky. If you tell a desk you want to deal and they don't, you've leaked your position for nothing. QuietMatch lets two sides find each other without showing one-sided interest." |
| 0:25–0:45 | How privacy works page | "Your pick is encrypted on your device. The contract compares encrypted picks using Zama's FHE. Only the two members of a pair can decrypt their result." |
| 0:45–1:15 | Create a group with 5 wallets | "A group has five wallets and a deadline. Addresses are public. The group ID and invitation link carry no secrets." |
| 1:15–1:50 | Wallet A picks B, safety checkbox, submit | "I pick one member, or nobody. The app asks me to check the full addresses, because whoever controls the other four wallets could learn my pick. Now it encrypts, and I send it." |
| 1:50–2:10 | Wallet B picks A; progress tracker | "The second member picks me. Everyone sees who has submitted, never what they chose." |
| 2:10–2:35 | Compute, then decrypt | "Matches are computed on encrypted data. I sign to decrypt, and see a mutual match." |
| 2:35–2:50 | evidence/TESTNET.md | "On BSC testnet, a third member and an outsider were refused this result, and nobody tested could decrypt a stored pick." |
| 2:50–3:00 | README limitations | "It is unaudited testnet software, and metadata stays public. Next: audit and protection against fake members. This is QuietMatch." |

Recording tips: create the group with a 15 minute deadline, record in parts, and cut the waiting. Never show a private key or recovery phrase.
