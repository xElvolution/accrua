import Link from "next/link";
import { AppNav } from "@/components/AppNav";
import { AppOnboarding } from "@/components/AppOnboarding";

export default function AppShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--page)]">
      <AppNav />
      <AppOnboarding />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-[var(--hair)] bg-white py-5">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 text-[12px] text-[var(--muted)]">
          <span className="mono uppercase tracking-[0.12em]">Accrua Web App &middot; Stellar Testnet</span>
          <div className="flex items-center gap-4">
            <Link href="/" className="font-medium text-[var(--grey)] hover:text-[var(--ink)]">
              Marketing Overview
            </Link>
            <a
              href="https://stellar.expert/explorer/testnet"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-[var(--grey)] hover:text-[var(--ink)]"
            >
              Stellar Expert
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
