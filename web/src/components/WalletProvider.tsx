"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { NETWORK_PASSPHRASE } from "@/lib/config";
import { WalletModal } from "./WalletModal";

export type WalletMode = "freighter" | "local" | null;

export interface X402SignerLike {
  address: string;
  signAuthEntry: (
    entryXdr: string,
    opts?: { networkPassphrase?: string; address?: string },
  ) => Promise<{ signedAuthEntry: string; signerAddress?: string }>;
  signTransaction: (
    txXdr: string,
    opts?: { networkPassphrase?: string; address?: string },
  ) => Promise<{ signedTxXdr: string; signerAddress?: string }>;
}

interface WalletState {
  address: string | null;
  mode: WalletMode;
  installed: boolean | null;
  networkWarning: string | null;
  connecting: boolean;
  setupStep: string | null;
  error: string | null;
  modalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  clearError: () => void;
  connect: () => Promise<string | null>;
  connectFreighter: () => Promise<string | null>;
  createLocalWallet: () => Promise<string | null>;
  importLocalSecret: (secret: string) => Promise<string | null>;
  exportLocalSecret: () => string | null;
  disconnect: () => void;
  sign: (xdr: string) => Promise<string>;
  getX402Signer: () => Promise<X402SignerLike>;
  refreshNetwork: () => Promise<void>;
}

const STORAGE_ADDR = "accrua.wallet";
const STORAGE_MODE = "accrua.walletMode";
const STORAGE_LOCAL_SECRET = "accrua.localSecret";

const Ctx = createContext<WalletState | null>(null);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [mode, setMode] = useState<WalletMode>(null);
  const [installed, setInstalled] = useState<boolean | null>(null);
  const [networkWarning, setNetworkWarning] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [setupStep, setSetupStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const localSecretRef = useRef<string | null>(null);

  const checkFreighterNetwork = useCallback(async () => {
    try {
      const f = await import("@stellar/freighter-api");
      const n = await f.getNetwork();
      if (n.network && n.network !== "TESTNET") {
        setNetworkWarning(
          `Freighter is currently set to ${n.network}. Switch Freighter to TESTNET to sign Accrua transactions.`,
        );
      } else {
        setNetworkWarning(null);
      }
    } catch {
      // ignore if extension is unavailable
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      // 1. Restore saved Browser Testnet Wallet immediately if active
      try {
        const savedMode = localStorage.getItem(STORAGE_MODE);
        const savedSecret = localStorage.getItem(STORAGE_LOCAL_SECRET);
        if (savedMode === "local" && savedSecret) {
          const { Keypair } = await import("@stellar/stellar-sdk");
          const kp = Keypair.fromSecret(savedSecret);
          if (alive) {
            localSecretRef.current = savedSecret;
            setAddress(kp.publicKey());
            setMode("local");
            setNetworkWarning(null);
          }
        }
      } catch {
        // ignore invalid saved local secret
      }

      // 2. Detect Freighter & restore Freighter session if active
      try {
        const f = await import("@stellar/freighter-api");
        const c = await f.isConnected();
        if (!alive) return;
        setInstalled(Boolean(c.isConnected));
        const savedMode = localStorage.getItem(STORAGE_MODE);
        const savedAddr = localStorage.getItem(STORAGE_ADDR);
        if (savedAddr && (!savedMode || savedMode === "freighter") && c.isConnected) {
          const a = await f.getAddress();
          if (alive && a.address && a.address === savedAddr) {
            setAddress(a.address);
            setMode("freighter");
            await checkFreighterNetwork();
          }
        }
      } catch {
        if (alive) setInstalled(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [checkFreighterNetwork]);

  const openModal = useCallback(() => {
    setError(null);
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const connectFreighter = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      const f = await import("@stellar/freighter-api");
      const c = await f.isConnected();
      setInstalled(Boolean(c.isConnected));

      // Still attempt requestAccess() in case extension content-script injection lagged
      const r = await f.requestAccess();
      if (r.error || !r.address) {
        if (!c.isConnected) {
          setError(
            "Freighter extension was not detected in this browser. Install it at freighter.app or use the Instant Stellar Testnet Wallet below.",
          );
        } else {
          setError(typeof r.error === "string" ? r.error : "Freighter connection was cancelled.");
        }
        return null;
      }
      setInstalled(true);
      setAddress(r.address);
      setMode("freighter");
      localStorage.setItem(STORAGE_ADDR, r.address);
      localStorage.setItem(STORAGE_MODE, "freighter");
      await checkFreighterNetwork();
      return r.address;
    } catch (e) {
      setInstalled(false);
      setError(
        e instanceof Error && e.message
          ? e.message
          : "Freighter extension was not detected. Install Freighter or create an Instant Testnet Wallet below.",
      );
      return null;
    } finally {
      setConnecting(false);
    }
  }, [checkFreighterNetwork]);

  const signWithLocalSecret = useCallback(async (secret: string, xdrStr: string) => {
    const { Keypair, TransactionBuilder } = await import("@stellar/stellar-sdk");
    const kp = Keypair.fromSecret(secret);
    const tx = TransactionBuilder.fromXDR(xdrStr, NETWORK_PASSPHRASE);
    tx.sign(kp);
    return tx.toXDR();
  }, []);

  const createLocalWallet = useCallback(async () => {
    setConnecting(true);
    setError(null);
    setNetworkWarning(null);
    try {
      setSetupStep("Generating Ed25519 Stellar keypair...");
      const { Keypair } = await import("@stellar/stellar-sdk");
      const kp = Keypair.random();
      const pub = kp.publicKey();
      const sec = kp.secret();

      localSecretRef.current = sec;
      localStorage.setItem(STORAGE_LOCAL_SECRET, sec);
      localStorage.setItem(STORAGE_ADDR, pub);
      localStorage.setItem(STORAGE_MODE, "local");
      setAddress(pub);
      setMode("local");

      setSetupStep("Funding 10,000 Testnet XLM via Stellar Friendbot...");
      try {
        await fetch("https://friendbot.stellar.org/?addr=" + pub);
      } catch {
        // User can retry via modal quick action
      }

      // Wait briefly for Soroban RPC / Horizon to index the brand-new account
      await new Promise((res) => setTimeout(res, 1500));

      setSetupStep("Activating Test USDC trustline on Stellar Testnet...");
      let trustOk = false;
      for (let attempt = 0; attempt < 2 && !trustOk; attempt++) {
        try {
          await buildAndSend((x) => signWithLocalSecret(sec, x), {
            source: pub,
            target: "usdc",
            method: "trust",
          });
          trustOk = true;
        } catch {
          if (attempt === 0) await new Promise((res) => setTimeout(res, 1800));
        }
      }

      if (trustOk) {
        setSetupStep("Minting 50.00 Test USDC from faucet...");
        try {
          await fetch("/api/faucet", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ address: pub }),
          });
        } catch {
          // User can retry from modal
        }
      }

      setSetupStep(null);
      return pub;
    } catch (e) {
      setSetupStep(null);
      setError(e instanceof Error ? e.message : "Could not create Testnet wallet.");
      return null;
    } finally {
      setConnecting(false);
    }
  }, [signWithLocalSecret]);

  const importLocalSecret = useCallback(async (secret: string) => {
    setConnecting(true);
    setError(null);
    setNetworkWarning(null);
    try {
      const { Keypair } = await import("@stellar/stellar-sdk");
      const kp = Keypair.fromSecret(secret.trim());
      const pub = kp.publicKey();
      localSecretRef.current = secret.trim();
      localStorage.setItem(STORAGE_LOCAL_SECRET, secret.trim());
      localStorage.setItem(STORAGE_ADDR, pub);
      localStorage.setItem(STORAGE_MODE, "local");
      setAddress(pub);
      setMode("local");
      return pub;
    } catch {
      setError("Invalid Stellar secret key. Enter a valid Testnet secret key starting with S.");
      return null;
    } finally {
      setConnecting(false);
    }
  }, []);

  const exportLocalSecret = useCallback(() => {
    if (localSecretRef.current) return localSecretRef.current;
    try {
      return localStorage.getItem(STORAGE_LOCAL_SECRET);
    } catch {
      return null;
    }
  }, []);

  const connect = useCallback(async () => {
    if (address) return address;
    openModal();
    return null;
  }, [address, openModal]);

  const disconnect = useCallback(() => {
    setAddress(null);
    setMode(null);
    setNetworkWarning(null);
    setError(null);
    localSecretRef.current = null;
    try {
      localStorage.removeItem(STORAGE_ADDR);
      localStorage.removeItem(STORAGE_MODE);
      localStorage.removeItem(STORAGE_LOCAL_SECRET);
    } catch {
      // ignore
    }
  }, []);

  const sign = useCallback(
    async (xdrStr: string) => {
      if (mode === "local") {
        const sec = localSecretRef.current ?? localStorage.getItem(STORAGE_LOCAL_SECRET);
        if (!sec) throw new Error("Local Testnet wallet key is missing. Reconnect your wallet.");
        return signWithLocalSecret(sec, xdrStr);
      }
      const f = await import("@stellar/freighter-api");
      const r = await f.signTransaction(xdrStr, {
        networkPassphrase: NETWORK_PASSPHRASE,
        address: address ?? undefined,
      });
      if (r.error) throw new Error(typeof r.error === "string" ? r.error : "Signing was rejected.");
      return r.signedTxXdr;
    },
    [address, mode, signWithLocalSecret],
  );

  const getX402Signer = useCallback(async (): Promise<X402SignerLike> => {
    if (mode === "local") {
      const sec = localSecretRef.current ?? localStorage.getItem(STORAGE_LOCAL_SECRET);
      if (!sec) throw new Error("Local Testnet wallet key is missing. Reconnect your wallet.");
      const { createEd25519Signer } = await import("@x402/stellar");
      return createEd25519Signer(sec, "stellar:testnet") as unknown as X402SignerLike;
    }
    const f = await import("@stellar/freighter-api");
    const addr = address ?? (await f.getAddress()).address;
    if (!addr) throw new Error("Connect your Stellar wallet first.");
    return {
      address: addr,
      signAuthEntry: async (entryXdr: string, opts?: { networkPassphrase?: string; address?: string }) => {
        const r = await f.signAuthEntry(entryXdr, {
          networkPassphrase: opts?.networkPassphrase ?? NETWORK_PASSPHRASE,
          address: addr,
        });
        if (r.error || !r.signedAuthEntry) {
          throw new Error(typeof r.error === "string" ? r.error : "Signature rejected");
        }
        return { signedAuthEntry: r.signedAuthEntry, signerAddress: r.signerAddress };
      },
      signTransaction: async (txXdr: string, opts?: { networkPassphrase?: string; address?: string }) => {
        const r = await f.signTransaction(txXdr, {
          networkPassphrase: opts?.networkPassphrase ?? NETWORK_PASSPHRASE,
          address: addr,
        });
        if (r.error) throw new Error(typeof r.error === "string" ? r.error : "Signature rejected");
        return { signedTxXdr: r.signedTxXdr, signerAddress: r.signerAddress };
      },
    };
  }, [address, mode]);

  const value = useMemo(
    () => ({
      address,
      mode,
      installed,
      networkWarning,
      connecting,
      setupStep,
      error,
      modalOpen,
      openModal,
      closeModal,
      clearError,
      connect,
      connectFreighter,
      createLocalWallet,
      importLocalSecret,
      exportLocalSecret,
      disconnect,
      sign,
      getX402Signer,
      refreshNetwork: checkFreighterNetwork,
    }),
    [
      address,
      mode,
      installed,
      networkWarning,
      connecting,
      setupStep,
      error,
      modalOpen,
      openModal,
      closeModal,
      clearError,
      connect,
      connectFreighter,
      createLocalWallet,
      importLocalSecret,
      exportLocalSecret,
      disconnect,
      sign,
      getX402Signer,
      checkFreighterNetwork,
    ],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <WalletModal />
    </Ctx.Provider>
  );
}

export function useWallet() {
  const v = useContext(Ctx);
  if (!v) throw new Error("WalletProvider missing");
  return v;
}

export async function buildAndSend(
  sign: (xdr: string) => Promise<string>,
  body: {
    source: string;
    target: "vault" | "factory" | "usdc";
    method: string;
    args?: Record<string, unknown>;
    vault?: string;
  },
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
