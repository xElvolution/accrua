use soroban_sdk::{Address, BytesN, Env};

use crate::types::{Config, DataKey, Note, Position, SellerStats};

const DAY_LEDGERS: u32 = 17_280;
pub const BUMP_THRESHOLD: u32 = 30 * DAY_LEDGERS;
pub const BUMP_TO: u32 = 120 * DAY_LEDGERS;

#[soroban_sdk::contracttype]
#[derive(Clone)]
enum InstanceKey {
    Config,
    NoteCount,
    ActiveNote,
    Accounted,
    Stats,
    LastPaymentAt,
    EndpointCommitment,
}

pub fn bump_instance(env: &Env) {
    env.storage().instance().extend_ttl(BUMP_THRESHOLD, BUMP_TO);
}

fn bump_persistent(env: &Env, key: &DataKey) {
    env.storage()
        .persistent()
        .extend_ttl(key, BUMP_THRESHOLD, BUMP_TO);
}

pub fn set_config(env: &Env, config: &Config) {
    env.storage().instance().set(&InstanceKey::Config, config);
}

pub fn get_config(env: &Env) -> Config {
    env.storage()
        .instance()
        .get(&InstanceKey::Config)
        .expect("vault config missing")
}

pub fn note_count(env: &Env) -> u32 {
    env.storage()
        .instance()
        .get(&InstanceKey::NoteCount)
        .unwrap_or(0)
}

pub fn set_note_count(env: &Env, count: u32) {
    env.storage()
        .instance()
        .set(&InstanceKey::NoteCount, &count);
}

pub fn active_note(env: &Env) -> Option<u32> {
    env.storage().instance().get(&InstanceKey::ActiveNote)
}

pub fn set_active_note(env: &Env, id: Option<u32>) {
    match id {
        Some(id) => env.storage().instance().set(&InstanceKey::ActiveNote, &id),
        None => env.storage().instance().remove(&InstanceKey::ActiveNote),
    }
}

/// Tokens held by the vault that are owed to backers (funding escrow,
/// unclaimed repayments and undistributed dust).
pub fn accounted(env: &Env) -> i128 {
    env.storage()
        .instance()
        .get(&InstanceKey::Accounted)
        .unwrap_or(0)
}

pub fn set_accounted(env: &Env, amount: i128) {
    env.storage()
        .instance()
        .set(&InstanceKey::Accounted, &amount);
}

pub fn stats(env: &Env) -> SellerStats {
    env.storage()
        .instance()
        .get(&InstanceKey::Stats)
        .unwrap_or(SellerStats {
            notes_opened: 0,
            notes_repaid: 0,
            notes_defaulted: 0,
            lifetime_revenue: 0,
            lifetime_payments: 0,
            lifetime_to_seller: 0,
            lifetime_to_backers: 0,
        })
}

pub fn set_stats(env: &Env, stats: &SellerStats) {
    env.storage().instance().set(&InstanceKey::Stats, stats);
}

pub fn last_payment_at(env: &Env) -> u64 {
    env.storage()
        .instance()
        .get(&InstanceKey::LastPaymentAt)
        .unwrap_or(0)
}

pub fn set_last_payment_at(env: &Env, ts: u64) {
    env.storage()
        .instance()
        .set(&InstanceKey::LastPaymentAt, &ts);
}

pub fn endpoint_commitment(env: &Env) -> Option<BytesN<32>> {
    env.storage()
        .instance()
        .get(&InstanceKey::EndpointCommitment)
}

pub fn set_endpoint_commitment(env: &Env, hash: &BytesN<32>) {
    env.storage()
        .instance()
        .set(&InstanceKey::EndpointCommitment, hash);
}

pub fn get_note(env: &Env, id: u32) -> Option<Note> {
    let key = DataKey::Note(id);
    let note: Option<Note> = env.storage().persistent().get(&key);
    if note.is_some() {
        bump_persistent(env, &key);
    }
    note
}

pub fn set_note(env: &Env, note: &Note) {
    let key = DataKey::Note(note.id);
    env.storage().persistent().set(&key, note);
    bump_persistent(env, &key);
}

pub fn get_position(env: &Env, note_id: u32, holder: &Address) -> Position {
    let key = DataKey::Position(note_id, holder.clone());
    let pos: Option<Position> = env.storage().persistent().get(&key);
    if pos.is_some() {
        bump_persistent(env, &key);
    }
    pos.unwrap_or(Position {
        shares: 0,
        debt: 0,
        accrued: 0,
        claimed: 0,
        contribution: 0,
        refunded: false,
    })
}

pub fn set_position(env: &Env, note_id: u32, holder: &Address, pos: &Position) {
    let key = DataKey::Position(note_id, holder.clone());
    env.storage().persistent().set(&key, pos);
    bump_persistent(env, &key);
}

pub fn get_payer(env: &Env, note_id: u32, payer: &Address) -> i128 {
    let key = DataKey::Payer(note_id, payer.clone());
    let paid: Option<i128> = env.storage().persistent().get(&key);
    if paid.is_some() {
        bump_persistent(env, &key);
    }
    paid.unwrap_or(0)
}

pub fn set_payer(env: &Env, note_id: u32, payer: &Address, amount: i128) {
    let key = DataKey::Payer(note_id, payer.clone());
    env.storage().persistent().set(&key, &amount);
    bump_persistent(env, &key);
}
