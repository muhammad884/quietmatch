/** Pure frontend rules, kept free of wallet and SDK code so they can be tested. */
export function redact(text: string): string {
  return text.replace(/0x[0-9a-fA-F]{16,}/g, "[data]");
}

/** Underlying reasons of an SDK error, without hex data or boolean values. */
export function causes(e: unknown): string {
  const found: string[] = [];
  let next = (e as { cause?: unknown })?.cause;
  for (let depth = 0; next && depth < 4; depth++) {
    const err = next as { name?: string; code?: string; message?: string; cause?: unknown };
    const message = typeof next === "string" ? next : (err.message ?? "").split("\n")[0];
    const line = [err.code ?? err.name, message].filter(Boolean).join(": ");
    const safe = redact(line).replace(/\b(true|false)\b/g, "[value]").slice(0, 120);
    if (safe && !found.includes(safe)) found.push(safe);
    next = err.cause;
  }
  return found.join(" | ");
}

/** Short, safe message. Never includes addresses, handles, calldata, choices or results. */
export function friendlyError(e: unknown): string {
  const text = (e as { shortMessage?: string })?.shortMessage ?? (e as { message?: string })?.message ?? "";
  if (/reject|denied/i.test(text)) return "Request was rejected in your wallet.";
  if (/insufficient funds/i.test(text)) return "Not enough tBNB to pay gas.";
  const message = redact(text).slice(0, 180) || "Something went wrong. Please try again.";
  const why = causes(e);
  return why ? `${message} (${why})` : message;
}

/** A wallet or network change must end the session. Returns a function that removes the listeners. */
export function watchWallet(
  wallet: { on: (e: any, f: () => void) => void; removeListener: (e: any, f: () => void) => void },
  reset: () => void,
): () => void {
  const events = ["accountsChanged", "chainChanged", "disconnect"];
  events.forEach((e) => wallet.on(e, reset));
  return () => events.forEach((e) => wallet.removeListener(e, reset));
}

export function canDecrypt(memberIndex: number, computed: boolean): boolean {
  return computed && memberIndex >= 0 && memberIndex < 5;
}

/** Throws unless every result came back, so a missing value is never shown as "no mutual match". */
export function matchedMembers<T>(others: T[], handles: string[], clear: Record<string, unknown>): T[] {
  return others.filter((_, i) => {
    const value = clear[handles[i]];
    if (value === true || value === 1n) return true;
    if (value === false || value === 0n) return false;
    throw new Error("Decryption did not return every result. Please try again.");
  });
}

export const WARNINGS = {
  wallets: "I checked the full addresses and I know who holds each wallet. Someone controlling the other four could learn my pick.",
  repeated: "Be careful with repeated groups: each new group with the same people lets someone test one more person. Only join groups whose members you trust.",
  create: "Addresses are public on-chain. Members cannot decline being listed, but they can choose not to submit.",
  join: "Anyone can list your address in a group. If you do not recognise every address, do not submit.",
  stale: "Could not refresh. The information shown may be out of date.",
};
