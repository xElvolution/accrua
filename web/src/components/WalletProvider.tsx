"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

interface WalletState {
  address: string | null;
  installed: boolean | null;
  connecting: boolean;
  error: string | null;
  connect: () => Promise<string | null>;
  disconnect: () => void;
  sign: (xdr: string) => Promise<string>;
}

const Ctx = createContext<WalletState | null>(null);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [installed, setInstalled] = useState<boolean | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const f = await import("@stellar/freighter-api");
        const c = await f.isConnected();
        if (!alive) return;
        setInstalled(Boolean(c.isConnected));
        const saved = localStorage.getItem("accrua.wallet");
        if (saved && c.isConnected) {
          const a = await f.getAddress();
          if (alive && a.address && a.address === saved) setAddress(a.address);
        }
      } catch {
        if (alive) setInstalled(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      const f = await import("@stellar/freighter-api");
      const c = await f.isConnected();
      if (!c.isConnected) {
        setInstalled(false);
        setError("Freighter is not installed in this browser.");
        return null;
      }
      setInstalled(true);
      const r = await f.requestAccess();
      if (r.error || !r.address) {
        setError(typeof r.error === "string" ? r.error : "Wallet connection was cancelled.");
        return null;
      }
      setAddress(r.address);
      localStorage.setItem("accrua.wallet", r.address);
      return r.address;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not connect wallet.");
      return null;
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null);
    localStorage.removeItem("accrua.wallet");
  }, []);

  const sign = useCallback(
    async (xdr: string) => {
      const f = await import("@stellar/freighter-api");
      const r = await f.signTransaction(xdr, {
        networkPassphrase: "Test SDF Network ; September 2015",
        address: address ?? undefined,
      });
      if (r.error) throw new Error(typeof r.error === "string" ? r.error : "Signing was rejected.");
      return r.signedTxXdr;
    },
    [address],
  );

  const value = useMemo(
    () => ({ address, installed, connecting, error, connect, disconnect, sign }),
    [address, installed, connecting, error, connect, disconnect, sign],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWallet() {
  const v = useContext(Ctx);
  if (!v) throw new Error("WalletProvider missing");
  return v;
}

export async function buildAndSend(
  sign: (xdr: string) => Promise<string>,
  body: { source: string; target: "vault" | "factory" | "usdc"; method: string; args?: Record<string, unknown>; vault?: string },
) {
  const b = await fetch("/api/tx/build", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const bj = await b.json();
  if (!b.ok) {
    const err = new Error(bj.error ?? "Could not build transaction") as Error & { code?: string };
    err.code = bj.code;
    throw err;
  }
  const signed = await sign(bj.xdr);
  const s = await fetch("/api/tx/submit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ xdr: signed }),
  });
  const sj = await s.json();
  if (!s.ok) throw new Error(sj.error ?? "Transaction failed");
  return { hash: sj.hash as string, simulated: bj.simulated };
}
