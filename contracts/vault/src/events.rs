use soroban_sdk::{contractevent, Address, BytesN};

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct NoteOpened {
    #[topic]
    pub note_id: u32,
    #[topic]
    pub seller: Address,
    pub raise_target: i128,
    pub repay_cap: i128,
    pub take_rate_bps: u32,
    pub funding_deadline: u64,
    pub term_secs: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SharesBought {
    #[topic]
    pub note_id: u32,
    #[topic]
    pub backer: Address,
    pub amount: i128,
    pub raised: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct NoteFilled {
    #[topic]
    pub note_id: u32,
    #[topic]
    pub seller: Address,
    pub advance: i128,
    pub repay_cap: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct NoteCancelled {
    #[topic]
    pub note_id: u32,
    pub raised: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct NoteExpired {
    #[topic]
    pub note_id: u32,
    pub raised: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RevenueRouted {
    #[topic]
    pub note_id: u32,
    #[topic]
    pub payer: Option<Address>,
    pub amount: i128,
    pub to_backers: i128,
    pub to_seller: i128,
    pub repaid: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct NoteRepaid {
    #[topic]
    pub note_id: u32,
    pub repaid: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct NoteDelinquent {
    #[topic]
    pub note_id: u32,
    pub repaid: i128,
    pub repay_cap: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct NoteDefaulted {
    #[topic]
    pub note_id: u32,
    pub repaid: i128,
    pub repay_cap: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RepaymentClaimed {
    #[topic]
    pub note_id: u32,
    #[topic]
    pub backer: Address,
    pub amount: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ContributionRefunded {
    #[topic]
    pub note_id: u32,
    #[topic]
    pub backer: Address,
    pub amount: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SharesTransferred {
    #[topic]
    pub note_id: u32,
    #[topic]
    pub from: Address,
    #[topic]
    pub to: Address,
    pub shares: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct StageReleased {
    #[topic]
    pub note_id: u32,
    #[topic]
    pub seller: Address,
    pub stage: u32,
    pub amount: i128,
    pub remaining_locked: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct LockedPrincipalReturned {
    #[topic]
    pub note_id: u32,
    pub amount: i128,
    pub refunded_excess: i128,
    pub repaid: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct EndpointCommitted {
    #[topic]
    pub seller: Address,
    pub origin_hash: BytesN<32>,
}
