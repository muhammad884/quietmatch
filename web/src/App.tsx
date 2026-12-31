import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { getAddress, type Address } from "viem";
import { CHAIN, CONTRACT, EXPLORER, RPC_URL, short } from "./chain";
import CreateGroup from "./CreateGroup";
import GroupView from "./GroupView";
import Privacy from "./Privacy";
import { linkQuery, parseGroupId, readLink } from "./link";
import { watchWallet } from "./logic";
import { Card, Notice, Shield } from "./ui";
import { friendlyError, getEthereum, makeSession, type Session } from "./zama";

const initial = readLink(window.location.search, CONTRACT, CHAIN.id);

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(initial.error ?? "");
  const [groupId, setGroupId] = useState<bigint | null>(initial.id ?? null);
  const [input, setInput] = useState("");
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [walletNotice, setWalletNotice] = useState("");
  const walletLink = `https://link.metamask.io/dapp/${window.location.host}${window.location.pathname}${window.location.search}`;

  // A wallet or network change drops the SDK session, permits and any decrypted result.
  useEffect(() => {
    const ethereum = getEthereum();
    if (!ethereum) return;
    const reset = () =>
      setSession((old) => {
        if (old) setWalletNotice("Your wallet or network changed. Connect again to continue.");
        old?.sdk.terminate();
        return null;
      });
    return watchWallet(ethereum, reset);
  }, []);

  async function connect() {
    const ethereum = getEthereum();
    if (!ethereum) return setError("No wallet found. Open this site inside the MetaMask app browser.");
    setConnecting(true);
    setError("");
    setWalletNotice("");
    try {
      const [account] = (await ethereum.request({ method: "eth_requestAccounts" })) as Address[];
      const chainId = `0x${CHAIN.id.toString(16)}`;
      try {
        await ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] });
      } catch {
        await ethereum.request({
          method: "wallet_addEthereumChain",
          params: [{ chainId, chainName: "BNB Smart Chain Testnet", nativeCurrency: CHAIN.nativeCurrency, rpcUrls: [RPC_URL], blockExplorerUrls: [EXPLORER] }],
        });
      }
      setSession(makeSession(getAddress(account)));
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setConnecting(false);
    }
  }

  function open(id: bigint | null) {
    setGroupId(id);
    window.history.replaceState(null, "", id === null ? window.location.pathname : linkQuery(id, CONTRACT, CHAIN.id));
  }

  function openTyped() {
    const id = parseGroupId(input.trim());
    if (id === null) return setError("Enter a valid group ID, for example 1.");
    setError("");
    open(id);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="bg" aria-hidden="true"><i /><i /></div>
      <header>
        <button className="logo" onClick={() => { setShowPrivacy(false); open(null); }}>Quiet<span>Match</span></button>
        <button className="ghost" onClick={connect} disabled={connecting}>
          {session ? <><i className="dot" />{short(session.account)}</> : connecting ? "Connecting…" : "Connect wallet"}
        </button>
      </header>
      <main>
        <Notice kind="error" text={error} />
        <Notice kind="info" text={walletNotice} />
        {!getEthereum() && (
          <Card>
            <p>No wallet in this browser.</p>
            <a className="primary link" href={walletLink}>Open in MetaMask</a>
          </Card>
        )}
        <AnimatePresence mode="wait">
          <motion.div key={showPrivacy ? "privacy" : groupId === null ? "home" : String(groupId)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            {showPrivacy ? (
              <Privacy onBack={() => setShowPrivacy(false)} />
            ) : groupId === null ? (
              <>
                <div className="hero">
                  <Shield />
                  <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>Trade OTC without showing your hand</motion.h1>
                  <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                    Pick a counterparty, side, price and amount in private. A trade settles only when both sides fit.
                  </motion.p>
                </div>
                <Card>
                  <h2>Open a group</h2>
                  <div className="row">
                    <input value={input} inputMode="numeric" placeholder="Group ID" onChange={(e) => setInput(e.target.value)} />
                    <button className="primary" onClick={openTyped}>Open</button>
                  </div>
                </Card>
                {session ? (
                  <CreateGroup key={session.account} session={session} onCreated={open} />
                ) : (
                  <Card delay={0.1}>
                    <p>Connect your wallet to create a group.</p>
                    <button className="primary" onClick={connect} disabled={connecting}>Connect wallet</button>
                  </Card>
                )}
              </>
            ) : (
              <GroupView key={`${groupId}-${session?.account ?? ""}`} id={groupId} session={session} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
      <footer>
        <button className="ghost" onClick={() => { setShowPrivacy(true); window.scrollTo(0, 0); }}>How privacy works</button>
        <br />
        BNB Smart Chain testnet · <a href={`${EXPLORER}/address/${CONTRACT}`} target="_blank" rel="noreferrer">Contract</a>
      </footer>
    </MotionConfig>
  );
}
