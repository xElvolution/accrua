#![cfg(test)]

use soroban_sdk::{
    testutils::{Address as _, BytesN as _},
    token, Address, BytesN, Env,
};

use accrua_vault::{AccruaVault, AccruaVaultClient};

use crate::{AccruaFactory, AccruaFactoryClient, Error};

const VAULT_WASM: &[u8] = include_bytes!("../../../target/wasm32v1-none/release/accrua_vault.wasm");

fn setup() -> (Env, AccruaFactoryClient<'static>, Address, Address) {
    let env = Env::default();
    env.mock_all_auths();
    let admin = Address::generate(&env);
    let hash = env.deployer().upload_contract_wasm(VAULT_WASM);
    let id = env.register(AccruaFactory, (admin.clone(), hash));
    let issuer = Address::generate(&env);
    let asset = env.register_stellar_asset_contract_v2(issuer).address();
    (
        env.clone(),
        AccruaFactoryClient::new(&env, &id),
        admin,
        asset,
    )
}

#[test]
fn creates_working_vault_for_seller() {
    let (env, factory, _, asset) = setup();
    let seller = Address::generate(&env);
    let vault = factory.create_vault(&seller, &asset);
    assert_eq!(factory.vault_of(&seller), vault);
    assert_eq!(factory.vault_at(&0), vault);
    assert_eq!(factory.vault_count(), 1);

    let client = AccruaVaultClient::new(&env, &vault);
    assert_eq!(client.config().seller, seller);
    assert_eq!(client.config().asset, asset);
    let id = client.open_note(&1_000, &12_000, &2_000, &86_400, &86_400);
    assert_eq!(id, 1);
}

#[test]
fn one_vault_per_seller_and_registry_order() {
    let (env, factory, _, asset) = setup();
    let a = Address::generate(&env);
    let b = Address::generate(&env);
    let va = factory.create_vault(&a, &asset);
    assert_eq!(
        factory.try_create_vault(&a, &asset),
        Err(Ok(Error::VaultExists))
    );
    let vb = factory.create_vault(&b, &asset);
    assert_ne!(va, vb);
    assert_eq!(factory.vault_at(&1), vb);
    assert_eq!(factory.vault_count(), 2);
    let c = Address::generate(&env);
    assert_eq!(factory.try_vault_of(&c), Err(Ok(Error::VaultNotFound)));
    assert_eq!(factory.try_vault_at(&5), Err(Ok(Error::VaultNotFound)));
}

#[test]
fn admin_updates_vault_wasm() {
    let (env, factory, admin, _) = setup();
    assert_eq!(factory.admin(), admin);
    let new_hash = BytesN::<32>::random(&env);
    factory.set_vault_wasm(&new_hash);
    assert_eq!(factory.vault_wasm(), new_hash);
}

#[test]
fn create_vault_requires_seller_auth() {
    let env = Env::default();
    let admin = Address::generate(&env);
    let hash = BytesN::<32>::random(&env);
    let id = env.register(AccruaFactory, (admin, hash));
    let factory = AccruaFactoryClient::new(&env, &id);
    let seller = Address::generate(&env);
    let asset = Address::generate(&env);
    assert!(factory.try_create_vault(&seller, &asset).is_err());
    let _ = token::TokenClient::new;
    let _: Option<AccruaVault> = None;
}
