import { MemoryStorage, ZamaSDK } from "@zama-fhe/sdk";
import { bscTestnet as fheBsc } from "@zama-fhe/sdk/chains";
import { createConfig } from "@zama-fhe/sdk/viem";
import { web } from "@zama-fhe/sdk/web";
import { createWalletClient, custom, type Address, type EIP1193Provider } from "viem";
import { CHAIN, publicClient } from "./chain";

export function getEthereum(): EIP1193Provider | undefined {
  return (window as unknown as { ethereum?: EIP1193Provider }).ethereum;
}

export function makeSession(account: Address) {
  const ethereum = getEthereum()!;
  const walletClient = createWalletClient({ account, chain: CHAIN, transport: custom(ethereum) });
  // MemoryStorage only: the SDK caches decrypted values in its storage, so nothing may persist on the device.
  const config = createConfig({
    chains: [fheBsc],
    publicClient,
    walletClient,
    ethereum,
    storage: new MemoryStorage(),
    permitStorage: new MemoryStorage(),
    relayers: { [fheBsc.id]: web() },
    telemetry: "off",
  });
  return { account, walletClient, sdk: new ZamaSDK(config) };
}

export type Session = ReturnType<typeof makeSession>;

/** Short, safe message. Never includes choices or results. */
export function friendlyError(e: unknown): string {
  const text = (e as { shortMessage?: string; message?: string })?.shortMessage ?? (e as Error)?.message ?? "";
  if (/reject|denied/i.test(text)) return "Request was rejected in your wallet.";
  if (/insufficient funds/i.test(text)) return "Not enough tBNB to pay gas.";
  return text.slice(0, 180) || "Something went wrong. Please try again.";
}
