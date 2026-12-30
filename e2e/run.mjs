// Real settlement run on BSC testnet with fresh throwaway wallets. No private key is ever printed or saved.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { MemoryStorage, ZamaSDK } from "@zama-fhe/sdk";
import { bscTestnet as fheBsc } from "@zama-fhe/sdk/chains";
import { node } from "@zama-fhe/sdk/node";
import { createConfig } from "@zama-fhe/sdk/viem";
import {
  createPublicClient, createWalletClient, encodeAbiParameters, formatEther, http,
  keccak256, parseAbi, parseEther, parseEventLogs, parseGwei,
} from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { bscTestnet } from "viem/chains";

const RPC = "https://bsc-testnet.bnbchain.org";
const CFG = JSON.parse(readFileSync(new URL("../settlement.json", import.meta.url)));
const GAS_PRICE = parseGwei("1");
const START = 1_000_000_000n;

const abi = parseAbi([
  "function createGroup(address[5] members, uint64 deadline) returns (uint256)",
  "function submit(uint256 id, bytes32[4] choices, bytes32 isBuy, bytes32 price, bytes32 amount, bytes proof)",
  "function settle(uint256 id, uint8 count)",
  "function withdraw(uint256 id)",
  "function getTrade(uint256 id, uint256 a, uint256 b) view returns ((bytes32 matched, bytes32 fill, bytes32 price))",
  "event GroupCreated(uint256 indexed groupId, address indexed creator, address[5] members, uint64 deadline)",
]);
const tokenAbi = parseAbi([
  "function faucet()",
  "function setOperator(address operator, uint48 until)",
  "function confidentialBalanceOf(address account) view returns (bytes32)",
]);

const transport = http(RPC, { retryCount: 5, retryDelay: 1000 });
const publicClient = createPublicClient({ chain: bscTestnet, transport });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const txs = [];
const checks = [];

function check(name, ok) {
  checks.push({ name, passed: !!ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) throw new Error(`Check failed: ${name}`);
}

async function retry(task, tries = 12) {
  for (let i = 1; ; i++) {
    try {
      return await task();
    } catch (e) {
      if (i >= tries || e?.code === "NOT_ENTITLED") throw e;
      console.log(`  waiting and retrying (${i}): ${e?.code ?? e?.shortMessage ?? e?.message}`);
      await sleep(8000);
    }
  }
}

async function wait(label, hash) {
  const receipt = await retry(() => publicClient.waitForTransactionReceipt({ hash }));
  if (receipt.status !== "success") throw new Error(`${label} failed: ${hash}`);
  txs.push({ step: label, hash, gasUsed: String(receipt.gasUsed) });
  console.log(`tx    ${label}: ${hash}`);
  return receipt;
}

function actor(key) {
  const account = privateKeyToAccount(key);
  const wallet = createWalletClient({ account, chain: bscTestnet, transport });
  const sdk = () =>
    new ZamaSDK(
      createConfig({
        chains: [fheBsc],
        publicClient,
        walletClient: wallet,
        storage: new MemoryStorage(),
        permitStorage: new MemoryStorage(),
        relayers: { [fheBsc.id]: node() },
        telemetry: "off",
      }),
    );
  return { account, wallet, address: account.address, sdk: sdk() };
}

async function decrypt(who, handle, contractAddress = CFG.address) {
  const clear = await retry(() => who.sdk.decryption.decryptValues([{ encryptedValue: handle, contractAddress }]));
  const value = clear[handle];
  console.log(`      decrypted (${typeof value}): ${value}`);
  return typeof value === "boolean" || value === undefined ? value : BigInt(value);
}

async function send(who, label, address, contractAbi, functionName, args = []) {
  const hash = await retry(() =>
    who.wallet.writeContract({ address, abi: contractAbi, functionName, args, gasPrice: GAS_PRICE }),
  );
  return wait(label, hash);
}

async function main() {
  const key = process.env.DEPLOYER_PRIVATE_KEY?.trim();
  if (!key) throw new Error("Missing DEPLOYER_PRIVATE_KEY");
  if ((await publicClient.getChainId()) !== 97) throw new Error("Not BSC testnet");
  const funder = actor(key.startsWith("0x") ? key : `0x${key}`);
  console.log(`Funder balance: ${formatEther(await publicClient.getBalance({ address: funder.address }))} tBNB`);
  const members = Array.from({ length: 5 }, () => actor(generatePrivateKey()));
  const tokens = [CFG.base, CFG.quote];

  for (const [i, m] of members.entries()) {
    const hash = await funder.wallet.sendTransaction({ to: m.address, value: parseEther("0.008"), gasPrice: GAS_PRICE });
    await wait(`fund member ${i}`, hash);
    for (const token of tokens) {
      await send(m, `faucet ${i}`, token, tokenAbi, "faucet");
      await send(m, `setOperator ${i}`, token, tokenAbi, "setOperator", [CFG.address, 281474976710655]);
    }
  }

  const block = await publicClient.getBlock();
  const created = await send(funder, "createGroup", CFG.address, abi, "createGroup", [members.map((m) => m.address), block.timestamp + 3600n]);
  const id = parseEventLogs({ abi, eventName: "GroupCreated", logs: created.logs })[0].args.groupId;

  // Member 0 buys 10 at up to 110. Member 1 sells 4 at 90 or more. The rest pick nobody.
  const orders = [
    { pick: 1, buy: true, price: 110n, amount: 10n },
    { pick: 0, buy: false, price: 90n, amount: 4n },
  ];
  for (const [i, m] of members.entries()) {
    const o = orders[i] ?? { pick: -1, buy: false, price: 0n, amount: 0n };
    const others = [0, 1, 2, 3, 4].filter((j) => j !== i);
    const { encryptedValues: v, inputProof } = await retry(() =>
      m.sdk.encrypt({
        values: [
          ...others.map((j) => ({ type: "ebool", value: j === o.pick })),
          { type: "ebool", value: o.buy },
          { type: "euint32", value: o.price },
          { type: "euint32", value: o.amount },
        ],
        contractAddress: CFG.address,
        userAddress: m.address,
      }),
    );
    await send(m, `submit ${i}`, CFG.address, abi, "submit", [id, v.slice(0, 4), v[4], v[5], v[6], inputProof]);
  }

  for (let batch = 1; batch <= 4; batch++) await send(funder, `settle batch ${batch}`, CFG.address, abi, "settle", [id, 3]);

  const trade = await retry(() => publicClient.readContract({ address: CFG.address, abi, functionName: "getTrade", args: [id, 0n, 1n] }));
  check("pair (0,1) is a match", (await decrypt(members[0], trade.matched)) === true);
  check("fill is 4, the smaller amount", (await decrypt(members[1], trade.fill)) === 4n);
  check("price is 100, the midpoint", (await decrypt(members[0], trade.price)) === 100n);
  let code = "decryption succeeded";
  try {
    await decrypt(members[2], trade.fill);
  } catch (e) {
    code = e?.code ?? e?.message;
  }
  check("a third member cannot decrypt the fill", code === "NOT_ENTITLED");

  const expected = [[START + 4n, START - 400n], [START - 4n, START + 400n], [START, START], [START, START], [START, START]];
  for (const [i, m] of members.entries()) {
    await send(m, `withdraw ${i}`, CFG.address, abi, "withdraw", [id]);
    for (const [t, token] of tokens.entries()) {
      const handle = await retry(() => publicClient.readContract({ address: token, abi: tokenAbi, functionName: "confidentialBalanceOf", args: [m.address] }));
      check(`member ${i} final ${t === 0 ? "tBTC" : "tUSD"} balance is correct`, (await decrypt(m, handle, token)) === expected[i][t]);
    }
  }
  return id;
}

function save(groupId, error) {
  mkdirSync(new URL("../evidence/", import.meta.url), { recursive: true });
  const link = (h) => `[${h.slice(0, 10)}…](https://testnet.bscscan.com/tx/${h})`;
  const md = [
    "# BSC testnet settlement evidence",
    "",
    `Run: ${new Date().toISOString()}. Contract: \`${CFG.address}\`. Group: ${groupId ?? "n/a"}. Result: **${error ? "FAILED" : "PASSED"}**.`,
    "",
    "Throwaway wallets and test tokens: faucet, escrow, settlement in four transactions, withdrawal.",
    "Decryption checks go through the Zama relayer. ACL checks are on-chain reads. Neither is a security audit.",
    "",
    "## Checks",
    ...checks.map((c) => `- ${c.passed ? "✅" : "❌"} ${c.name}`),
    "",
    "## Transactions",
    "| Step | Transaction | Gas used |",
    "|---|---|---|",
    ...txs.map((t) => `| ${t.step} | ${link(t.hash)} | ${t.gasUsed} |`),
    "",
  ].join("\n");
  writeFileSync(new URL("../evidence/TESTNET.md", import.meta.url), md);
}

let groupId;
try {
  groupId = await main();
  save(groupId);
  process.exit(0);
} catch (e) {
  console.error(e?.shortMessage ?? e?.message ?? e);
  save(groupId, e);
  process.exit(1);
}
