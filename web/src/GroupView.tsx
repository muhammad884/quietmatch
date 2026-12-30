import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { isAddressEqual, type Address, type Hex } from "viem";
import { abi, BASE, CHAIN, CONTRACT, publicClient, QUOTE, short, tokenAbi } from "./chain";
import { buildLink } from "./link";
import { WARNINGS } from "./logic";
import { countdownParts, memberState, remainingSeconds } from "./status";
import { Busy, Card, CopyButton, Notice, Shield } from "./ui";
import { friendlyError, type Session } from "./zama";

type Group = {
  members: readonly Address[];
  deadline: bigint;
  count: number;
  settled: number;
  submitted: boolean[];
  withdrawn: boolean[];
  chainTime: number;
  readAt: number;
};

type Result = { other: Address; fill: bigint; price: bigint };

const ZERO = `0x${"0".repeat(64)}`;
const TOKENS = [BASE, QUOTE];
const MAX = 4294967295;
const isAmount = (v: string) => /^[1-9][0-9]{0,9}$/.test(v) && Number(v) <= MAX;

async function readGroup(id: bigint): Promise<Group> {
  const [g, block] = await Promise.all([
    publicClient.readContract({ address: CONTRACT, abi, functionName: "getGroup", args: [id] }),
    publicClient.getBlock(),
  ]);
  const submitted = g.members.map((_, i) => (g.submittedMask & (1 << i)) !== 0);
  const withdrawn = g.members.map((_, i) => (g.withdrawnMask & (1 << i)) !== 0);
  return { members: g.members, deadline: g.deadline, count: submitted.filter(Boolean).length, settled: g.settledPairs, submitted, withdrawn, chainTime: Number(block.timestamp), readAt: performance.now() };
}

/** Seconds left, based on the latest block time. The device clock is only used to measure elapsed time. */
function useRemaining(group: Group | null) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  if (!group) return 0;
  return remainingSeconds(Number(group.deadline), group.chainTime, (performance.now() - group.readAt) / 1000);
}

function Countdown({ seconds }: { seconds: number }) {
  const parts = Object.entries(countdownParts(seconds));
  return (
    <div className="countdown">
      {parts.map(([label, value]) => (
        <div key={label}>
          <motion.b key={value} initial={{ opacity: 0.2, y: -4 }} animate={{ opacity: 1, y: 0 }}>
            {String(value).padStart(2, "0")}
          </motion.b>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

export default function GroupView({ id, session }: { id: bigint; session: Session | null }) {
  const [group, setGroup] = useState<Group | null>(null);
  const [loadError, setLoadError] = useState("");
  const [choice, setChoice] = useState<number | null>(null); // member index, or -1 for nobody
  const [confirming, setConfirming] = useState(false);
  const [known, setKnown] = useState(false);
  const [buy, setBuy] = useState<boolean | null>(null);
  const [price, setPrice] = useState("");
  const [amount, setAmount] = useState("");
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [balances, setBalances] = useState<bigint[] | null>(null);

  const refresh = useCallback(async () => {
    try {
      setGroup(await readGroup(id));
      setLoadError("");
    } catch (e) {
      setLoadError(/UnknownGroup|revert/i.test(String(e)) ? "No group exists with this ID." : friendlyError(e));
    }
  }, [id]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 10_000);
    return () => clearInterval(t);
  }, [refresh]);

  const remaining = useRemaining(group);
  if (loadError && !group) return <Notice kind="error" text={loadError} />;
  if (!group) return <Busy text="Loading group…" />;

  const me = session ? group.members.findIndex((m) => isAddressEqual(m, session.account)) : -1;
  const allIn = group.count === 5;
  const expired = remaining === 0;
  const settled = group.settled === 10;
  const status = settled ? "Settled" : allIn || expired ? "Ready to settle" : "Open";
  const link = buildLink(window.location.origin + window.location.pathname, id, CONTRACT, CHAIN.id);
  const termsReady = choice === -1 || (buy !== null && isAmount(price) && isAmount(amount));

  async function run(task: () => Promise<void>) {
    setError("");
    try {
      await task();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setStage("");
      await refresh();
    }
  }

  async function confirmTx(hash: Hex) {
    setStage("Confirming on-chain…");
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error("Transaction failed on-chain.");
  }

  /** Test tokens and permission for the contract. Only the missing transactions are sent. */
  async function prepare() {
    for (const [i, token] of TOKENS.entries()) {
      const name = i === 0 ? "tBTC" : "tUSD";
      const account = session!.account;
      const balance = await publicClient.readContract({ address: token, abi: tokenAbi, functionName: "confidentialBalanceOf", args: [account] });
      if (balance === ZERO) {
        setStage(`Getting test ${name}… confirm in your wallet`);
        await confirmTx(await session!.walletClient.writeContract({ address: token, abi: tokenAbi, functionName: "faucet" }));
      }
      const allowed = await publicClient.readContract({ address: token, abi: tokenAbi, functionName: "isOperator", args: [account, CONTRACT] });
      if (!allowed) {
        setStage(`Allowing QuietSettle to escrow ${name}… confirm in your wallet`);
        const until = Math.floor(Date.now() / 1000) + 30 * 86400;
        await confirmTx(await session!.walletClient.writeContract({ address: token, abi: tokenAbi, functionName: "setOperator", args: [CONTRACT, until] }));
      }
    }
  }

  const submit = () =>
    run(async () => {
      if (!session || me < 0 || choice === null) return;
      setConfirming(false);
      await prepare();
      setStage("Encrypting your order on this device…");
      const trading = choice !== -1;
      const others = group.members.map((_, i) => i).filter((i) => i !== me);
      const { encryptedValues: v, inputProof } = await session.sdk.encrypt({
        values: [
          ...others.map((i) => ({ type: "ebool" as const, value: i === choice })),
          { type: "ebool" as const, value: trading && buy === true },
          { type: "euint32" as const, value: trading ? BigInt(price) : 0n },
          { type: "euint32" as const, value: trading ? BigInt(amount) : 0n },
        ],
        contractAddress: CONTRACT,
        userAddress: session.account,
      });
      setStage("Sending… confirm in your wallet");
      await confirmTx(
        await session.walletClient.writeContract({
          address: CONTRACT,
          abi,
          functionName: "submit",
          args: [id, v.slice(0, 4) as unknown as [Hex, Hex, Hex, Hex], v[4] as Hex, v[5] as Hex, v[6] as Hex, inputProof],
        }),
      );
      setChoice(null);
    });

  const settle = () =>
    run(async () => {
      if (!session) return;
      for (let done = group.settled; done < 10; done += 3) {
        setStage(`Settling, step ${Math.floor(done / 3) + 1} of 4… confirm in your wallet`);
        await confirmTx(await session.walletClient.writeContract({ address: CONTRACT, abi, functionName: "settle", args: [id, 3] }));
      }
    });

  const reveal = () =>
    run(async () => {
      if (!session || me < 0) return;
      setStage("Decrypting… sign the request in your wallet");
      // Pairs with a missing member were never computed.
      const others = [0, 1, 2, 3, 4].filter((i) => i !== me && group.submitted[i] && group.submitted[me]);
      const trades = await Promise.all(
        others.map((i) => publicClient.readContract({ address: CONTRACT, abi, functionName: "getTrade", args: [id, BigInt(Math.min(i, me)), BigInt(Math.max(i, me))] })),
      );
      const clear = trades.length
        ? await session.sdk.decryption.decryptValues(
            trades.flatMap((t) => [t.matched, t.fill, t.price].map((encryptedValue) => ({ encryptedValue, contractAddress: CONTRACT }))),
          )
        : {};
      const values = clear as Record<Hex, boolean | bigint | number>;
      setResults(
        others.flatMap((i, n) =>
          values[trades[n].matched] ? [{ other: group.members[i], fill: BigInt(values[trades[n].fill]), price: BigInt(values[trades[n].price]) }] : [],
        ),
      );
    });

  const showBalances = () =>
    run(async () => {
      if (!session) return;
      setStage("Decrypting your balances… sign the request in your wallet");
      const handles = await Promise.all(
        TOKENS.map((token) => publicClient.readContract({ address: token, abi: tokenAbi, functionName: "confidentialBalanceOf", args: [session.account] })),
      );
      const clear = (await session.sdk.decryption.decryptValues(
        handles.map((encryptedValue, i) => ({ encryptedValue, contractAddress: TOKENS[i] })),
      )) as Record<Hex, bigint | number>;
      setBalances(handles.map((h) => BigInt(clear[h])));
    });

  const withdraw = () =>
    run(async () => {
      if (!session) return;
      setStage("Withdrawing… confirm in your wallet");
      await confirmTx(await session.walletClient.writeContract({ address: CONTRACT, abi, functionName: "withdraw", args: [id] }));
      setBalances(null);
    });

  const step = settled ? 2 : expired || allIn ? 1 : 0;

  return (
    <>
      <ol className="steps">
        {["Submit", "Settle", "Results"].map((label, i) => (
          <li key={label} className={i === step ? "now" : i < step ? "past" : ""} aria-current={i === step ? "step" : undefined}>
            <b>{i < step ? "✓" : i + 1}</b>
            {label}
          </li>
        ))}
      </ol>
      <Notice kind="info" text={loadError ? WARNINGS.stale : ""} />
      <Card>
        <div className="row">
          <h2>Group #{String(id)} · tBTC/tUSD</h2>
          <motion.span key={status} className={`badge ${settled ? "done" : ""}`} initial={{ scale: 0.85 }} animate={{ scale: 1 }}>
            {status}
          </motion.span>
        </div>
        {!settled && (expired ? <p className="muted">The deadline has passed.</p> : <Countdown seconds={remaining} />)}
        <div className="row">
          <CopyButton value={String(id)} label="Copy group ID" />
          <CopyButton value={link} label="Copy invitation link" />
        </div>
      </Card>

      <Card delay={0.05}>
        <motion.h3 key={group.count} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          {group.count} of 5 submitted
        </motion.h3>
        <div className="progress">
          <motion.div animate={{ width: `${group.count * 20}%` }} transition={{ duration: 0.6 }} />
        </div>
        <ul className="members">
          {group.members.map((m, i) => {
            const state = memberState(settled, group.submitted[i]);
            return (
              <motion.li key={m} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <span>
                  {short(m)} {i === me && <em>you</em>}
                </span>
                <span className={`state ${state.toLowerCase()}`}>{state}</span>
              </motion.li>
            );
          })}
        </ul>
        <p className="muted small">Member addresses, submission status and transaction data are public.</p>
      </Card>

      <Card delay={0.1}>
        {stage ? (
          <Busy text={stage} />
        ) : !session ? (
          <p>Connect your wallet to take part.</p>
        ) : (
          <>
            {me < 0 && <p>This wallet is not a member of the group. You can only view public information.</p>}

            {me >= 0 && !settled && !group.submitted[me] && !expired && (
              <>
                <h3>Who do you want to deal with?</h3>
                <p className="muted">Pick one member or nobody. They only learn of it if they pick you too.</p>
                <p className="notice warn small">{WARNINGS.join}</p>
                <p className="notice warn small">{WARNINGS.repeated}</p>
                {[...group.members.map((m, i) => [i, m as string] as const).filter(([i]) => i !== me), [-1, "Nobody"] as const].map(([i, label]) => (
                  <motion.label key={i} whileTap={{ scale: 0.98 }} className={`option ${choice === i ? "selected" : ""}`}>
                    <input type="radio" name="choice" checked={choice === i} onChange={() => { setChoice(i); setConfirming(false); }} />
                    <span className="addr">{label}</span>
                  </motion.label>
                ))}
                {choice !== null && choice >= 0 && (
                  <>
                    {[true, false].map((side) => (
                      <label key={String(side)} className={`option ${buy === side ? "selected" : ""}`}>
                        <input type="radio" name="side" checked={buy === side} onChange={() => { setBuy(side); setConfirming(false); }} />
                        <span>{side ? "I want to buy" : "I want to sell"}</span>
                      </label>
                    ))}
                    <label className="member-input">
                      <span>{buy === false ? "Minimum price you accept" : "Maximum price you pay"} (tUSD, encrypted)</span>
                      <input inputMode="numeric" value={price} onChange={(e) => { setPrice(e.target.value.trim()); setConfirming(false); }} />
                    </label>
                    <label className="member-input">
                      <span>Amount (tBTC, encrypted)</span>
                      <input inputMode="numeric" value={amount} onChange={(e) => { setAmount(e.target.value.trim()); setConfirming(false); }} />
                    </label>
                    <p className="muted small">
                      {buy === true && isAmount(price) && isAmount(amount)
                        ? `${BigInt(price) * BigInt(amount)} tUSD will be escrowed. The faucet gives 1000000000.`
                        : "Your funds are escrowed until the group is settled."}
                    </p>
                  </>
                )}
                {choice !== null && choice >= 0 && (
                  <label className="check">
                    <input type="checkbox" checked={known} onChange={(e) => setKnown(e.target.checked)} />
                    <span>{WARNINGS.wallets}</span>
                  </label>
                )}
                <AnimatePresence>
                  {confirming && (
                    <motion.p className="notice warn" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                      Your choice cannot be changed after you submit.
                    </motion.p>
                  )}
                </AnimatePresence>
                <button className="primary" disabled={choice === null || !termsReady || (choice >= 0 && !known)} onClick={() => (confirming ? submit() : setConfirming(true))}>
                  {confirming ? "Yes, encrypt and submit" : "Continue"}
                </button>
              </>
            )}

            {me >= 0 && !settled && group.submitted[me] && !expired && !allIn && (
              <p>Your encrypted choice is in. Waiting for other members.</p>
            )}

            {!settled && (expired || allIn) && (
              <button className="primary" onClick={settle}>Settle trades ({Math.ceil((10 - group.settled) / 3)} transactions)</button>
            )}

            {me >= 0 && settled && group.submitted[me] && results === null && (
              <button className="primary" onClick={reveal}>Decrypt my results</button>
            )}

            {results !== null && (
              <motion.div className="result" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }}>
                <Shield state={results.length ? "done" : "idle"} />
                {results.length ? (
                  results.map((r) => (
                    <p key={r.other} className="match">
                      Traded {String(r.fill)} tBTC at {String(r.price)} tUSD with <b>{short(r.other)}</b>
                    </p>
                  ))
                ) : (
                  <p>No trade. The pick was not mutual, or the side, price or funds did not fit.</p>
                )}
              </motion.div>
            )}

            {me >= 0 && settled && group.submitted[me] && !group.withdrawn[me] && (
              <button className="primary" onClick={withdraw}>Withdraw my funds</button>
            )}

            {me >= 0 && (
              <button className="ghost" onClick={showBalances}>Show my balances</button>
            )}
            {balances && <p>{String(balances[0])} tBTC · {String(balances[1])} tUSD</p>}
          </>
        )}
        <Notice kind="error" text={error} />
      </Card>
    </>
  );
}
