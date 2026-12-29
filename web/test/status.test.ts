import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLink, linkQuery, parseGroupId, readLink } from "../src/link.ts";
import { countdownParts, groupStatus, memberState, remainingSeconds } from "../src/status.ts";

const contract = "0xADfc56dE0dB387aA1759C46649AAf48bc792Ff24";

test("group IDs: valid and invalid", () => {
  assert.equal(parseGroupId("7"), 7n);
  for (const bad of ["", "0", "-1", "1.5", "abc", "0x1", " 1", "9".repeat(40)]) assert.equal(parseGroupId(bad), null);
});

test("invitation link holds only group, contract and chain", () => {
  const url = new URL(buildLink("https://example.test/", 3n, contract, 97));
  assert.deepEqual([...url.searchParams.keys()], ["group", "contract", "chain"]);
  assert.equal(readLink(url.search, contract, 97).id, 3n);
});

test("invitation link: wrong contract, wrong chain, bad ID, no link", () => {
  assert.ok(readLink("?group=1&contract=0x0000000000000000000000000000000000000001", contract, 97).error);
  assert.ok(readLink("?group=1&chain=56", contract, 97).error);
  assert.ok(readLink("?group=nope", contract, 97).error);
  assert.deepEqual(readLink("", contract, 97), {});
});

test("countdown follows block time and the contract deadline", () => {
  assert.equal(remainingSeconds(1000, 900, 0), 100);
  assert.equal(remainingSeconds(1000, 900, 40.9), 60);
  assert.equal(remainingSeconds(1000, 999, 5), 0);
  assert.deepEqual(countdownParts(90061), { days: 1, hours: 1, min: 1, sec: 1 });
});

test("status: open, expired, all submitted, computed", () => {
  assert.equal(groupStatus(false, 2, 10), "Open");
  assert.equal(groupStatus(false, 2, 0), "Ready to compute");
  assert.equal(groupStatus(false, 5, 10), "Ready to compute");
  assert.equal(groupStatus(true, 1, 0), "Computed");
});

test("member state uses submission status only", () => {
  assert.equal(memberState(false, false), "Waiting");
  assert.equal(memberState(false, true), "Submitted");
  assert.equal(memberState(true, true), "Completed");
  assert.equal(memberState(true, false), "Did not submit");
});

test("the address bar query passes the same checks as an invitation link", () => {
  const query = linkQuery(4n, contract, 97);
  assert.equal(readLink(query, contract, 97).id, 4n);
  assert.ok(readLink(query, "0x0000000000000000000000000000000000000001", 97).error);
});
