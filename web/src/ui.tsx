import { AnimatePresence, motion } from "framer-motion";
import { useState, type ReactNode } from "react";

export function Card({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.section className="card" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay }}>
      {children}
    </motion.section>
  );
}

export function Shield({ state = "idle" }: { state?: "idle" | "busy" | "done" }) {
  return (
    <div className={`shield ${state}`} aria-hidden="true">
      <svg viewBox="0 0 120 120">
        <circle className="ring" cx="60" cy="60" r="54" />
        <path className="body" d="M60 16 94 29v27c0 24-15 40-34 48-19-8-34-24-34-48V29Z" />
        {state === "done" ? (
          <motion.path className="mark" d="m45 60 11 11 21-23" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7 }} />
        ) : (
          <path className="mark" d="M50 58v-7a10 10 0 0 1 20 0v7M46 58h28v20H46Z" />
        )}
      </svg>
    </div>
  );
}

export function Notice({ kind, text }: { kind: "error" | "success" | "info"; text: string }) {
  return (
    <AnimatePresence mode="wait">
      {text && (
        <motion.p key={text} role="status" className={`notice ${kind}`} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
          {text}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [status, setStatus] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Copied ✓");
    } catch {
      setStatus("Copy failed");
    }
    setTimeout(() => setStatus(""), 1600);
  };
  return (
    <button className="ghost" onClick={copy}>
      {status || label}
    </button>
  );
}

export function Busy({ text }: { text: string }) {
  return (
    <div className="busy" role="status">
      <Shield state="busy" />
      <div className="lines" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <p>{text}</p>
    </div>
  );
}
