import { expect, test, type Page } from "@playwright/test";
import { chainState, CONTRACT, fakeWallet, MEMBERS, mockNetwork, OUTSIDER, type Chain } from "./fakes";

test.use({ contextOptions: { reducedMotion: "reduce" } });

async function open(page: Page, path: string, state: Chain = chainState(), account: string = MEMBERS[0]) {
  await mockNetwork(page.context(), state);
  await fakeWallet(page, account);
  await page.goto(path);
}

const connect = (page: Page) => page.getByRole("button", { name: "Connect wallet" }).first().click();
const emit = (page: Page, event: string) => page.evaluate((e) => (window as any).ethereum.emit(e), event);
const useAccount = (page: Page, account: string) => page.evaluate((a) => void ((window as any).ethereum.account = a), account);
const sent = (page: Page) => page.evaluate(() => (window as any).ethereum.sent as number);

test("a member who connects is offered four people and nobody", async ({ page }) => {
  await open(page, "/?group=1");
  await connect(page);
  await expect(page.getByRole("radio")).toHaveCount(5);
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
});

test("a wallet outside the group gets public information only", async ({ page }) => {
  await open(page, "/?group=1", chainState(), OUTSIDER);
  await connect(page);
  await expect(page.getByText("This wallet is not a member")).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);
});

test("submitting needs the address check and a second confirmation", async ({ page }) => {
  await open(page, "/?group=1");
  await connect(page);
  await page.getByRole("radio").first().check();
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await page.getByRole("checkbox").check();
  // A side, a price and an amount are also required.
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await page.getByRole("radio", { name: "I want to buy" }).check();
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await page.getByLabel(/price you pay/).fill("100");
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await page.getByLabel(/^Amount/).fill("10");
  await expect(page.getByText("1000 tUSD will be escrowed.")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Your choice cannot be changed after you submit.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Yes, encrypt and submit" })).toBeVisible();
  expect(await sent(page)).toBe(0);
});

for (const event of ["accountsChanged", "chainChanged", "disconnect"]) {
  test(`${event} ends the session and clears the choice`, async ({ page }) => {
    await open(page, "/?group=1");
    await connect(page);
    await page.getByRole("radio").first().check();
    await emit(page, event);
    await expect(page.getByText("Your wallet or network changed.")).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(0);
    await connect(page);
    await expect(page.getByRole("radio")).toHaveCount(5);
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  });
}

test("after switching accounts, membership is checked again", async ({ page }) => {
  await open(page, "/?group=1");
  await connect(page);
  await expect(page.getByRole("radio")).toHaveCount(5);
  await useAccount(page, OUTSIDER);
  await emit(page, "accountsChanged");
  await connect(page);
  await expect(page.getByText("This wallet is not a member")).toBeVisible();
});

test("a rejected connection is reported and nothing is connected", async ({ page }) => {
  await mockNetwork(page.context(), chainState());
  await fakeWallet(page, MEMBERS[0], { rejectConnect: true });
  await page.goto("/");
  await connect(page);
  await expect(page.getByText("Request was rejected in your wallet.")).toBeVisible();
  await expect(page.getByText("Connect your wallet to create a group.")).toBeVisible();
});

test("without a wallet the app offers to open MetaMask", async ({ page }) => {
  await mockNetwork(page.context(), chainState());
  await page.goto("/");
  await expect(page.getByText("No wallet in this browser.")).toBeVisible();
});

test("unknown group", async ({ page }) => {
  await open(page, "/?group=7");
  await expect(page.getByText("No group exists with this ID.")).toBeVisible();
});

test("invitation links for another contract or network are refused", async ({ page }) => {
  await open(page, "/?group=1&contract=0x0000000000000000000000000000000000000001&chain=97");
  await expect(page.getByText("This invitation is for a different contract.")).toBeVisible();
  await page.goto(`/?group=1&contract=${CONTRACT}&chain=56`);
  await expect(page.getByText("This invitation is for a different network.")).toBeVisible();
});

test("an open group shows who submitted and a countdown", async ({ page }) => {
  await open(page, "/?group=1", chainState({ submitted: [false, true, false, false, false] }));
  await expect(page.getByText("1 of 5 submitted")).toBeVisible();
  await expect(page.getByText("Submitted", { exact: true })).toHaveCount(1);
  await expect(page.getByText("Waiting", { exact: true })).toHaveCount(4);
  await expect(page.getByText("sec", { exact: true })).toBeVisible();
});

test("an expired group can be settled", async ({ page }) => {
  await open(page, "/?group=1", chainState({ expired: true }));
  await connect(page);
  await expect(page.getByText("The deadline has passed.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Settle trades (4 transactions)" })).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);
});

test("no result is shown unless decryption succeeds", async ({ page }) => {
  await open(page, "/?group=1", chainState({ settled: true, submitted: [true, true, false, false, false] }));
  await expect(page.getByText("Did not submit")).toHaveCount(3);
  await connect(page);
  await page.getByRole("button", { name: "Decrypt my results" }).click();
  // The relayer is blocked and the wallet refuses to sign, so decryption cannot complete.
  await page.waitForTimeout(8000);
  await expect(page.getByText(/Traded|No trade/)).toHaveCount(0);
  await emit(page, "accountsChanged");
  await expect(page.getByText(/Traded|No trade/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Decrypt my results" })).toHaveCount(0);
});

test("creating a group asks for confirmation, and a rejected transaction is not a success", async ({ page }) => {
  await open(page, "/");
  await connect(page);
  const inputs = page.getByPlaceholder("0x…");
  for (let i = 1; i < 5; i++) await inputs.nth(i).fill(MEMBERS[i]);
  await page.getByRole("button", { name: "Create group" }).click();
  await expect(page.getByText("A group cannot be edited after it is created.")).toBeVisible();
  expect(await sent(page)).toBe(0);
  await page.getByRole("button", { name: "Yes, create group" }).click();
  await expect(page.getByText("Request was rejected in your wallet.")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Group #/ })).toHaveCount(0);
});

test("a failed refresh is announced", async ({ page }) => {
  const state = chainState();
  await open(page, "/?group=1", state);
  await expect(page.getByText("0 of 5 submitted")).toBeVisible();
  state.down = true;
  await expect(page.getByText("The information shown may be out of date.")).toBeVisible({ timeout: 40_000 });
});

test("group screen fits a 360px phone", async ({ page }) => {
  await open(page, "/?group=1");
  await connect(page);
  await expect(page.getByRole("radio")).toHaveCount(5);
  const tooWide = await page.evaluate(
    () => [...document.querySelectorAll(".card, button, input, .option, .steps")].filter((e) => e.getBoundingClientRect().right > 361).length,
  );
  expect(tooWide).toBe(0);
});
