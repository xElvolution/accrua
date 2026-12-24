#![cfg(test)]
extern crate std;

use soroban_sdk::{
    testutils::{Address as _, Ledger as _},
    token, Address, BytesN, Env,
};

use crate::{AccruaVault, AccruaVaultClient, Error, NoteStatus};

const USDC: i128 = 10_000_000; // 1 USDC at 7 decimals
const DAY: u64 = 24 * 60 * 60;

struct Setup<'a> {
    env: Env,
    vault: AccruaVaultClient<'a>,
    vault_id: Address,
    token: token::TokenClient<'a>,
    asset: token::StellarAssetClient<'a>,
    seller: Address,
}

fn setup<'a>() -> Setup<'a> {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(1_800_000_000);
    let issuer = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(issuer);
    let token_id = sac.address();
    let seller = Address::generate(&env);
    let vault_id = env.register(AccruaVault, (seller.clone(), token_id.clone()));
    Setup {
        vault: AccruaVaultClient::new(&env, &vault_id),
        vault_id,
        token: token::TokenClient::new(&env, &token_id),
        asset: token::StellarAssetClient::new(&env, &token_id),
        seller,
        env,
    }
}

fn funded(s: &Setup, who: &Address, amount: i128) {
    s.asset.mint(who, &amount);
}

fn backer(s: &Setup, amount: i128) -> Address {
    let b = Address::generate(&s.env);
    funded(s, &b, amount);
    b
}

fn advance(s: &Setup, secs: u64) {
    let now = s.env.ledger().timestamp();
    s.env.ledger().set_timestamp(now + secs);
}

/// Open a 1,000 USDC note at 1.20x with a 20% take rate, 7 day window, 30 day term.
fn open_standard(s: &Setup) -> u32 {
    s.vault
        .open_note(&(1_000 * USDC), &12_000, &2_000, &(7 * DAY), &(30 * DAY))
}

fn fill_standard(s: &Setup) -> (u32, Address, Address) {
    let id = open_standard(s);
    let a = backer(s, 600 * USDC);
    let b = backer(s, 400 * USDC);
    s.vault.buy_shares(&a, &id, &(600 * USDC));
    s.vault.buy_shares(&b, &id, &(400 * USDC));
    (id, a, b)
}

#[test]
fn constructor_binds_seller_and_asset() {
    let s = setup();
    let cfg = s.vault.config();
    assert_eq!(cfg.seller, s.seller);
    assert_eq!(s.vault.note_count(), 0);
    assert_eq!(s.vault.active_note(), None);
}

#[test]
fn open_note_sets_terms() {
    let s = setup();
    let id = open_standard(&s);
    assert_eq!(id, 1);
    let n = s.vault.get_note(&id);
    assert_eq!(n.status, NoteStatus::Funding);
    assert_eq!(n.repay_cap, 1_200 * USDC);
    assert_eq!(n.take_rate_bps, 2_000);
    assert_eq!(s.vault.active_note(), Some(1));
    assert_eq!(s.vault.seller_stats().notes_opened, 1);
}

#[test]
fn open_note_rejects_bad_terms() {
    let s = setup();
    assert_eq!(
        s.vault.try_open_note(&0, &12_000, &2_000, &DAY, &DAY),
        Err(Ok(Error::InvalidAmount))
    );
    assert_eq!(
        s.vault
            .try_open_note(&(10 * USDC), &10_900, &2_000, &DAY, &DAY),
        Err(Ok(Error::InvalidCap))
    );
    assert_eq!(
        s.vault
            .try_open_note(&(10 * USDC), &13_100, &2_000, &DAY, &DAY),
        Err(Ok(Error::InvalidCap))
    );
    assert_eq!(
        s.vault.try_open_note(&(10 * USDC), &12_000, &0, &DAY, &DAY),
        Err(Ok(Error::InvalidTakeRate))
    );
    assert_eq!(
        s.vault
            .try_open_note(&(10 * USDC), &12_000, &10_001, &DAY, &DAY),
        Err(Ok(Error::InvalidTakeRate))
    );
    assert_eq!(
        s.vault
            .try_open_note(&(10 * USDC), &12_000, &2_000, &0, &DAY),
        Err(Ok(Error::InvalidDuration))
    );
    assert_eq!(
        s.vault
            .try_open_note(&(10 * USDC), &12_000, &2_000, &DAY, &(731 * DAY)),
        Err(Ok(Error::InvalidDuration))
    );
    // Boundary caps are allowed.
    s.vault
        .open_note(&(10 * USDC), &11_000, &10_000, &DAY, &DAY);
}

#[test]
fn only_one_note_active_at_a_time() {
    let s = setup();
    open_standard(&s);
    assert_eq!(
        s.vault
            .try_open_note(&(10 * USDC), &12_000, &2_000, &DAY, &DAY),
        Err(Ok(Error::NoteAlreadyActive))
    );
}

#[test]
fn fill_sends_advance_to_seller() {
    let s = setup();
    let (id, a, b) = fill_standard(&s);
    let n = s.vault.get_note(&id);
    assert_eq!(n.status, NoteStatus::Repaying);
    assert_eq!(n.raised, 1_000 * USDC);
    assert_eq!(n.backer_count, 2);
    assert_eq!(s.token.balance(&s.seller), 1_000 * USDC);
    assert_eq!(s.token.balance(&a), 0);
    assert_eq!(s.token.balance(&b), 0);
    assert_eq!(s.vault.vault_balance(), 0);
    assert_eq!(s.vault.accounted_balance(), 0);
    assert_eq!(s.vault.shares_of(&id, &a), 600 * USDC);
}

#[test]
fn partial_funding_is_escrowed() {
    let s = setup();
    let id = open_standard(&s);
    let a = backer(&s, 300 * USDC);
    s.vault.buy_shares(&a, &id, &(300 * USDC));
    assert_eq!(s.vault.get_note(&id).status, NoteStatus::Funding);
    assert_eq!(s.vault.vault_balance(), 300 * USDC);
    assert_eq!(s.token.balance(&s.seller), 0);
}

#[test]
fn buy_rejects_overfill_zero_and_closed_window() {
    let s = setup();
    let id = open_standard(&s);
    let a = backer(&s, 2_000 * USDC);
    assert_eq!(
        s.vault.try_buy_shares(&a, &id, &0),
        Err(Ok(Error::InvalidAmount))
    );
    assert_eq!(
        s.vault.try_buy_shares(&a, &id, &(1_001 * USDC)),
        Err(Ok(Error::ExceedsRemaining))
    );
    assert_eq!(
        s.vault.try_buy_shares(&a, &99, &USDC),
        Err(Ok(Error::NoteNotFound))
    );
    advance(&s, 7 * DAY + 1);
    assert_eq!(
        s.vault.try_buy_shares(&a, &id, &USDC),
        Err(Ok(Error::FundingClosed))
    );
}

#[test]
fn buy_after_fill_is_rejected() {
    let s = setup();
    let (id, _, _) = fill_standard(&s);
    let c = backer(&s, USDC);
    assert_eq!(
        s.vault.try_buy_shares(&c, &id, &USDC),
        Err(Ok(Error::NoteNotFunding))
    );
}

#[test]
fn revenue_splits_by_take_rate_and_pro_rata() {
    let s = setup();
    let (id, a, b) = fill_standard(&s);
    let payer = backer(&s, 500 * USDC);
    let seller_before = s.token.balance(&s.seller);

    let r = s.vault.pay(&payer, &(500 * USDC));
    assert_eq!(r.amount, 500 * USDC);
    assert_eq!(r.to_backers, 100 * USDC);
    assert_eq!(r.to_seller, 400 * USDC);
    assert_eq!(s.token.balance(&s.seller), seller_before + 400 * USDC);
    assert_eq!(s.vault.vault_balance(), 100 * USDC);

    // 60/40 split of 100 USDC.
    assert_eq!(s.vault.claimable(&id, &a), 60 * USDC);
    assert_eq!(s.vault.claimable(&id, &b), 40 * USDC);
    assert_eq!(s.vault.get_note(&id).repaid, 100 * USDC);
}

#[test]
fn direct_transfer_to_vault_is_routed_by_sync() {
    let s = setup();
    let (id, a, _) = fill_standard(&s);
    let payer = backer(&s, 100 * USDC);
    // An x402 settlement whose payTo is the vault lands as a plain transfer.
    s.token.transfer(&payer, &s.vault_id, &(100 * USDC));
    assert_eq!(s.vault.vault_balance(), 100 * USDC);
    let r = s.vault.sync();
    assert_eq!(r.to_backers, 20 * USDC);
    assert_eq!(r.to_seller, 80 * USDC);
    assert_eq!(s.vault.claimable(&id, &a), 12 * USDC);
    let t = s.vault.transparency(&id);
    assert_eq!(t.direct_revenue, 100 * USDC);
    assert_eq!(t.distinct_payers, 0);
    // Second sync finds nothing new.
    let r2 = s.vault.sync();
    assert_eq!(r2.amount, 0);
}

#[test]
fn revenue_before_any_note_goes_to_seller() {
    let s = setup();
    let payer = backer(&s, 50 * USDC);
    let r = s.vault.pay(&payer, &(50 * USDC));
    assert_eq!(r.to_seller, 50 * USDC);
    assert_eq!(r.to_backers, 0);
    assert_eq!(s.token.balance(&s.seller), 50 * USDC);
    assert_eq!(s.vault.seller_stats().lifetime_revenue, 50 * USDC);
}

#[test]
fn revenue_during_funding_goes_to_seller_and_escrow_is_safe() {
    let s = setup();
    let id = open_standard(&s);
    let a = backer(&s, 300 * USDC);
    s.vault.buy_shares(&a, &id, &(300 * USDC));
    let payer = backer(&s, 40 * USDC);
    let r = s.vault.pay(&payer, &(40 * USDC));
    assert_eq!(r.to_seller, 40 * USDC);
    assert_eq!(s.vault.vault_balance(), 300 * USDC);
    s.vault.cancel_note(&id);
    assert_eq!(s.vault.refund(&a, &id), 300 * USDC);
}

#[test]
fn note_closes_exactly_at_cap() {
    let s = setup();
    let (id, a, b) = fill_standard(&s);
    let payer = backer(&s, 10_000 * USDC);
    // Cap is 1,200. At 20% take rate it takes 6,000 of revenue.
    for _ in 0..11 {
        s.vault.pay(&payer, &(500 * USDC));
    }
    assert_eq!(s.vault.get_note(&id).repaid, 1_100 * USDC);
    let seller_before = s.token.balance(&s.seller);
    let r = s.vault.pay(&payer, &(500 * USDC));
    assert_eq!(r.to_backers, 100 * USDC);
    assert_eq!(r.status, NoteStatus::Repaid);
    assert_eq!(s.vault.active_note(), None);
    assert_eq!(s.token.balance(&s.seller), seller_before + 400 * USDC);

    // After close, revenue goes fully to the seller.
    let seller_before = s.token.balance(&s.seller);
    let r = s.vault.pay(&payer, &(100 * USDC));
    assert_eq!(r.to_backers, 0);
    assert_eq!(s.token.balance(&s.seller), seller_before + 100 * USDC);

    assert_eq!(s.vault.claim(&a, &id), 720 * USDC);
    assert_eq!(s.vault.claim(&b, &id), 480 * USDC);
    assert_eq!(s.vault.vault_balance(), 0);
    assert_eq!(s.vault.seller_stats().notes_repaid, 1);
}

#[test]
fn payment_that_overshoots_cap_is_trimmed() {
    let s = setup();
    let id = s
        .vault
        .open_note(&(100 * USDC), &11_000, &5_000, &(7 * DAY), &(30 * DAY));
    let a = backer(&s, 100 * USDC);
    s.vault.buy_shares(&a, &id, &(100 * USDC));
    let payer = backer(&s, 1_000 * USDC);
    s.vault.pay(&payer, &(200 * USDC)); // 100 to backers, cap 110
    let seller_before = s.token.balance(&s.seller);
    let r = s.vault.pay(&payer, &(200 * USDC)); // would be 100, trimmed to 10
    assert_eq!(r.to_backers, 10 * USDC);
    assert_eq!(r.to_seller, 190 * USDC);
    assert_eq!(s.token.balance(&s.seller), seller_before + 190 * USDC);
    assert_eq!(r.status, NoteStatus::Repaid);
    assert_eq!(s.vault.claim(&a, &id), 110 * USDC);
    assert_eq!(s.vault.vault_balance(), 0);
}

#[test]
fn claim_pays_out_and_cannot_double_claim() {
    let s = setup();
    let (id, a, _) = fill_standard(&s);
    let payer = backer(&s, 100 * USDC);
    s.vault.pay(&payer, &(100 * USDC));
    assert_eq!(s.vault.claim(&a, &id), 12 * USDC);
    assert_eq!(s.token.balance(&a), 12 * USDC);
    assert_eq!(s.vault.try_claim(&a, &id), Err(Ok(Error::NothingToClaim)));
    let stranger = Address::generate(&s.env);
    assert_eq!(
        s.vault.try_claim(&stranger, &id),
        Err(Ok(Error::NothingToClaim))
    );
}

#[test]
fn pay_rejects_zero() {
    let s = setup();
    let payer = backer(&s, USDC);
    assert_eq!(s.vault.try_pay(&payer, &0), Err(Ok(Error::InvalidAmount)));
}

#[test]
fn cancel_allows_refunds_once() {
    let s = setup();
    let id = open_standard(&s);
    let a = backer(&s, 300 * USDC);
    let b = backer(&s, 200 * USDC);
    s.vault.buy_shares(&a, &id, &(300 * USDC));
    s.vault.buy_shares(&b, &id, &(200 * USDC));
    s.vault.cancel_note(&id);
    assert_eq!(s.vault.get_note(&id).status, NoteStatus::Cancelled);
    assert_eq!(s.vault.active_note(), None);
    assert_eq!(s.vault.refund(&a, &id), 300 * USDC);
    assert_eq!(s.token.balance(&a), 300 * USDC);
    assert_eq!(s.vault.try_refund(&a, &id), Err(Ok(Error::NothingToClaim)));
    assert_eq!(s.vault.refund(&b, &id), 200 * USDC);
    assert_eq!(s.vault.vault_balance(), 0);
    // Seller can open a new note afterwards.
    assert_eq!(open_standard(&s), 2);
}

#[test]
fn refund_rejected_while_funding_or_repaying() {
    let s = setup();
    let id = open_standard(&s);
    let a = backer(&s, 1_000 * USDC);
    s.vault.buy_shares(&a, &id, &(500 * USDC));
    assert_eq!(s.vault.try_refund(&a, &id), Err(Ok(Error::NotRefundable)));
}

#[test]
fn expire_after_window_and_refund() {
    let s = setup();
    let id = open_standard(&s);
    let a = backer(&s, 300 * USDC);
    s.vault.buy_shares(&a, &id, &(300 * USDC));
    assert_eq!(
        s.vault.try_expire_note(&id),
        Err(Ok(Error::FundingStillOpen))
    );
    advance(&s, 7 * DAY + 1);
    s.vault.expire_note(&id);
    assert_eq!(s.vault.get_note(&id).status, NoteStatus::Expired);
    assert_eq!(s.vault.refund(&a, &id), 300 * USDC);
    assert_eq!(s.vault.try_expire_note(&id), Err(Ok(Error::NoteNotFunding)));
}

#[test]
fn cancel_rejected_after_fill() {
    let s = setup();
    let (id, _, _) = fill_standard(&s);
    assert_eq!(s.vault.try_cancel_note(&id), Err(Ok(Error::NoteNotFunding)));
}

#[test]
fn delinquent_after_term_steps_up_take_rate() {
    let s = setup();
    let (id, a, _) = fill_standard(&s);
    assert_eq!(
        s.vault.try_mark_delinquent(&id),
        Err(Ok(Error::TermNotEnded))
    );
    advance(&s, 30 * DAY + 1);
    s.vault.mark_delinquent(&id);
    assert_eq!(s.vault.get_note(&id).status, NoteStatus::Delinquent);
    assert_eq!(
        s.vault.try_mark_delinquent(&id),
        Err(Ok(Error::AlreadyDelinquent))
    );
    let payer = backer(&s, 100 * USDC);
    // 20% take rate + 30% step up = 50%.
    let r = s.vault.pay(&payer, &(100 * USDC));
    assert_eq!(r.to_backers, 50 * USDC);
    assert_eq!(r.to_seller, 50 * USDC);
    assert_eq!(s.vault.claimable(&id, &a), 30 * USDC);
}

#[test]
fn delinquent_rate_keeps_seller_floor() {
    let s = setup();
    let id = s
        .vault
        .open_note(&(100 * USDC), &12_000, &7_000, &(7 * DAY), &DAY);
    let a = backer(&s, 100 * USDC);
    s.vault.buy_shares(&a, &id, &(100 * USDC));
    advance(&s, DAY + 1);
    s.vault.mark_delinquent(&id);
    let payer = backer(&s, 100 * USDC);
    // 70% + 30% would be 100%, capped at 80% so the seller keeps 20%.
    let r = s.vault.pay(&payer, &(100 * USDC));
    assert_eq!(r.to_backers, 80 * USDC);
    assert_eq!(r.to_seller, 20 * USDC);
}

#[test]
fn delinquent_note_can_still_be_fully_repaid() {
    let s = setup();
    let id = s
        .vault
        .open_note(&(100 * USDC), &11_000, &5_000, &(7 * DAY), &DAY);
    let a = backer(&s, 100 * USDC);
    s.vault.buy_shares(&a, &id, &(100 * USDC));
    advance(&s, DAY + 1);
    s.vault.mark_delinquent(&id);
    let payer = backer(&s, 1_000 * USDC);
    let r = s.vault.pay(&payer, &(200 * USDC)); // 80% = 160 > cap 110, trimmed
    assert_eq!(r.to_backers, 110 * USDC);
    assert_eq!(r.status, NoteStatus::Repaid);
    assert_eq!(s.vault.claim(&a, &id), 110 * USDC);
}

#[test]
fn seller_settles_default_on_delinquent_note() {
    let s = setup();
    let (id, _, _) = fill_standard(&s);
    assert_eq!(
        s.vault.try_settle_default(&id),
        Err(Ok(Error::NoteNotRepaying))
    );
    advance(&s, 30 * DAY + 1);
    s.vault.mark_delinquent(&id);
    // Seller cannot immediately escape the +30% delinquent step-up before the 30-day workout ends.
    assert_eq!(
        s.vault.try_settle_default(&id),
        Err(Ok(Error::WorkoutNotEnded))
    );
    advance(&s, 30 * DAY + 1);
    s.vault.settle_default(&id);
    assert_eq!(s.vault.get_note(&id).status, NoteStatus::Defaulted);
    assert_eq!(s.vault.active_note(), None);
    assert_eq!(s.vault.seller_stats().notes_defaulted, 1);
    assert_eq!(
        s.vault.try_settle_default(&id),
        Err(Ok(Error::AlreadySettled))
    );
    // New note can be opened, revenue now goes to the seller.
    let payer = backer(&s, 10 * USDC);
    assert_eq!(s.vault.pay(&payer, &(10 * USDC)).to_seller, 10 * USDC);
    open_standard(&s);
}

#[test]
fn transparency_tracks_payers_and_concentration() {
    let s = setup();
    let (id, _, _) = fill_standard(&s);
    let p1 = backer(&s, 1_000 * USDC);
    let p2 = backer(&s, 1_000 * USDC);
    s.vault.pay(&p1, &(300 * USDC));
    s.vault.pay(&p1, &(300 * USDC));
    s.vault.pay(&p2, &(200 * USDC));
    // Seller paying itself shows up as self paid revenue.
    funded(&s, &s.seller, 200 * USDC);
    s.vault.pay(&s.seller, &(200 * USDC));
    let t = s.vault.transparency(&id);
    assert_eq!(t.revenue_total, 1_000 * USDC);
    assert_eq!(t.payment_count, 4);
    assert_eq!(t.distinct_payers, 3);
    assert_eq!(t.top_payer_amount, 600 * USDC);
    assert_eq!(t.top_payer_share_bps, 6_000);
    assert_eq!(t.self_paid_revenue, 200 * USDC);
    assert_eq!(s.vault.paid_by(&id, &p1), 600 * USDC);
    advance(&s, 120);
    assert_eq!(s.vault.transparency(&id).seconds_since_last_payment, 120);
}

#[test]
fn share_transfer_moves_future_repayments_only() {
    let s = setup();
    let (id, a, _) = fill_standard(&s);
    let payer = backer(&s, 1_000 * USDC);
    s.vault.pay(&payer, &(100 * USDC)); // a earns 12
    let c = Address::generate(&s.env);
    s.vault.transfer_shares(&a, &c, &id, &(300 * USDC));
    assert_eq!(s.vault.shares_of(&id, &a), 300 * USDC);
    assert_eq!(s.vault.shares_of(&id, &c), 300 * USDC);
    assert_eq!(s.vault.claimable(&id, &a), 12 * USDC);
    assert_eq!(s.vault.claimable(&id, &c), 0);
    s.vault.pay(&payer, &(100 * USDC)); // 20 to backers: a 6, c 6, b 8
    assert_eq!(s.vault.claimable(&id, &a), 18 * USDC);
    assert_eq!(s.vault.claimable(&id, &c), 6 * USDC);
    assert_eq!(s.vault.claim(&c, &id), 6 * USDC);
}

#[test]
fn share_transfer_rejects_bad_inputs() {
    let s = setup();
    let (id, a, _) = fill_standard(&s);
    let c = Address::generate(&s.env);
    assert_eq!(
        s.vault.try_transfer_shares(&a, &c, &id, &(601 * USDC)),
        Err(Ok(Error::InsufficientShares))
    );
    assert_eq!(
        s.vault.try_transfer_shares(&a, &a, &id, &USDC),
        Err(Ok(Error::SameAddress))
    );
    assert_eq!(
        s.vault.try_transfer_shares(&a, &c, &id, &0),
        Err(Ok(Error::InvalidAmount))
    );
}

#[test]
fn share_transfer_blocked_during_funding_prevents_refund_double_dip() {
    let s = setup();
    let id = open_standard(&s);
    let a = backer(&s, 600 * USDC);
    let c = Address::generate(&s.env);
    s.vault.buy_shares(&a, &id, &(600 * USDC));
    assert_eq!(
        s.vault.try_transfer_shares(&a, &c, &id, &(600 * USDC)),
        Err(Ok(Error::NoteNotRepaying))
    );
    s.vault.cancel_note(&id);
    assert_eq!(s.vault.refund(&a, &id), 600 * USDC);
}

#[test]
fn rounding_never_pays_more_than_routed() {
    let s = setup();
    let id = s
        .vault
        .open_note(&1_000, &12_000, &3_333, &(7 * DAY), &(30 * DAY));
    let a = backer(&s, 333);
    let b = backer(&s, 333);
    let c = backer(&s, 334);
    s.vault.buy_shares(&a, &id, &333);
    s.vault.buy_shares(&b, &id, &333);
    s.vault.buy_shares(&c, &id, &334);
    let payer = backer(&s, 10_000);
    let mut routed = 0;
    for amt in [7i128, 11, 13, 101, 3, 999, 1, 57] {
        let r = s.vault.pay(&payer, &amt);
        routed += r.to_backers;
    }
    let owed = s.vault.claimable(&id, &a) + s.vault.claimable(&id, &b) + s.vault.claimable(&id, &c);
    assert!(owed <= routed);
    assert!(s.vault.vault_balance() >= owed);
}

#[test]
fn repeated_backer_purchases_count_once() {
    let s = setup();
    let id = open_standard(&s);
    let a = backer(&s, 1_000 * USDC);
    s.vault.buy_shares(&a, &id, &(100 * USDC));
    s.vault.buy_shares(&a, &id, &(100 * USDC));
    assert_eq!(s.vault.get_note(&id).backer_count, 1);
    assert_eq!(s.vault.shares_of(&id, &a), 200 * USDC);
}

#[test]
fn missing_note_views_error() {
    let s = setup();
    assert_eq!(s.vault.try_get_note(&7), Err(Ok(Error::NoteNotFound)));
    assert_eq!(s.vault.try_transparency(&7), Err(Ok(Error::NoteNotFound)));
}

#[test]
fn calls_without_auth_fail() {
    let env = Env::default();
    env.ledger().set_timestamp(1_800_000_000);
    let issuer = Address::generate(&env);
    let token_id = env.register_stellar_asset_contract_v2(issuer).address();
    let seller = Address::generate(&env);
    let vault_id = env.register(AccruaVault, (seller.clone(), token_id.clone()));
    let vault = AccruaVaultClient::new(&env, &vault_id);
    // No auth mocked: seller-only and payer calls must fail.
    assert!(vault
        .try_open_note(&(1_000 * USDC), &12_000, &2_000, &DAY, &DAY)
        .is_err());
    let payer = Address::generate(&env);
    assert!(vault.try_pay(&payer, &USDC).is_err());
    assert!(vault.try_buy_shares(&payer, &1, &USDC).is_err());
    assert!(vault.try_claim(&payer, &1).is_err());
}

#[test]
fn balances_are_conserved_across_full_lifecycle() {
    let s = setup();
    let (id, a, b) = fill_standard(&s);
    let payer = backer(&s, 10_000 * USDC);
    for amt in [
        123 * USDC + 45,
        777 * USDC + 1,
        2_500 * USDC + 9,
        3_333 * USDC,
    ] {
        s.vault.pay(&payer, &amt);
    }
    let ca = s.vault.claim(&a, &id);
    s.vault.pay(&payer, &(900 * USDC + 3));
    let cb = s.vault.claim(&b, &id);
    let held = s.vault.vault_balance();
    let owed_unclaimed =
        s.vault.claimable(&id, &a) + s.vault.claimable(&id, &b) + s.vault.claimable(&id, &s.seller);
    let dust = s.vault.get_note(&id).dust;
    assert_eq!(held, owed_unclaimed + dust);
    assert_eq!(s.vault.accounted_balance(), held);
    let total = s.token.balance(&payer)
        + s.token.balance(&s.seller)
        + s.token.balance(&a)
        + s.token.balance(&b)
        + held;
    assert_eq!(total, 11_000 * USDC);
    assert!(ca > 0 && cb > 0);
}

#[test]
fn staged_note_unlocks_tranches_as_backers_are_repaid() {
    let s = setup();
    // 1,000 USDC note, 1.20x cap (1,200 USDC), 20% take, 4 stages (250 USDC each).
    let id = s.vault.open_note_staged(
        &(1_000 * USDC),
        &12_000,
        &2_000,
        &(7 * DAY),
        &(60 * DAY),
        &4,
    );
    let a = backer(&s, 600 * USDC);
    let b = backer(&s, 400 * USDC);
    s.vault.buy_shares(&a, &id, &(600 * USDC));
    s.vault.buy_shares(&b, &id, &(400 * USDC));

    // Stage 1 (250 USDC) paid upfront; 750 USDC stays locked inside accounted_balance.
    let n = s.vault.get_note(&id);
    assert_eq!(n.stage_count, 4);
    assert_eq!(n.stages_released, 1);
    assert_eq!(n.principal_released, 250 * USDC);
    assert_eq!(n.principal_locked, 750 * USDC);
    assert_eq!(s.token.balance(&s.seller), 250 * USDC);
    assert_eq!(s.vault.vault_balance(), 750 * USDC);
    assert_eq!(s.vault.accounted_balance(), 750 * USDC);

    // Syncing must NEVER miscount locked principal as incoming revenue.
    assert_eq!(s.vault.sync().amount, 0);

    // 1,250 USDC sales at 20% take -> 250 USDC repaid to backers -> Stage 2 (250) unlocks.
    let payer = backer(&s, 6_000 * USDC);
    s.vault.pay(&payer, &(1_250 * USDC));
    let n = s.vault.get_note(&id);
    assert_eq!(n.repaid, 250 * USDC);
    assert_eq!(n.stages_released, 2);
    assert_eq!(n.principal_released, 500 * USDC);
    assert_eq!(n.principal_locked, 500 * USDC);
    // Seller: 250 (stage 1) + 1,000 (80% split) + 250 (stage 2) = 1,500 USDC.
    assert_eq!(s.token.balance(&s.seller), 1_500 * USDC);
    // Backers never have >250 principal unrecovered: 1,000 - 250 repaid - 500 locked = 250.
    assert_eq!(1_000 * USDC - n.repaid - n.principal_locked, 250 * USDC);

    // Another 1,250 USDC sales -> 500 repaid -> Stage 3 (250) unlocks.
    s.vault.pay(&payer, &(1_250 * USDC));
    let n = s.vault.get_note(&id);
    assert_eq!(n.repaid, 500 * USDC);
    assert_eq!(n.stages_released, 3);
    assert_eq!(n.principal_locked, 250 * USDC);

    // Another 1,250 USDC sales -> 750 repaid -> Stage 4 (final 250) unlocks.
    s.vault.pay(&payer, &(1_250 * USDC));
    let n = s.vault.get_note(&id);
    assert_eq!(n.repaid, 750 * USDC);
    assert_eq!(n.stages_released, 4);
    assert_eq!(n.principal_released, 1_000 * USDC);
    assert_eq!(n.principal_locked, 0);

    // Remaining 2,250 USDC sales completes the 1,200 USDC cap.
    s.vault.pay(&payer, &(2_250 * USDC));
    let closed = s.vault.get_note(&id);
    assert_eq!(closed.status, NoteStatus::Repaid);
    assert_eq!(closed.repaid, 1_200 * USDC);
    assert_eq!(s.token.balance(&s.seller), 5_800 * USDC); // 1,000 advance + 4,800 net revenue
    assert_eq!(s.vault.claim(&a, &id), 720 * USDC);
    assert_eq!(s.vault.claim(&b, &id), 480 * USDC);
    assert_eq!(s.vault.vault_balance(), 0);
    assert_eq!(s.vault.accounted_balance(), 0);
}

#[test]
fn staged_note_delinquency_returns_locked_principal_to_backers() {
    let s = setup();
    let id = s.vault.open_note_staged(
        &(1_000 * USDC),
        &12_000,
        &2_000,
        &(7 * DAY),
        &(30 * DAY),
        &4,
    );
    let a = backer(&s, 600 * USDC);
    let b = backer(&s, 400 * USDC);
    s.vault.buy_shares(&a, &id, &(600 * USDC));
    s.vault.buy_shares(&b, &id, &(400 * USDC));

    // Builder takes Stage 1 (250 USDC) and disappears / diverts API traffic.
    assert_eq!(s.token.balance(&s.seller), 250 * USDC);
    advance(&s, 30 * DAY + 1);
    s.vault.mark_delinquent(&id);

    let n = s.vault.get_note(&id);
    assert_eq!(n.status, NoteStatus::Delinquent);
    assert_eq!(n.principal_locked, 0);
    assert_eq!(n.principal_returned, 750 * USDC);
    assert_eq!(n.repaid, 750 * USDC);

    // Backers immediately recover all 750 locked USDC pro rata (60/40) — max loss capped at 250.
    assert_eq!(s.vault.claim(&a, &id), 450 * USDC);
    assert_eq!(s.vault.claim(&b, &id), 300 * USDC);
    assert_eq!(s.vault.vault_balance(), 0);
    assert_eq!(s.vault.accounted_balance(), 0);
}

#[test]
fn staged_note_wash_trading_yields_zero_net_gain() {
    let s = setup();
    let id = s.vault.open_note_staged(
        &(1_000 * USDC),
        &12_000,
        &2_000,
        &(7 * DAY),
        &(30 * DAY),
        &4,
    );
    let a = backer(&s, 1_000 * USDC);
    s.vault.buy_shares(&a, &id, &(1_000 * USDC));
    // Seller starts with 250 from Stage 1 + 1,000 own funds = 1,250 USDC.
    funded(&s, &s.seller, 1_000 * USDC);
    let before = s.token.balance(&s.seller);
    assert_eq!(before, 1_250 * USDC);

    // Seller fakes 1,250 USDC of sales to unlock Stage 2 (250 USDC).
    // 250 goes to backers, 1,000 returns as 80% split, 250 unlocks -> net gain = 0 USDC!
    s.vault.pay(&s.seller, &(1_250 * USDC));
    assert_eq!(s.token.balance(&s.seller), before);
    let n = s.vault.get_note(&id);
    assert_eq!(n.stages_released, 2);
    assert_eq!(n.self_paid_revenue, 1_250 * USDC);
}

#[test]
fn endpoint_commitment_locks_while_note_active_and_rejects_invalid_stages() {
    let s = setup();
    let h1 = BytesN::from_array(&s.env, &[1u8; 32]);
    let h2 = BytesN::from_array(&s.env, &[2u8; 32]);
    assert_eq!(s.vault.endpoint_commitment(), None);

    s.vault.set_endpoint_commitment(&h1);
    assert_eq!(s.vault.endpoint_commitment(), Some(h1.clone()));

    let id = open_standard(&s);
    assert_eq!(
        s.vault.try_set_endpoint_commitment(&h2),
        Err(Ok(Error::EndpointLockedWhileActive))
    );
    // Still locked while active; unlocked once cancelled or repaid.
    s.vault.cancel_note(&id);
    s.vault.set_endpoint_commitment(&h2);
    assert_eq!(s.vault.endpoint_commitment(), Some(h2));

    // Rejects stage_count = 0 or > 12.
    assert_eq!(
        s.vault.try_open_note_staged(&(100 * USDC), &12_000, &2_000, &DAY, &DAY, &0),
        Err(Ok(Error::InvalidStageCount))
    );
    assert_eq!(
        s.vault.try_open_note_staged(&(100 * USDC), &12_000, &2_000, &DAY, &DAY, &13),
        Err(Ok(Error::InvalidStageCount))
    );
}
