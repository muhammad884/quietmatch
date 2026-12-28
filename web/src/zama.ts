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

export { friendlyError } from "./logic";
