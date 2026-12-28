import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { canDecrypt, friendlyError, matchedMembers, WARNINGS, watchWallet } from "../src/logic.ts";

const handle = "0x" + "ab".repeat(32);

test("account, network or disconnect events reset the session", () => {
  const wallet = new EventEmitter();
  let resets = 0;
  const stop = watchWallet(wallet, () => resets++);
  for (const e of ["accountsChanged", "chainChanged", "disconnect"]) wallet.emit(e);
  assert.equal(resets, 3);
  stop();
  wallet.emit("accountsChanged");
  assert.equal(resets, 3);
});

test("error messages hide handles, calldata and addresses", () => {
  const message = friendlyError(new Error(`not entitled ${handle} for 0xADfc56dE0dB387aA1759C46649AAf48bc792Ff24`));
  assert.ok(!/0x[0-9a-fA-F]{16}/.test(message));
  assert.equal(friendlyError({ shortMessage: "User rejected the request." }), "Request was rejected in your wallet.");
});

test("only members of a computed group are offered decryption", () => {
  assert.equal(canDecrypt(0, true), true);
  assert.equal(canDecrypt(-1, true), false);
  assert.equal(canDecrypt(0, false), false);
});

test("a result is never invented when decryption is incomplete", () => {
  assert.deepEqual(matchedMembers(["b", "c"], ["h1", "h2"], { h1: true, h2: 0n }), ["b"]);
  assert.throws(() => matchedMembers(["b"], ["h1"], {}));
});

test("privacy warnings are present and used by the screens", () => {
  assert.match(WARNINGS.repeated, /repeated groups/);
  assert.match(WARNINGS.wallets, /other four/);
  const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
  assert.match(read("GroupView.tsx"), /WARNINGS\.wallets/);
  assert.match(read("GroupView.tsx"), /WARNINGS\.repeated/);
  assert.match(read("CreateGroup.tsx"), /WARNINGS\.repeated/);
});

test("app source never writes to browser storage or the console", () => {
  const dir = new URL("../src/", import.meta.url);
  for (const file of readdirSync(dir)) {
    const source = readFileSync(new URL(file, dir), "utf8");
    assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB|console\./, file);
  }
});


test("error cause is shown without hex data or values", async () => {
  const { friendlyError } = await import("../src/logic.ts");
  const inner = new Error("fetch failed for 0x" + "ab".repeat(32) + " value true\nstack line");
  const message = friendlyError(new Error("Encryption failed", { cause: inner }));
  assert.match(message, /^Encryption failed \(Error: fetch failed for \[data\] value \[value\]\)$/);
  assert.equal(friendlyError(new Error("Encryption failed")), "Encryption failed");
});
