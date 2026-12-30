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
  "function createGroup(address[5] members, uint64 deadline, string asset) returns (uint256)",
  "function submit(uint256 groupId, bytes32[4] choices, bytes32 isBuy, bytes32 price, bytes inputProof)",
  "function computeMatches(uint256 groupId)",
  "function getMatch(uint256 groupId, address a, address b) view returns (bytes32)",
  "event GroupCreated(uint256 indexed groupId, address indexed creator, address[5] members, uint64 deadline, string asset)",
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
    const hash = await funder.wallet.sendTransaction({ to: members[i].address, value: parseEther("0.006"), gasPrice: GAS_PRICE });
    await wait(`fund member ${i}`, hash);
  }

  const block = await publicClient.getBlock();
  const createHash = await funder.wallet.writeContract({
    address: CONTRACT, abi, functionName: "createGroup", gasPrice: GAS_PRICE,
    args: [members.map((m) => m.address), block.timestamp + 3600n, "BTC/USDT"],
  });
  const created = await wait("createGroup", createHash);
  const groupId = parseEventLogs({ abi, eventName: "GroupCreated", logs: created.logs })[0].args.groupId;

  // Scripted test picks: 0 and 1 pick each other, 2 picks 0, 3 picks 4, 4 picks both 0 and 3 (breaks the rule).
  const picks = [[1], [0], [0], [4], [0, 3]];
  for (let i = 0; i < 5; i++) await submit(members, i, groupId, picks[i], `submit member ${i}`);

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

  await checkMatrix("group A", groupId, members, outsider);

  // Group B: only members 0 and 1 submit, then the deadline passes.
  const before = await publicClient.getBlock();
  const deadline = before.timestamp + 240n;
  const createB = await funder.wallet.writeContract({
    address: CONTRACT, abi, functionName: "createGroup", gasPrice: GAS_PRICE,
    args: [members.map((m) => m.address), deadline, "BTC/USDT"],
  });
  const createdB = await wait("createGroup B (missing members)", createB);
  const groupB = parseEventLogs({ abi, eventName: "GroupCreated", logs: createdB.logs })[0].args.groupId;
  for (const i of [0, 1]) await submit(members, i, groupB, [1 - i], `submit B member ${i}`);
  console.log("Waiting for the group B deadline…");
  while ((await retry(() => publicClient.getBlock())).timestamp <= deadline) await sleep(10000);
  const computeB = await retry(() =>
    funder.wallet.writeContract({ address: CONTRACT, abi, functionName: "computeMatches", gasPrice: GAS_PRICE, args: [groupB] }),
  );
  await wait("computeMatches B", computeB);
  const handles = await checkMatrix("group B", groupB, members, outsider);
  check("group B: member 0 decrypts the mutual match", (await decrypt(members[0], handles["0-1"])) === true);
  check("group B: a pair with two missing members decrypts to no match", (await decrypt(members[2], handles["2-3"])) === false);
  await expectDenied("group B: member 4 cannot decrypt the missing pair (2,3)", members[4], handles["2-3"]);
  await expectDenied("group B: member 0 cannot decrypt the missing pair (2,3)", members[0], handles["2-3"]);

  // Group C: 0 and 1 pick each other, but the buyer's maximum (99) is below the seller's minimum (100).
  const deadlineC = (await publicClient.getBlock()).timestamp + 240n;
  const createC = await funder.wallet.writeContract({
    address: CONTRACT, abi, functionName: "createGroup", gasPrice: GAS_PRICE,
    args: [members.map((m) => m.address), deadlineC, "BTC/USDT"],
  });
  const createdC = await wait("createGroup C (price gap)", createC);
  const groupC = parseEventLogs({ abi, eventName: "GroupCreated", logs: createdC.logs })[0].args.groupId;
  await submit(members, 0, groupC, [1], "submit C member 0", 99n);
  await submit(members, 1, groupC, [0], "submit C member 1", 100n);
  console.log("Waiting for the group C deadline…");
  while ((await retry(() => publicClient.getBlock())).timestamp <= deadlineC) await sleep(10000);
  const computeC = await retry(() =>
    funder.wallet.writeContract({ address: CONTRACT, abi, functionName: "computeMatches", gasPrice: GAS_PRICE, args: [groupC] }),
  );
  await wait("computeMatches C", computeC);
  const pairC = await retry(() =>
    publicClient.readContract({ address: CONTRACT, abi, functionName: "getMatch", args: [groupC, members[0].address, members[1].address] }),
  );
  check("group C: mutual pick with a price gap is not a match", (await decrypt(members[0], pairC)) === false);

  return `${groupId}, ${groupB} and ${groupC}`;
}

/** Reads the on-chain permission list for all ten pairs and checks it against every test account. */
async function checkMatrix(label, groupId, members, outsider) {
  const handles = {};
  let exact = true;
  let publicNone = true;
  for (let a = 0; a < 5; a++) {
    for (let b = a + 1; b < 5; b++) {
      const h = await retry(() =>
        publicClient.readContract({ address: CONTRACT, abi, functionName: "getMatch", args: [groupId, members[a].address, members[b].address] }),
      );
      handles[`${a}-${b}`] = h;
      for (const [i, who] of [...members, outsider].entries()) {
        const allowed = await retry(() => acl("persistAllowed", [h, who.address]));
        if (allowed !== (i === a || i === b)) exact = false;
      }
      if (!(await retry(() => acl("persistAllowed", [h, CONTRACT])))) exact = false;
      if (await retry(() => acl("isAllowedForDecryption", [h]))) publicNone = false;
    }
  }
  check(`${label}: ten distinct result handles`, new Set(Object.values(handles)).size === 10);
  check(`${label}: ACL allows each result to its own pair and the contract only`, exact);
  check(`${label}: no result is publicly decryptable`, publicNone);
  return handles;
}

// Default terms: price 100; a member buys when picking a higher index and sells otherwise.
async function submit(members, i, groupId, picked, label, price = 100n) {
  const others = [0, 1, 2, 3, 4].filter((j) => j !== i);
  const { encryptedValues, inputProof } = await retry(() =>
    members[i].sdk.encrypt({
      values: [
        ...others.map((j) => ({ type: "ebool", value: picked.includes(j) })),
        { type: "ebool", value: picked[0] > i },
        { type: "euint32", value: price },
      ],
      contractAddress: CONTRACT,
      userAddress: members[i].address,
    }),
  );
  const hash = await retry(() =>
    members[i].wallet.writeContract({
      address: CONTRACT, abi, functionName: "submit", gasPrice: GAS_PRICE, args: [groupId, encryptedValues.slice(0, 4), encryptedValues[4], encryptedValues[5], inputProof],
    }),
  );
  await wait(label, hash);
}

function save(groupId, error) {
  mkdirSync(new URL("../evidence/", import.meta.url), { recursive: true });
  const link = (h) => `[${h.slice(0, 10)}…](https://testnet.bscscan.com/tx/${h})`;
  const md = [
    "# BSC testnet end-to-end evidence",
    "",
    `Run: ${new Date().toISOString()}. Contract: \`${CONTRACT}\`. Group: ${groupId ?? "n/a"}. Result: **${error ? "FAILED" : "PASSED"}**.`,
    "",
    "Real network run with throwaway wallets. Group A picks: 0↔1, 2→0, 3→4, 4→0 and 3 (two picks, so both void). Group B: only 0↔1 submit. Group C: 0↔1 with a price gap.",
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
