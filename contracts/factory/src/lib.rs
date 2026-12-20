#![no_std]
//! Accrua factory.
//!
//! Deploys one revenue vault per seller from a stored vault Wasm hash, and
//! keeps a public registry so backers can find every seller vault.

#[cfg(test)]
mod test;

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, Address, BytesN,
    ContractExecutable, Env,
};

const DAY_LEDGERS: u32 = 17_280;
const BUMP_THRESHOLD: u32 = 30 * DAY_LEDGERS;
const BUMP_TO: u32 = 120 * DAY_LEDGERS;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    /// This seller already has a vault.
    VaultExists = 1,
    /// No vault exists for this seller.
    VaultNotFound = 2,
}

#[contracttype]
#[derive(Clone)]
enum Key {
    Admin,
    VaultWasm,
    Count,
    Vault(Address),
    Index(u32),
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct VaultCreated {
    #[topic]
    pub seller: Address,
    #[topic]
    pub vault: Address,
    pub asset: Address,
    pub index: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct VaultWasmUpdated {
    pub wasm_hash: BytesN<32>,
}

#[contract]
pub struct AccruaFactory;

#[contractimpl]
impl AccruaFactory {
    pub fn __constructor(env: Env, admin: Address, vault_wasm_hash: BytesN<32>) {
        env.storage().instance().set(&Key::Admin, &admin);
        env.storage()
            .instance()
            .set(&Key::VaultWasm, &vault_wasm_hash);
        env.storage().instance().set(&Key::Count, &0u32);
        Self::bump(&env);
    }

    /// Deploy the seller's vault for one settlement asset. One vault per seller.
    pub fn create_vault(env: Env, seller: Address, asset: Address) -> Result<Address, Error> {
        seller.require_auth();
        if env.storage().persistent().has(&Key::Vault(seller.clone())) {
            return Err(Error::VaultExists);
        }
        let wasm_hash: BytesN<32> = env.storage().instance().get(&Key::VaultWasm).unwrap();
        let index: u32 = env.storage().instance().get(&Key::Count).unwrap_or(0);

        let mut salt = [0u8; 32];
        salt[28..].copy_from_slice(&index.to_be_bytes());
        let vault = env
            .deployer()
            .with_current_contract(BytesN::from_array(&env, &salt))
            .deploy_contract(
                ContractExecutable::Wasm(wasm_hash),
                (seller.clone(), asset.clone()),
            );

        env.storage()
            .persistent()
            .set(&Key::Vault(seller.clone()), &vault);
        env.storage()
            .persistent()
            .extend_ttl(&Key::Vault(seller.clone()), BUMP_THRESHOLD, BUMP_TO);
        env.storage().persistent().set(&Key::Index(index), &vault);
        env.storage()
            .persistent()
            .extend_ttl(&Key::Index(index), BUMP_THRESHOLD, BUMP_TO);
        env.storage().instance().set(&Key::Count, &(index + 1));
        Self::bump(&env);

        VaultCreated {
            seller,
            vault: vault.clone(),
            asset,
            index,
        }
        .publish(&env);
        Ok(vault)
    }

    /// Point new vaults at a new vault Wasm. Existing vaults are unchanged.
    pub fn set_vault_wasm(env: Env, vault_wasm_hash: BytesN<32>) {
        let admin: Address = env.storage().instance().get(&Key::Admin).unwrap();
        admin.require_auth();
        env.storage()
            .instance()
            .set(&Key::VaultWasm, &vault_wasm_hash);
        Self::bump(&env);
        VaultWasmUpdated {
            wasm_hash: vault_wasm_hash,
        }
        .publish(&env);
    }

    pub fn vault_of(env: Env, seller: Address) -> Result<Address, Error> {
        env.storage()
            .persistent()
            .get(&Key::Vault(seller))
            .ok_or(Error::VaultNotFound)
    }

    pub fn vault_at(env: Env, index: u32) -> Result<Address, Error> {
        env.storage()
            .persistent()
            .get(&Key::Index(index))
            .ok_or(Error::VaultNotFound)
    }

    pub fn vault_count(env: Env) -> u32 {
        env.storage().instance().get(&Key::Count).unwrap_or(0)
    }

    pub fn vault_wasm(env: Env) -> BytesN<32> {
        env.storage().instance().get(&Key::VaultWasm).unwrap()
    }

    pub fn admin(env: Env) -> Address {
        env.storage().instance().get(&Key::Admin).unwrap()
    }
}

impl AccruaFactory {
    fn bump(env: &Env) {
        env.storage().instance().extend_ttl(BUMP_THRESHOLD, BUMP_TO);
    }
}
