import "server-only";
import {
  BASE_FEE,
  Keypair,
  TransactionBuilder,
  authorizeEntry,
  contract,
  rpc,
  xdr,
} from "@stellar/stellar-sdk";
import { NETWORK_PASSPHRASE, RPC_URL } from "./config";

export function keypairFromEnv(name: string): Keypair {
  const v = process.env[name];
  if (!v) throw new Error("missing " + name);
  return Keypair.fromSecret(v);
}

/**
 * Signs Soroban authorization entries for a server held testnet key.
 * Implements the SEP-43 shape expected by the x402 Stellar client.
 */
export function authEntrySigner(kp: Keypair, address?: string) {
  return {
    address: address ?? kp.publicKey(),
    signAuthEntry: async (entryXdr: string, opts?: { networkPassphrase?: string }) => {
      const entry = xdr.SorobanAuthorizationEntry.fromXDR(entryXdr, "base64");
      const server = new rpc.Server(RPC_URL);
      const latest = await server.getLatestLedger();
      const signed = await authorizeEntry(
        entry,
        kp,
        latest.sequence + 60,
        opts?.networkPassphrase ?? NETWORK_PASSPHRASE,
      );
      return {
        signedAuthEntry: signed.toXDR("base64"),
        signerAddress: address ?? kp.publicKey(),
      };
    },
    signTransaction: async (txXdr: string, opts?: { networkPassphrase?: string }) => {
      const tx = TransactionBuilder.fromXDR(txXdr, opts?.networkPassphrase ?? NETWORK_PASSPHRASE);
      tx.sign(kp);
      return { signedTxXdr: tx.toXDR(), signerAddress: kp.publicKey() };
    },
  };
}

export async function invokeAs(
  kp: Keypair,
  contractId: string,
  method: string,
  args: Record<string, unknown>,
) {
  const c = await contract.Client.from({
    contractId,
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
    publicKey: kp.publicKey(),
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tx = await (c as any)[method](args, { fee: String(Number(BASE_FEE) * 100) });
  const sent = await tx.signAndSend({
    signTransaction: async (xdrStr: string) => {
      const t = TransactionBuilder.fromXDR(xdrStr, NETWORK_PASSPHRASE);
      t.sign(kp);
      return { signedTxXdr: t.toXDR() };
    },
  });
  return { hash: sent.sendTransactionResponse?.hash ?? sent.getTransactionResponse?.txHash ?? null, result: sent.result };
}
