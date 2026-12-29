/** Invitation links carry only public data: group ID, contract address and chain ID. */
export function parseGroupId(input: string): bigint | null {
  if (!/^[1-9]\d{0,30}$/.test(input)) return null;
  return BigInt(input);
}

export function linkQuery(id: bigint, contract: string, chainId: number): string {
  return `?group=${id}&contract=${contract}&chain=${chainId}`;
}

export function buildLink(base: string, id: bigint, contract: string, chainId: number): string {
  return base + linkQuery(id, contract, chainId);
}

export function readLink(search: string, contract: string, chainId: number): { id?: bigint; error?: string } {
  const q = new URLSearchParams(search);
  const group = q.get("group");
  if (group === null) return {};
  const linkContract = q.get("contract");
  const linkChain = q.get("chain");
  if (linkContract && linkContract.toLowerCase() !== contract.toLowerCase())
    return { error: "This invitation is for a different contract." };
  if (linkChain && linkChain !== String(chainId)) return { error: "This invitation is for a different network." };
  const id = parseGroupId(group);
  return id === null ? { error: "This invitation link has an invalid group ID." } : { id };
}
