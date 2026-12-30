import type { BrowserContext, Page } from "@playwright/test";
import { decodeFunctionData, encodeFunctionResult, parseAbi } from "viem";
import deployment from "../../deployment.json" with { type: "json" };

export const CONTRACT = deployment.address;
export const MEMBERS = ["1", "2", "3", "4", "5"].map((d) => `0x${d.repeat(40)}`) as `0x${string}`[];
export const OUTSIDER = `0x${"9".repeat(40)}`;

const abi = parseAbi([
  "function getGroup(uint256 groupId) view returns (address[5] members, uint64 deadline, uint8 submittedCount, bool computed)",
  "function getAsset(uint256 groupId) view returns (string)",
  "function hasSubmitted(uint256 groupId, address member) view returns (bool)",
  "function getMatch(uint256 groupId, address a, address b) view returns (bytes32)",
]);

export type Chain = { computed: boolean; expired: boolean; submitted: boolean[]; down: boolean };

export function chainState(over: Partial<Chain> = {}): Chain {
  return { computed: false, expired: false, submitted: [false, false, false, false, false], down: false, ...over };
}

/** Answers the RPC calls of the app from `state`. Group 1 exists. Every other request is blocked. */
export async function mockNetwork(context: BrowserContext, state: Chain) {
  const now = Math.floor(Date.now() / 1000);
  const answer = (method: string, params: any[]) => {
    if (method === "eth_chainId") return { result: "0x61" };
    if (method === "eth_blockNumber") return { result: "0x64" };
    if (method === "eth_getBlockByNumber")
      return { result: { number: "0x64", hash: `0x${"ab".repeat(32)}`, timestamp: `0x${now.toString(16)}`, transactions: [] } };
    if (method === "eth_call") {
      let call;
      try {
        call = decodeFunctionData({ abi, data: params[0].data });
      } catch {
        // The SDK also reads Zama protocol contracts (for example getVersion). They are not mocked.
        return { error: { code: 3, message: "execution reverted" } };
      }
      const { functionName, args } = call;
      if (args[0] !== 1n) return { error: { code: 3, message: "execution reverted" } };
      if (functionName === "getGroup") {
        const deadline = BigInt(state.expired ? now - 10 : now + 3600);
        const count = state.submitted.filter(Boolean).length;
        return { result: encodeFunctionResult({ abi, functionName, result: [MEMBERS as any, deadline, count, state.computed] }) };
      }
      if (functionName === "getAsset") return { result: encodeFunctionResult({ abi, functionName, result: "BTC/USDT" }) };
      if (functionName === "hasSubmitted") {
        const i = MEMBERS.findIndex((m) => m === String(args[1]).toLowerCase());
        return { result: encodeFunctionResult({ abi, functionName, result: state.submitted[i] }) };
      }
      return { result: encodeFunctionResult({ abi, functionName: "getMatch", result: `0x${"cd".repeat(32)}` }) };
    }
    return { error: { code: -32601, message: "not mocked" } };
  };

  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "localhost") return route.continue();
    if (!url.hostname.includes("bsc-testnet")) return route.abort();
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (state.down) return route.fulfill({ status: 500, headers, body: "down" });
    const body = route.request().postDataJSON();
    const reply = (r: any) => ({ jsonrpc: "2.0", id: r.id, ...answer(r.method, r.params ?? []) });
    await route.fulfill({ headers, contentType: "application/json", body: JSON.stringify(Array.isArray(body) ? body.map(reply) : reply(body)) });
  });
}

/** A minimal injected wallet. It never signs or sends: both are rejected like a user tapping "Cancel". */
export async function fakeWallet(page: Page, account: string, options: { rejectConnect?: boolean } = {}) {
  await page.addInitScript(
    ({ account, rejectConnect }) => {
      const listeners: Record<string, ((value?: unknown) => void)[]> = {};
      const wallet = {
        account,
        sent: 0,
        emit(event: string) {
          // Same payloads as a real EIP-1193 wallet; the SDK reads them.
          const value = event === "accountsChanged" ? [wallet.account] : event === "chainChanged" ? "0x38" : { code: 4900 };
          [...(listeners[event] ?? [])].forEach((f) => f(value));
        },
        on(event: string, f: (value?: unknown) => void) {
          (listeners[event] ??= []).push(f);
        },
        removeListener(event: string, f: (value?: unknown) => void) {
          listeners[event] = (listeners[event] ?? []).filter((x) => x !== f);
        },
        async request({ method }: { method: string }) {
          const rejected = Object.assign(new Error("User rejected the request."), { code: 4001 });
          if (method === "eth_requestAccounts") {
            if (rejectConnect) throw rejected;
            return [wallet.account];
          }
          if (method === "eth_accounts") return [wallet.account];
          if (method === "eth_chainId") return "0x61";
          if (method === "wallet_switchEthereumChain") return null;
          if (method === "eth_sendTransaction" || method === "wallet_sendTransaction") {
            wallet.sent++;
            throw rejected;
          }
          if (method.startsWith("eth_sign") || method === "personal_sign") throw rejected;
          throw Object.assign(new Error("Unsupported method"), { code: 4200 });
        },
      };
      (window as any).ethereum = wallet;
    },
    { account, rejectConnect: !!options.rejectConnect },
  );
}
