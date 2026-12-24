#![no_std]
//! Accrua revenue vault.
//!
//! A seller points its paid API revenue (x402, MPP channel settlements or plain
//! transfers) at its vault. The seller opens a revenue note: backers fund an
//! advance, the advance goes to the seller when the note fills, and from then
//! on every payment that reaches the vault is split on the spot. A take rate
//! goes to note holders pro rata until the repayment cap is reached, and the
//! rest goes to the seller. Repayment happens at settlement, so it never
//! depends on the seller choosing to pay.

mod errors;
mod events;
mod storage;
mod types;

#[cfg(test)]
mod test;

pub use errors::Error;
pub use types::*;

use soroban_sdk::{contract, contractimpl, token, Address, BytesN, Env};
use storage as store;

#[contract]
pub struct AccruaVault;

#[contractimpl]
impl AccruaVault {
    /// Bind the vault to its seller and the settlement asset (a Stellar Asset
    /// Contract or any SEP-41 token).
    pub fn __constructor(env: Env, seller: Address, asset: Address) {
        store::set_config(&env, &Config { seller, asset });
        store::bump_instance(&env);
    }

    pub fn config(env: Env) -> Config {
        store::get_config(&env)
    }

    /// Open a revenue note (single upfront payout). Only one note can be funding or repaying at a time.
    pub fn open_note(
        env: Env,
        raise_target: i128,
        cap_bps: u32,
        take_rate_bps: u32,
        funding_window_secs: u64,
        term_secs: u64,
    ) -> Result<u32, Error> {
        Self::open_note_staged(
            env,
            raise_target,
            cap_bps,
            take_rate_bps,
            funding_window_secs,
            term_secs,
            1,
        )
    }

    /// Open a revenue note with milestone-based staged payouts (`stage_count` in 1..=12).
    /// On fill, the seller receives 1/stage_count of `raise_target` upfront and the rest
    /// stays locked in vault escrow (`accounted_balance`). Each subsequent tranche unlocks
    /// only after backers have received another tranche worth of repayments. If the note
    /// goes delinquent, all remaining locked principal returns pro rata to backers.
    pub fn open_note_staged(
        env: Env,
        raise_target: i128,
        cap_bps: u32,
        take_rate_bps: u32,
        funding_window_secs: u64,
        term_secs: u64,
        stage_count: u32,
    ) -> Result<u32, Error> {
        let cfg = store::get_config(&env);
        cfg.seller.require_auth();

        if raise_target <= 0 {
            return Err(Error::InvalidAmount);
        }
        if !(MIN_CAP_BPS..=MAX_CAP_BPS).contains(&cap_bps) {
            return Err(Error::InvalidCap);
        }
        if take_rate_bps == 0 || take_rate_bps > 10_000 {
            return Err(Error::InvalidTakeRate);
        }
        if funding_window_secs == 0
            || funding_window_secs > MAX_FUNDING_WINDOW
            || term_secs == 0
            || term_secs > MAX_TERM
        {
            return Err(Error::InvalidDuration);
        }
        if !(MIN_STAGES..=MAX_STAGES).contains(&stage_count)
            || raise_target < stage_count as i128
        {
            return Err(Error::InvalidStageCount);
        }

        Self::settle_inflow(&env, None)?;
        if store::active_note(&env).is_some() {
            return Err(Error::NoteAlreadyActive);
        }

        let repay_cap = raise_target
            .checked_mul(cap_bps as i128)
            .ok_or(Error::Overflow)?
            / BPS;

        let now = env.ledger().timestamp();
        let id = store::note_count(&env) + 1;
        let note = Note {
            id,
            status: NoteStatus::Funding,
            raise_target,
            raised: 0,
            cap_bps,
            repay_cap,
            take_rate_bps,
            funding_deadline: now + funding_window_secs,
            term_secs,
            opened_at: now,
            filled_at: 0,
            delinquent_at: 0,
            closed_at: 0,
            repaid: 0,
            acc_per_share: 0,
            dust: 0,
            total_shares: 0,
            backer_count: 0,
            revenue_total: 0,
            payment_count: 0,
            distinct_payers: 0,
            top_payer_amount: 0,
            direct_revenue: 0,
            self_paid_revenue: 0,
            stage_count,
            stages_released: 0,
            principal_released: 0,
            principal_locked: 0,
            principal_returned: 0,
        };
        store::set_note(&env, &note);
        store::set_note_count(&env, id);
        store::set_active_note(&env, Some(id));
        let mut stats = store::stats(&env);
        stats.notes_opened += 1;
        store::set_stats(&env, &stats);
        store::bump_instance(&env);

        events::NoteOpened {
            note_id: id,
            seller: cfg.seller,
            raise_target,
            repay_cap,
            take_rate_bps,
            funding_deadline: note.funding_deadline,
            term_secs,
        }
        .publish(&env);
        Ok(id)
    }

    /// Commit the SHA-256 hash of the seller's canonical x402 API endpoint
    /// on-chain so clients and watchdogs can verify payment routing.
    /// Locked while any note is active to prevent silent endpoint swaps.
    pub fn set_endpoint_commitment(env: Env, origin_hash: BytesN<32>) -> Result<(), Error> {
        let cfg = store::get_config(&env);
        cfg.seller.require_auth();
        if store::active_note(&env).is_some() {
            return Err(Error::EndpointLockedWhileActive);
        }
        store::set_endpoint_commitment(&env, &origin_hash);
        store::bump_instance(&env);
        events::EndpointCommitted {
            seller: cfg.seller,
            origin_hash,
        }
        .publish(&env);
        Ok(())
    }

    /// Buy note shares with the settlement asset while the note is funding.
    /// One share equals one unit of the asset. When the raise target is met the
    /// note fills and the advance is sent to the seller in the same call.
    pub fn buy_shares(
        env: Env,
        backer: Address,
        note_id: u32,
        amount: i128,
    ) -> Result<i128, Error> {
        backer.require_auth();
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        let mut note = store::get_note(&env, note_id).ok_or(Error::NoteNotFound)?;
        if note.status != NoteStatus::Funding {
            return Err(Error::NoteNotFunding);
        }
        if env.ledger().timestamp() > note.funding_deadline {
            return Err(Error::FundingClosed);
        }
        let remaining = note.raise_target - note.raised;
        if amount > remaining {
            return Err(Error::ExceedsRemaining);
        }

        let cfg = store::get_config(&env);
        let vault = env.current_contract_address();
        token::TokenClient::new(&env, &cfg.asset).transfer(&backer, &vault, &amount);
        store::set_accounted(&env, store::accounted(&env) + amount);

        let mut pos = store::get_position(&env, note_id, &backer);
        if pos.shares == 0 {
            note.backer_count += 1;
        }
        pos.shares += amount;
        pos.contribution += amount;
        store::set_position(&env, note_id, &backer, &pos);

        note.raised += amount;
        note.total_shares += amount;

        events::SharesBought {
            note_id,
            backer,
            amount,
            raised: note.raised,
        }
        .publish(&env);

        if note.raised == note.raise_target {
            let stage_size = note.raise_target / (note.stage_count as i128);
            let first_release = if note.stage_count == 1 {
                note.raised
            } else {
                stage_size
            };
            let locked = note.raised - first_release;
            token::TokenClient::new(&env, &cfg.asset).transfer(&vault, &cfg.seller, &first_release);
            // Keep locked tranches inside accounted_balance so sync() never treats them as revenue.
            store::set_accounted(&env, store::accounted(&env) - first_release);
            note.stages_released = 1;
            note.principal_released = first_release;
            note.principal_locked = locked;
            note.status = NoteStatus::Repaying;
            note.filled_at = env.ledger().timestamp();
            events::NoteFilled {
                note_id,
                seller: cfg.seller.clone(),
                advance: first_release,
                repay_cap: note.repay_cap,
            }
            .publish(&env);
            if note.stage_count > 1 {
                events::StageReleased {
                    note_id,
                    seller: cfg.seller.clone(),
                    stage: 1,
                    amount: first_release,
                    remaining_locked: locked,
                }
                .publish(&env);
            }
        }
        store::set_note(&env, &note);
        store::bump_instance(&env);
        Ok(pos.shares)
    }

    /// Seller cancels a note that is still funding. Backers can refund.
    pub fn cancel_note(env: Env, note_id: u32) -> Result<(), Error> {
        let cfg = store::get_config(&env);
        cfg.seller.require_auth();
        let mut note = store::get_note(&env, note_id).ok_or(Error::NoteNotFound)?;
        if note.status != NoteStatus::Funding {
            return Err(Error::NoteNotFunding);
        }
        note.status = NoteStatus::Cancelled;
        note.closed_at = env.ledger().timestamp();
        store::set_note(&env, &note);
        store::set_active_note(&env, None);
        store::bump_instance(&env);
        events::NoteCancelled {
            note_id,
            raised: note.raised,
        }
        .publish(&env);
        Ok(())
    }

    /// Anyone can expire a funding note whose window closed before it filled.
    pub fn expire_note(env: Env, note_id: u32) -> Result<(), Error> {
        let mut note = store::get_note(&env, note_id).ok_or(Error::NoteNotFound)?;
        if note.status != NoteStatus::Funding {
            return Err(Error::NoteNotFunding);
        }
        if env.ledger().timestamp() <= note.funding_deadline {
            return Err(Error::FundingStillOpen);
        }
        note.status = NoteStatus::Expired;
        note.closed_at = env.ledger().timestamp();
        store::set_note(&env, &note);
        store::set_active_note(&env, None);
        store::bump_instance(&env);
        events::NoteExpired {
            note_id,
            raised: note.raised,
        }
        .publish(&env);
        Ok(())
    }

    /// Refund a contribution to a cancelled or expired note.
    pub fn refund(env: Env, backer: Address, note_id: u32) -> Result<i128, Error> {
        backer.require_auth();
        let note = store::get_note(&env, note_id).ok_or(Error::NoteNotFound)?;
        if note.status != NoteStatus::Cancelled && note.status != NoteStatus::Expired {
            return Err(Error::NotRefundable);
        }
        let mut pos = store::get_position(&env, note_id, &backer);
        if pos.refunded || pos.contribution == 0 {
            return Err(Error::NothingToClaim);
        }
        let amount = pos.contribution;
        pos.refunded = true;
        pos.shares = 0;
        store::set_position(&env, note_id, &backer, &pos);
        store::set_accounted(&env, store::accounted(&env) - amount);
        let cfg = store::get_config(&env);
        token::TokenClient::new(&env, &cfg.asset).transfer(
            &env.current_contract_address(),
            &backer,
            &amount,
        );
        store::bump_instance(&env);
        events::ContributionRefunded {
            note_id,
            backer,
            amount,
        }
        .publish(&env);
        Ok(amount)
    }

    /// Pay the vault as an identified payer. Works for x402 facilitators, MPP
    /// channel settlements and plain payments. The payment is routed at once.
    pub fn pay(env: Env, payer: Address, amount: i128) -> Result<RouteResult, Error> {
        payer.require_auth();
        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        let cfg = store::get_config(&env);
        token::TokenClient::new(&env, &cfg.asset).transfer(
            &payer,
            env.current_contract_address(),
            &amount,
        );
        Self::settle_inflow(&env, Some(payer))
    }

    /// Route any settlement asset that arrived straight at the vault address,
    /// for example an x402 payment whose payTo is the vault. Permissionless.
    pub fn sync(env: Env) -> Result<RouteResult, Error> {
        Self::settle_inflow(&env, None)
    }

    /// Anyone can flag a note delinquent once its term ended below the cap.
    /// Any remaining locked staged principal is returned pro rata directly
    /// into the backer O(1) claim pool.
    pub fn mark_delinquent(env: Env, note_id: u32) -> Result<(), Error> {
        Self::settle_inflow(&env, None)?;
        let mut note = store::get_note(&env, note_id).ok_or(Error::NoteNotFound)?;
        if note.status == NoteStatus::Delinquent {
            return Err(Error::AlreadyDelinquent);
        }
        if note.status != NoteStatus::Repaying {
            return Err(Error::NoteNotRepaying);
        }
        if env.ledger().timestamp() <= note.filled_at + note.term_secs {
            return Err(Error::TermNotEnded);
        }

        let cfg = store::get_config(&env);
        let token = token::TokenClient::new(&env, &cfg.asset);
        let mut closed_by_return = false;

        if note.principal_locked > 0 {
            let locked = note.principal_locked;
            let remaining_cap = note.repay_cap - note.repaid;
            let returned = locked.min(remaining_cap);
            let excess = locked - returned;
            note.principal_locked = 0;
            note.principal_returned = returned;

            let mut stats = store::stats(&env);
            if returned > 0 {
                let distributable = returned + note.dust;
                let delta = distributable.checked_mul(SCALE).ok_or(Error::Overflow)?
                    / note.total_shares;
                let distributed = delta * note.total_shares / SCALE;
                note.acc_per_share += delta;
                note.dust = distributable - distributed;
                note.repaid += returned;
                stats.lifetime_to_backers += returned;
            }
            if excess > 0 {
                store::set_accounted(&env, store::accounted(&env) - excess);
                Self::send(&env, &token, &cfg.seller, excess);
            }

            events::LockedPrincipalReturned {
                note_id,
                amount: returned,
                refunded_excess: excess,
                repaid: note.repaid,
            }
            .publish(&env);

            if note.repaid >= note.repay_cap {
                if note.dust > 0 {
                    let dust = note.dust;
                    note.dust = 0;
                    store::set_accounted(&env, store::accounted(&env) - dust);
                    Self::send(&env, &token, &cfg.seller, dust);
                    stats.lifetime_to_seller += dust;
                }
                note.status = NoteStatus::Repaid;
                note.closed_at = env.ledger().timestamp();
                stats.notes_repaid += 1;
                closed_by_return = true;
            }
            store::set_stats(&env, &stats);
        }

        if closed_by_return {
            store::set_note(&env, &note);
            store::set_active_note(&env, None);
            store::bump_instance(&env);
            events::NoteRepaid {
                note_id,
                repaid: note.repaid,
            }
            .publish(&env);
            return Ok(());
        }

        note.status = NoteStatus::Delinquent;
        note.delinquent_at = env.ledger().timestamp();
        store::set_note(&env, &note);
        store::bump_instance(&env);
        events::NoteDelinquent {
            note_id,
            repaid: note.repaid,
            repay_cap: note.repay_cap,
        }
        .publish(&env);
        Ok(())
    }

    /// Seller closes a delinquent note. The note stays on record as defaulted.
    pub fn settle_default(env: Env, note_id: u32) -> Result<(), Error> {
        let cfg = store::get_config(&env);
        cfg.seller.require_auth();
        Self::settle_inflow(&env, None)?;
        let mut note = store::get_note(&env, note_id).ok_or(Error::NoteNotFound)?;
        if note.status == NoteStatus::Defaulted {
            return Err(Error::AlreadySettled);
        }
        if note.status != NoteStatus::Delinquent {
            return Err(Error::NoteNotRepaying);
        }
        if env.ledger().timestamp() <= note.delinquent_at + DELINQUENT_WORKOUT_SECS {
            return Err(Error::WorkoutNotEnded);
        }
        note.status = NoteStatus::Defaulted;
        note.closed_at = env.ledger().timestamp();
        store::set_note(&env, &note);
        if store::active_note(&env) == Some(note_id) {
            store::set_active_note(&env, None);
        }
        let mut stats = store::stats(&env);
        stats.notes_defaulted += 1;
        store::set_stats(&env, &stats);
        store::bump_instance(&env);
        events::NoteDefaulted {
            note_id,
            repaid: note.repaid,
            repay_cap: note.repay_cap,
        }
        .publish(&env);
        Ok(())
    }

    /// Withdraw repayment owed to a note holder.
    pub fn claim(env: Env, backer: Address, note_id: u32) -> Result<i128, Error> {
        backer.require_auth();
        let note = store::get_note(&env, note_id).ok_or(Error::NoteNotFound)?;
        let mut pos = store::get_position(&env, note_id, &backer);
        Self::settle_position(&note, &mut pos)?;
        let amount = pos.accrued;
        if amount <= 0 {
            return Err(Error::NothingToClaim);
        }
        pos.accrued = 0;
        pos.claimed += amount;
        store::set_position(&env, note_id, &backer, &pos);
        store::set_accounted(&env, store::accounted(&env) - amount);
        let cfg = store::get_config(&env);
        token::TokenClient::new(&env, &cfg.asset).transfer(
            &env.current_contract_address(),
            &backer,
            &amount,
        );
        store::bump_instance(&env);
        events::RepaymentClaimed {
            note_id,
            backer,
            amount,
        }
        .publish(&env);
        Ok(amount)
    }

    /// Transfer note shares. Pending repayment stays with the sender.
    pub fn transfer_shares(
        env: Env,
        from: Address,
        to: Address,
        note_id: u32,
        shares: i128,
    ) -> Result<(), Error> {
        from.require_auth();
        if shares <= 0 {
            return Err(Error::InvalidAmount);
        }
        if from == to {
            return Err(Error::SameAddress);
        }
        let note = store::get_note(&env, note_id).ok_or(Error::NoteNotFound)?;
        if note.status != NoteStatus::Repaying && note.status != NoteStatus::Delinquent {
            return Err(Error::NoteNotRepaying);
        }
        let mut from_pos = store::get_position(&env, note_id, &from);
        if from_pos.shares < shares {
            return Err(Error::InsufficientShares);
        }
        let mut to_pos = store::get_position(&env, note_id, &to);
        Self::settle_position(&note, &mut from_pos)?;
        Self::settle_position(&note, &mut to_pos)?;
        from_pos.shares -= shares;
        to_pos.shares += shares;
        from_pos.debt = Self::debt_for(&note, from_pos.shares)?;
        to_pos.debt = Self::debt_for(&note, to_pos.shares)?;
        store::set_position(&env, note_id, &from, &from_pos);
        store::set_position(&env, note_id, &to, &to_pos);
        store::bump_instance(&env);
        events::SharesTransferred {
            note_id,
            from,
            to,
            shares,
        }
        .publish(&env);
        Ok(())
    }

    // ----- views -----

    pub fn get_note(env: Env, note_id: u32) -> Result<Note, Error> {
        store::get_note(&env, note_id).ok_or(Error::NoteNotFound)
    }

    pub fn note_count(env: Env) -> u32 {
        store::note_count(&env)
    }

    pub fn active_note(env: Env) -> Option<u32> {
        store::active_note(&env)
    }

    pub fn position(env: Env, note_id: u32, holder: Address) -> Position {
        store::get_position(&env, note_id, &holder)
    }

    pub fn shares_of(env: Env, note_id: u32, holder: Address) -> i128 {
        store::get_position(&env, note_id, &holder).shares
    }

    /// Repayment a holder could withdraw right now.
    pub fn claimable(env: Env, note_id: u32, holder: Address) -> Result<i128, Error> {
        let note = store::get_note(&env, note_id).ok_or(Error::NoteNotFound)?;
        let mut pos = store::get_position(&env, note_id, &holder);
        Self::settle_position(&note, &mut pos)?;
        Ok(pos.accrued)
    }

    pub fn paid_by(env: Env, note_id: u32, payer: Address) -> i128 {
        store::get_payer(&env, note_id, &payer)
    }

    pub fn seller_stats(env: Env) -> SellerStats {
        store::stats(&env)
    }

    pub fn last_payment_at(env: Env) -> u64 {
        store::last_payment_at(&env)
    }

    pub fn endpoint_commitment(env: Env) -> Option<BytesN<32>> {
        store::endpoint_commitment(&env)
    }

    /// Live revenue, payer diversity and concentration for a note.
    pub fn transparency(env: Env, note_id: u32) -> Result<Transparency, Error> {
        let note = store::get_note(&env, note_id).ok_or(Error::NoteNotFound)?;
        let top_share = if note.revenue_total > 0 {
            (note.top_payer_amount * BPS / note.revenue_total) as u32
        } else {
            0
        };
        let last = store::last_payment_at(&env);
        let now = env.ledger().timestamp();
        Ok(Transparency {
            note_id,
            status: note.status,
            revenue_total: note.revenue_total,
            payment_count: note.payment_count,
            distinct_payers: note.distinct_payers,
            top_payer_amount: note.top_payer_amount,
            top_payer_share_bps: top_share,
            direct_revenue: note.direct_revenue,
            self_paid_revenue: note.self_paid_revenue,
            repaid: note.repaid,
            repay_cap: note.repay_cap,
            seconds_since_last_payment: if last == 0 {
                0
            } else {
                now.saturating_sub(last)
            },
            term_ends_at: if note.filled_at == 0 {
                0
            } else {
                note.filled_at + note.term_secs
            },
        })
    }

    /// Settlement asset held by the vault.
    pub fn vault_balance(env: Env) -> i128 {
        let cfg = store::get_config(&env);
        token::TokenClient::new(&env, &cfg.asset).balance(&env.current_contract_address())
    }

    /// Settlement asset held for backers and not yet withdrawn.
    pub fn accounted_balance(env: Env) -> i128 {
        store::accounted(&env)
    }

    /// Keep the vault instance alive. Permissionless.
    pub fn extend_ttl(env: Env) {
        store::bump_instance(&env);
    }
}

impl AccruaVault {
    fn debt_for(note: &Note, shares: i128) -> Result<i128, Error> {
        Ok(shares
            .checked_mul(note.acc_per_share)
            .ok_or(Error::Overflow)?
            / SCALE)
    }

    fn settle_position(note: &Note, pos: &mut Position) -> Result<(), Error> {
        let accumulated = Self::debt_for(note, pos.shares)?;
        if accumulated > pos.debt {
            pos.accrued += accumulated - pos.debt;
        }
        pos.debt = accumulated;
        Ok(())
    }

    /// Route every unit of the asset that reached the vault and is not owed to
    /// backers yet.
    fn settle_inflow(env: &Env, payer: Option<Address>) -> Result<RouteResult, Error> {
        let cfg = store::get_config(env);
        let vault = env.current_contract_address();
        let token = token::TokenClient::new(env, &cfg.asset);
        let balance = token.balance(&vault);
        let accounted = store::accounted(env);
        let inflow = balance - accounted;
        if inflow <= 0 {
            let id = store::active_note(env).unwrap_or(0);
            let status = match store::active_note(env).and_then(|i| store::get_note(env, i)) {
                Some(n) => n.status,
                None => NoteStatus::Repaid,
            };
            return Ok(RouteResult {
                note_id: id,
                amount: 0,
                to_backers: 0,
                to_seller: 0,
                status,
            });
        }

        let mut stats = store::stats(env);
        stats.lifetime_revenue += inflow;
        stats.lifetime_payments += 1;
        store::set_last_payment_at(env, env.ledger().timestamp());

        let active = store::active_note(env).and_then(|id| store::get_note(env, id));
        let mut note = match active {
            Some(n) if n.status == NoteStatus::Repaying || n.status == NoteStatus::Delinquent => n,
            _ => {
                // No note in repayment: everything belongs to the seller.
                Self::send(env, &token, &cfg.seller, inflow);
                stats.lifetime_to_seller += inflow;
                store::set_stats(env, &stats);
                store::bump_instance(env);
                let result = RouteResult {
                    note_id: 0,
                    amount: inflow,
                    to_backers: 0,
                    to_seller: inflow,
                    status: NoteStatus::Repaid,
                };
                events::RevenueRouted {
                    note_id: 0,
                    payer,
                    amount: inflow,
                    to_backers: 0,
                    to_seller: inflow,
                    repaid: 0,
                }
                .publish(env);
                return Ok(result);
            }
        };

        // Revenue transparency for the note.
        note.revenue_total += inflow;
        note.payment_count += 1;
        match &payer {
            Some(p) => {
                let before = store::get_payer(env, note.id, p);
                if before == 0 {
                    note.distinct_payers += 1;
                }
                let after = before + inflow;
                store::set_payer(env, note.id, p, after);
                if after > note.top_payer_amount {
                    note.top_payer_amount = after;
                }
                if *p == cfg.seller {
                    note.self_paid_revenue += inflow;
                }
            }
            None => note.direct_revenue += inflow,
        }

        let remaining_cap = note.repay_cap - note.repaid;
        let rate: i128 = if note.status == NoteStatus::Delinquent {
            let stepped = note.take_rate_bps as i128 + DELINQUENT_STEP_UP_BPS;
            stepped.min(BPS - DELINQUENT_SELLER_FLOOR_BPS)
        } else {
            note.take_rate_bps as i128
        };
        let mut to_backers = inflow.checked_mul(rate).ok_or(Error::Overflow)? / BPS;
        if to_backers > remaining_cap {
            to_backers = remaining_cap;
        }

        // Distribute pro rata, carrying sub-unit dust to the next payment.
        let distributable = to_backers + note.dust;
        let delta = distributable.checked_mul(SCALE).ok_or(Error::Overflow)? / note.total_shares;
        let distributed = delta * note.total_shares / SCALE;
        note.acc_per_share += delta;
        note.dust = distributable - distributed;
        note.repaid += to_backers;

        let to_seller = inflow - to_backers;
        if to_seller > 0 {
            Self::send(env, &token, &cfg.seller, to_seller);
        }
        // Backer share stays in the vault until claimed.
        store::set_accounted(env, accounted + to_backers);

        // Unlock staged principal tranches as backers receive repayment milestones.
        if note.status == NoteStatus::Repaying && note.principal_locked > 0 {
            Self::unlock_stages(env, &cfg, &token, &mut note);
        }

        stats.lifetime_to_seller += to_seller;
        stats.lifetime_to_backers += to_backers;

        let mut closed = false;
        if note.repaid >= note.repay_cap {
            // Rounding dust that can never be distributed goes to the seller.
            if note.dust > 0 {
                let dust = note.dust;
                note.dust = 0;
                store::set_accounted(env, store::accounted(env) - dust);
                Self::send(env, &token, &cfg.seller, dust);
                stats.lifetime_to_seller += dust;
            }
            note.status = NoteStatus::Repaid;
            note.closed_at = env.ledger().timestamp();
            stats.notes_repaid += 1;
            closed = true;
        }
        store::set_note(env, &note);
        if closed {
            store::set_active_note(env, None);
        }
        store::set_stats(env, &stats);
        store::bump_instance(env);

        events::RevenueRouted {
            note_id: note.id,
            payer,
            amount: inflow,
            to_backers,
            to_seller,
            repaid: note.repaid,
        }
        .publish(env);
        if closed {
            events::NoteRepaid {
                note_id: note.id,
                repaid: note.repaid,
            }
            .publish(env);
        }

        Ok(RouteResult {
            note_id: note.id,
            amount: inflow,
            to_backers,
            to_seller,
            status: note.status,
        })
    }

    fn unlock_stages(
        env: &Env,
        cfg: &Config,
        token: &token::TokenClient,
        note: &mut Note,
    ) {
        if note.stage_count <= 1 || note.principal_locked <= 0 {
            return;
        }
        let stage_size = note.raise_target / (note.stage_count as i128);
        if stage_size <= 0 {
            return;
        }
        let target_stages = if note.repaid >= note.repay_cap {
            note.stage_count
        } else {
            let earned = (note.repaid / stage_size) as u32;
            1u32.saturating_add(earned).min(note.stage_count)
        };
        if target_stages <= note.stages_released {
            return;
        }
        let release = if target_stages == note.stage_count {
            note.principal_locked
        } else {
            let delta_stages = (target_stages - note.stages_released) as i128;
            (delta_stages * stage_size).min(note.principal_locked)
        };
        if release > 0 {
            note.stages_released = target_stages;
            note.principal_released += release;
            note.principal_locked -= release;
            store::set_accounted(env, store::accounted(env) - release);
            Self::send(env, token, &cfg.seller, release);
            events::StageReleased {
                note_id: note.id,
                seller: cfg.seller.clone(),
                stage: target_stages,
                amount: release,
                remaining_locked: note.principal_locked,
            }
            .publish(env);
        }
    }

    fn send(env: &Env, token: &token::TokenClient, to: &Address, amount: i128) {
        token.transfer(&env.current_contract_address(), to, &amount);
    }
}
