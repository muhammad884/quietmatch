import { createPublicClient, http, parseAbi, type Address } from "viem";
import { bscTestnet } from "viem/chains";
import deployment from "../../deployment.json";

export const CHAIN = bscTestnet;
export const RPC_URL = "https://bsc-testnet.bnbchain.org";
export const CONTRACT = deployment.address as Address;
export const EXPLORER = "https://testnet.bscscan.com";

export const publicClient = createPublicClient({ chain: CHAIN, transport: http(RPC_URL) });

export const abi = parseAbi([
  "function createGroup(address[5] members, uint64 deadline, string asset) returns (uint256)",
  "function getAsset(uint256 groupId) view returns (string)",
  "function submit(uint256 groupId, bytes32[4] choices, bytes32 isBuy, bytes32 price, bytes inputProof)",
  "function computeMatches(uint256 groupId)",
  "function getMatch(uint256 groupId, address a, address b) view returns (bytes32)",
  "function getGroup(uint256 groupId) view returns (address[5] members, uint64 deadline, uint8 submittedCount, bool computed)",
  "function hasSubmitted(uint256 groupId, address member) view returns (bool)",
  "event GroupCreated(uint256 indexed groupId, address indexed creator, address[5] members, uint64 deadline, string asset)",
]);

export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
