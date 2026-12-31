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
        <p><b>Your counterparty:</b> a trade shows roughly their price limit, and on a partial fill their amount.</p>
        <p><b>Know your group:</b> whoever holds the other four wallets can learn your pick. Not submitting is how you decline.</p>
        <p><b>Repeated groups:</b> they can be used to probe your terms.</p>
        <p className="muted">Unaudited testnet software. Network services can see your IP address.</p>
        <button className="primary" onClick={onBack}>Back</button>
      </Card>
    </>
  );
}
