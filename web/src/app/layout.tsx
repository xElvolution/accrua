import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "@/components/WalletProvider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "https://accrua.ovlelab.com"),
  title: "Accrua | Turn x402 API revenue into instant liquidity on Stellar",
  description:
    "Institutional revenue-based financing for paid APIs. Raise USDC against future x402 call revenue with automatic on-chain Soroban vault splits.",
  openGraph: {
    title: "Accrua | Sell a slice of your API's future revenue today",
    description:
      "On-chain revenue-based credit vaults on Stellar Soroban with atomic 80/20 x402 USDC splits and verifiable payTo routing guards.",
    url: "https://accrua.ovlelab.com",
    siteName: "Accrua",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable + " " + geistMono.variable}>
      <body>
        <svg width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }} aria-hidden>
          <defs>
            <filter id="accrua-goo">
              <feGaussianBlur in="SourceGraphic" stdDeviation="6.5" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"
                result="goo"
              />
              <feComposite in="SourceGraphic" in2="goo" operator="atop" />
            </filter>
          </defs>
        </svg>
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>
  );
}
