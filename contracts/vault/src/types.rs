use soroban_sdk::{contracttype, Address};

/// Fixed point scale for the cumulative repayment per share.
pub const SCALE: i128 = 1_000_000_000_000;
pub const BPS: i128 = 10_000;
pub const MIN_CAP_BPS: u32 = 11_000;
pub const MAX_CAP_BPS: u32 = 13_000;
/// Staged payout tranche bounds (1 = full upfront, 4 = 25% per milestone stage).
pub const MIN_STAGES: u32 = 1;
pub const MAX_STAGES: u32 = 12;
pub const MAX_FUNDING_WINDOW: u64 = 90 * 24 * 60 * 60;
pub const MAX_TERM: u64 = 730 * 24 * 60 * 60;

/// Share of each routed payment reserved for the seller while a note is
/// delinquent, so the seller keeps operating and revenue keeps flowing.
pub const DELINQUENT_SELLER_FLOOR_BPS: i128 = 2_000;
/// Extra share of each payment routed to backers on top of the take rate once
/// a note is delinquent.
pub const DELINQUENT_STEP_UP_BPS: i128 = 3_000;
/// Minimum workout window (30 days) a note must stay delinquent with stepped-up
/// collection before the seller can call settle_default to close it.
pub const DELINQUENT_WORKOUT_SECS: u64 = 30 * 24 * 60 * 60;

#[contracttype]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
pub enum NoteStatus {
    /// Backers can buy shares until the note fills or the window closes.
    Funding = 0,
    /// Filled. The advance went to the seller and payments repay backers.
    Repaying = 1,
    /// Backers received the full repayment cap.
    Repaid = 2,
    /// Seller cancelled while funding. Contributions are refundable.
    Cancelled = 3,
    /// Funding window closed before the note filled. Contributions are refundable.
    Expired = 4,
    /// Term ended before the cap was reached. Repayment continues at a higher rate.
    Delinquent = 5,
    /// Delinquent note closed by the seller after default settlement.
    Defaulted = 6,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub seller: Address,
    pub asset: Address,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Note {
    pub id: u32,
    pub status: NoteStatus,
    /// USDC the seller wants to raise, in stroops of the asset.
    pub raise_target: i128,
    pub raised: i128,
    /// Repayment cap as a multiple of the raise target, in bps.
    pub cap_bps: u32,
    /// Absolute repayment cap: raise_target * cap_bps / 10_000.
    pub repay_cap: i128,
    /// Share of every incoming payment routed to backers, in bps.
    pub take_rate_bps: u32,
    pub funding_deadline: u64,
    pub term_secs: u64,
    pub opened_at: u64,
    pub filled_at: u64,
    pub delinquent_at: u64,
    pub closed_at: u64,
    /// Total repaid to backers, including amounts not yet claimed.
    pub repaid: i128,
    /// Cumulative repayment per share, scaled by SCALE.
    pub acc_per_share: i128,
    /// Backer repayments too small to distribute yet, carried to the next payment.
    pub dust: i128,
    pub total_shares: i128,
    pub backer_count: u32,
    /// Revenue that reached the vault while this note was in repayment.
    pub revenue_total: i128,
    pub payment_count: u32,
    pub distinct_payers: u32,
    pub top_payer_amount: i128,
    /// Revenue received straight to the vault address, payer unknown.
    pub direct_revenue: i128,
    /// Revenue paid by the seller itself, a wash revenue signal.
    pub self_paid_revenue: i128,
    /// Number of principal payout stages (1 = full upfront, e.g. 4 = 25% per stage).
    pub stage_count: u32,
    /// Number of stages released to the seller so far (1 on fill, up to stage_count).
    pub stages_released: u32,
    /// Cumulative advance principal released to the seller.
    pub principal_released: i128,
    /// Funded advance principal still locked in vault escrow awaiting repayment milestones.
    pub principal_locked: i128,
    /// Locked advance principal returned pro rata to backers on delinquency.
    pub principal_returned: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Position {
    pub shares: i128,
    /// Repayment already accounted for this holder, scaled.
    pub debt: i128,
    /// Settled repayment not yet withdrawn.
    pub accrued: i128,
    pub claimed: i128,
    pub contribution: i128,
    pub refunded: bool,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SellerStats {
    pub notes_opened: u32,
    pub notes_repaid: u32,
    pub notes_defaulted: u32,
    /// Lifetime revenue routed through the vault.
    pub lifetime_revenue: i128,
    pub lifetime_payments: u32,
    /// Lifetime revenue forwarded to the seller.
    pub lifetime_to_seller: i128,
    /// Lifetime repayments allocated to backers.
    pub lifetime_to_backers: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RouteResult {
    pub note_id: u32,
    pub amount: i128,
    pub to_backers: i128,
    pub to_seller: i128,
    pub status: NoteStatus,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Transparency {
    pub note_id: u32,
    pub status: NoteStatus,
    pub revenue_total: i128,
    pub payment_count: u32,
    pub distinct_payers: u32,
    pub top_payer_amount: i128,
    /// Largest payer share of note revenue, in bps.
    pub top_payer_share_bps: u32,
    pub direct_revenue: i128,
    pub self_paid_revenue: i128,
    pub repaid: i128,
    pub repay_cap: i128,
    /// Seconds since the last routed payment. Zero when no payment yet.
    pub seconds_since_last_payment: u64,
    pub term_ends_at: u64,
}

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Note(u32),
    Position(u32, Address),
    Payer(u32, Address),
}
