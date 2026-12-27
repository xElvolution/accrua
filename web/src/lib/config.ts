export const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";
export const RPC_URL = process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";
export const HORIZON_URL = process.env.STELLAR_HORIZON_URL ?? "https://horizon-testnet.stellar.org";

export const FACTORY_ID =
  process.env.NEXT_PUBLIC_FACTORY_ID ?? "CBEZU3TCHXDZTMKHLIWWZVIV3ARVMKLMTNEBYDVK6OK7IH36WRSHQZRL";
export const VAULT_ID =
  process.env.NEXT_PUBLIC_VAULT_ID ?? "CB7UF7B3FVQ32EETIPZ2PIYEFDRDIIBGIYQJW6CWKIRM6O3VPHEKYO3S";
export const USDC_SAC_ID =
  process.env.NEXT_PUBLIC_USDC_SAC_ID ?? "CD2VOGM7FSUTJOGMJTQYOO5FGMNSHABEBHJCIRLZ3MZPX7UJ3Z27JZYB";
export const USDC_ISSUER = "GCWT6JKSSXDPRGROZR3DF6KKVU2QZY6JSMTXHWJTJQBPP4EP4WJQBB4L";
export const SELLER_ID = "GA4IF6K3TGZLQBDUAF55722EXHB3EALEYFP56KPMCLNJJTFMS2MZ7NXG";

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
