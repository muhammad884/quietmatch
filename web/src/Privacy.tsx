import { motion } from "framer-motion";
import { Card, Shield } from "./ui";

const flow = [
  ["Your device", "Your counterparty, side, price and amount are encrypted here, before anything is sent."],
  ["Blockchain", "The contract escrows test tokens and compares orders while they stay encrypted. It settles every pair the same way."],
  ["The pair only", "Each member of a pair can decrypt whether they traded, how much and at what price."],
];

const rows = [
  ["Your pick, side, limit price and amount", "Encrypted. No one is given access to decrypt them."],
  ["A pair's match, fill and trade price", "Only the two members of that pair."],
  ["Your token balances", "Only you."],
  ["Member addresses", "Public"],
  ["Who submitted or withdrew, and when", "Public"],
  ["Group creator and deadline", "Public"],
];

export default function Privacy({ onBack }: { onBack: () => void }) {
  return (
    <>
      <div className="hero">
        <Shield />
        <h1>How privacy works</h1>
      </div>
      <Card>
        {flow.map(([title, text], i) => (
          <motion.div key={title} className="flow" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 * i }}>
            <b>{i + 1}</b>
            <div>
              <h3>{title}</h3>
              <p className="muted">{text}</p>
            </div>
          </motion.div>
        ))}
      </Card>
      <Card delay={0.1}>
        <h2>What stays hidden, what does not</h2>
        {rows.map(([what, who]) => (
          <div key={what} className="who">
            <span>{what}</span>
            <b>{who}</b>
          </div>
        ))}
      </Card>
      <Card delay={0.15}>
        <h2>Know the limits</h2>
        <p>A matched pair learns about each other: the trade price is the midpoint, so it reveals the other limit to within 1. A partial fill reveals the smaller amount.</p>
        <p>If there is no trade, the pick was not mutual, or the side, price or funds did not fit.</p>
        <p>Someone who controls the other four wallets in a group can learn your pick. Only take part when you know who holds each wallet.</p>
        <p>Repeated groups with the same people can be used to probe a member's terms.</p>
        <p>Anyone can create a group and list your address. Not submitting is how you decline.</p>
        <p>Encryption does not stop one person from controlling several wallets.</p>
        <p className="muted">Network services can see IP addresses and requests. This is unaudited testnet software using test tokens with no value.</p>
        <button className="primary" onClick={onBack}>Back</button>
      </Card>
    </>
  );
}
