export const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";
export const RPC_URL = process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";
export const HORIZON_URL = process.env.STELLAR_HORIZON_URL ?? "https://horizon-testnet.stellar.org";

export const FACTORY_ID =
  process.env.NEXT_PUBLIC_FACTORY_ID ?? "CBVDJDC7TL5IR3C2ZMKSTJR25PS3DMBKDKD36W3EOK6EGN5FCMRMV4PK";
export const VAULT_ID =
  process.env.NEXT_PUBLIC_VAULT_ID ?? "CACR5LWSHDKEO23QNA3OBKYMLK6YD4F6SWUKVHSCG5VQSHAU7J4WO657";
export const USDC_SAC_ID =
  process.env.NEXT_PUBLIC_USDC_SAC_ID ?? "CCGDGP52FMEDB6JOQGLAWYKAMR6OTYARZ2D73R6QKXJRCJGE6S2V2J65";
export const USDC_ISSUER = "GDT7BO3T67KLDWRJWPGP67D6YSN6FISRWKH6HLGW6AUNE4QQDFYIL42M";
export const SELLER_ID = "GA4OFUYOAJ4HPRI7OZHP4TLUHNJBPZ4M2VTUWGZMAK6Z3THZBSEQM3AK";

export const EXPLORER = "https://stellar.expert/explorer/testnet";
export const explorerTx = (hash: string) => EXPLORER + "/tx/" + hash;
export const explorerContract = (id: string) => EXPLORER + "/contract/" + id;
export const explorerAccount = (id: string) => EXPLORER + "/account/" + id;

export const USDC_DECIMALS = 7;
export const X402_FACILITATOR_URL =
  process.env.X402_FACILITATOR_URL ?? "https://www.x402.org/facilitator";
export const X402_PRICE_STROOPS = process.env.X402_PRICE_STROOPS ?? "10000000";

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://accrua.ovlelab.com";
export const CANONICAL_API_PATH = "/api/x402/market-brief";
export const CANONICAL_API_URL = APP_URL + CANONICAL_API_PATH;
