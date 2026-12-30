import { createPublicClient, http, parseAbi, type Address } from "viem";
import { bscTestnet } from "viem/chains";
import deployment from "../../settlement.json";

export const CHAIN = bscTestnet;
export const RPC_URL = "https://bsc-testnet.bnbchain.org";
export const CONTRACT = deployment.address as Address;
export const BASE = deployment.base as Address;
export const QUOTE = deployment.quote as Address;
export const EXPLORER = "https://testnet.bscscan.com";

export const publicClient = createPublicClient({ chain: CHAIN, transport: http(RPC_URL) });

export const abi = parseAbi([
  "function createGroup(address[5] members, uint64 deadline) returns (uint256)",
  "function submit(uint256 id, bytes32[4] choices, bytes32 isBuy, bytes32 price, bytes32 amount, bytes proof)",
  "function settle(uint256 id, uint8 count)",
  "function withdraw(uint256 id)",
  "function getTrade(uint256 id, uint256 a, uint256 b) view returns ((bytes32 matched, bytes32 fill, bytes32 price))",
  "function getGroup(uint256 id) view returns ((address[5] members, uint64 deadline, uint8 submittedMask, uint8 withdrawnMask, uint8 settledPairs))",
  "event GroupCreated(uint256 indexed groupId, address indexed creator, address[5] members, uint64 deadline)",
]);
export const tokenAbi = parseAbi([
  "function faucet()",
  "function setOperator(address operator, uint48 until)",
  "function isOperator(address holder, address spender) view returns (bool)",
  "function confidentialBalanceOf(address account) view returns (bytes32)",
]);

export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
