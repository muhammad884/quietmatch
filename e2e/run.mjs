// Real end-to-end run on BSC testnet with fresh throwaway wallets. No private key is ever printed or saved.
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
const CONTRACT = JSON.parse(readFileSync(new URL("../deployment.json", import.meta.url))).address;
const GAS_PRICE = parseGwei("1");

const abi = parseAbi([
  "function createGroup(address[5] members, uint64 deadline) returns (uint256)",
  "function submit(uint256 groupId, bytes32[4] choices, bytes inputProof)",
  "function computeMatches(uint256 groupId)",
  "function getMatch(uint256 groupId, address a, address b) view returns (bytes32)",
  "event GroupCreated(uint256 indexed groupId, address indexed creator, address[5] members, uint64 deadline)",
]);
const aclAbi = parseAbi([
  "function persistAllowed(bytes32 handle, address account) view returns (bool)",
  "function isAllowedForDecryption(bytes32 handle) view returns (bool)",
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

async function decrypt(who, handle) {
  const clear = await retry(() => who.sdk.decryption.decryptValues([{ encryptedValue: handle, contractAddress: CONTRACT }]));
  return clear[handle] === true || clear[handle] === 1n;
}

async function expectDenied(name, who, handle) {
  let code = "decryption succeeded";
  try {
    await decrypt(who, handle);
  } catch (e) {
    code = e?.code ?? e?.message;
  }
  console.log(`      result: ${code}`);
  check(name, code === "NOT_ENTITLED");
}

const acl = (functionName, args) =>
  publicClient.readContract({ address: fheBsc.aclContractAddress, abi: aclAbi, functionName, args });

async function main() {
  const key = process.env.DEPLOYER_PRIVATE_KEY?.trim();
  if (!key) throw new Error("Missing DEPLOYER_PRIVATE_KEY");
  if ((await publicClient.getChainId()) !== 97) throw new Error("Not BSC testnet");
  const funder = actor(key.startsWith("0x") ? key : `0x${key}`);
  console.log(`Funder balance: ${formatEther(await publicClient.getBalance({ address: funder.address }))} tBNB`);

  const members = Array.from({ length: 5 }, () => actor(generatePrivateKey()));
  const outsider = actor(generatePrivateKey());

  for (let i = 0; i < 5; i++) {
    const hash = await funder.wallet.sendTransaction({ to: members[i].address, value: parseEther("0.004"), gasPrice: GAS_PRICE });
    await wait(`fund member ${i}`, hash);
  }

  const block = await publicClient.getBlock();
  const createHash = await funder.wallet.writeContract({
    address: CONTRACT, abi, functionName: "createGroup", gasPrice: GAS_PRICE,
    args: [members.map((m) => m.address), block.timestamp + 3600n],
  });
  const created = await wait("createGroup", createHash);
  const groupId = parseEventLogs({ abi, eventName: "GroupCreated", logs: created.logs })[0].args.groupId;

  // Scripted test picks: 0 and 1 pick each other, 2 picks 0, 3 picks 4, 4 picks both 0 and 3 (breaks the rule).
  const picks = [[1], [0], [0], [4], [0, 3]];
  for (let i = 0; i < 5; i++) {
    const others = [0, 1, 2, 3, 4].filter((j) => j !== i);
    const { encryptedValues, inputProof } = await retry(() =>
      members[i].sdk.encrypt({
        values: others.map((j) => ({ type: "ebool", value: picks[i].includes(j) })),
        contractAddress: CONTRACT,
        userAddress: members[i].address,
      }),
    );
    const hash = await retry(() =>
      members[i].wallet.writeContract({
        address: CONTRACT, abi, functionName: "submit", gasPrice: GAS_PRICE,
        args: [groupId, encryptedValues, inputProof],
      }),
    );
    await wait(`submit member ${i}`, hash);
  }

  const computeHash = await retry(() =>
    funder.wallet.writeContract({ address: CONTRACT, abi, functionName: "computeMatches", gasPrice: GAS_PRICE, args: [groupId] }),
  );
  await wait("computeMatches", computeHash);

  const match = (a, b) =>
    retry(() =>
      publicClient.readContract({ address: CONTRACT, abi, functionName: "getMatch", args: [groupId, members[a].address, members[b].address] }),
    );
  const pair01 = await match(0, 1);
  const pair34 = await match(3, 4);
  const pair02 = await match(0, 2);

  check("member 0 decrypts pair (0,1): mutual match", (await decrypt(members[0], pair01)) === true);
  check("member 1 decrypts pair (0,1): mutual match", (await decrypt(members[1], pair01)) === true);
  check("one-sided pick (0,2) is not a match", (await decrypt(members[2], pair02)) === false);
  check("two YES voids member 4: pair (3,4) is not a match", (await decrypt(members[3], pair34)) === false);

  await expectDenied("third member cannot decrypt pair (0,1)", members[2], pair01);
  await expectDenied("outsider cannot decrypt pair (0,1)", outsider, pair01);

  // Stored choice of member 0 about member 1, read straight from storage (mapping at slot 2).
  const inner = (k, slot) => keccak256(encodeAbiParameters([{ type: "uint256" }, { type: "bytes32" }], [k, slot]));
  const slot2 = `0x${"2".padStart(64, "0")}`;
  const choice = await publicClient.getStorageAt({ address: CONTRACT, slot: inner(1n, inner(0n, inner(groupId, slot2))) });
  check("stored choice handle found", BigInt(choice) !== 0n);
  check("ACL: the chooser has no permission on the stored choice", (await acl("persistAllowed", [choice, members[0].address])) === false);
  check("ACL: the contract has permission on the stored choice", (await acl("persistAllowed", [choice, CONTRACT])) === true);
  await expectDenied("chooser cannot decrypt the stored choice", members[0], choice);
  await expectDenied("picked member cannot decrypt the stored choice", members[1], choice);
  check("stored choice is not publicly decryptable", (await acl("isAllowedForDecryption", [choice])) === false);
  check("match result is not publicly decryptable", (await acl("isAllowedForDecryption", [pair01])) === false);

  return groupId;
}

function save(groupId, error) {
  mkdirSync(new URL("../evidence/", import.meta.url), { recursive: true });
  const link = (h) => `[${h.slice(0, 10)}…](https://testnet.bscscan.com/tx/${h})`;
  const md = [
    "# BSC testnet end-to-end evidence",
    "",
    `Run: ${new Date().toISOString()}. Contract: \`${CONTRACT}\`. Group: ${groupId ?? "n/a"}. Result: **${error ? "FAILED" : "PASSED"}**.`,
    "",
    "Scripted picks by throwaway wallets: 0↔1, 2→0, 3→4, 4→0 and 3 (two picks, so both void).",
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
