import { motion } from "framer-motion";
import { useState } from "react";
import { getAddress, isAddress, parseEventLogs, zeroAddress, type Address } from "viem";
import { abi, CONTRACT, publicClient } from "./chain";
import { WARNINGS } from "./logic";
import { Card, Notice } from "./ui";
import { friendlyError, type Session } from "./zama";

export default function CreateGroup({ session, onCreated }: { session: Session; onCreated: (id: bigint) => void }) {
  const [members, setMembers] = useState<string[]>([session.account, "", "", "", ""]);
  const [minutes, setMinutes] = useState(60);
  const [asset, setAsset] = useState("BTC/USDT");
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  const valid = members.map((m) => isAddress(m.trim()) && m.trim() !== zeroAddress);
  const unique = new Set(members.map((m) => m.trim().toLowerCase())).size === 5;
  const assetBytes = new TextEncoder().encode(asset.trim()).length;
  const ready = valid.every(Boolean) && unique && assetBytes > 0 && assetBytes <= 32;

  async function create() {
    setError("");
    setConfirming(false);
    try {
      const block = await publicClient.getBlock();
      const list = members.map((m) => getAddress(m.trim())) as [Address, Address, Address, Address, Address];
      setStage("Confirm in your wallet…");
      const hash = await session.walletClient.writeContract({
        address: CONTRACT,
        abi,
        functionName: "createGroup",
        args: [list, block.timestamp + BigInt(minutes * 60), asset.trim()],
      });
      setStage("Creating group…");
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") throw new Error("Transaction failed on-chain.");
      const [event] = parseEventLogs({ abi, eventName: "GroupCreated", logs: receipt.logs });
      onCreated(event.args.groupId);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setStage("");
    }
  }

  return (
    <Card delay={0.1}>
      <h2>Create a group</h2>
      <p className="muted">Five wallets. {WARNINGS.create}</p>
      <p className="notice warn small">{WARNINGS.repeated}</p>
      {members.map((m, i) => (
        <motion.label key={i} className="member-input" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
          <span>Member {i + 1}</span>
          <input
            value={m}
            placeholder="0x…"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className={m ? (valid[i] ? "ok" : "bad") : ""}
            onChange={(e) => { setMembers(members.map((x, j) => (j === i ? e.target.value : x))); setConfirming(false); }}
          />
        </motion.label>
      ))}
      {members.every(Boolean) && !unique && <Notice kind="error" text="Each address must be different." />}
      <label className="member-input">
        <span>Asset (public)</span>
        <input value={asset} maxLength={32} onChange={(e) => { setAsset(e.target.value); setConfirming(false); }} />
      </label>
      <label className="member-input">
        <span>Deadline</span>
        <select value={minutes} onChange={(e) => { setMinutes(Number(e.target.value)); setConfirming(false); }}>
          <option value={15}>15 minutes</option>
          <option value={60}>1 hour</option>
          <option value={1440}>1 day</option>
          <option value={4320}>3 days</option>
        </select>
      </label>
      {confirming && <p className="notice warn">Check all five addresses. A group cannot be edited after it is created.</p>}
      <button className="primary" disabled={!ready || !!stage} onClick={() => (confirming ? create() : setConfirming(true))}>
        {stage || (confirming ? "Yes, create group" : "Create group")}
      </button>
      <Notice kind="error" text={error} />
    </Card>
  );
}
