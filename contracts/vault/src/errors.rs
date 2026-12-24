use soroban_sdk::contracterror;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    /// Amount must be strictly positive.
    InvalidAmount = 1,
    /// Repayment cap must be between 11_000 and 13_000 bps (1.10x to 1.30x).
    InvalidCap = 2,
    /// Take rate must be between 1 and 10_000 bps.
    InvalidTakeRate = 3,
    /// Term or funding window is zero or longer than the allowed maximum.
    InvalidDuration = 4,
    /// The seller already has a note that is funding or repaying.
    NoteAlreadyActive = 5,
    /// No note exists with this id.
    NoteNotFound = 6,
    /// The note is not in the funding phase.
    NoteNotFunding = 7,
    /// The note is not in repayment.
    NoteNotRepaying = 8,
    /// The funding window has closed.
    FundingClosed = 9,
    /// The funding window is still open.
    FundingStillOpen = 10,
    /// The purchase is larger than the amount still needed to fill the note.
    ExceedsRemaining = 11,
    /// The note term has not ended yet.
    TermNotEnded = 12,
    /// Nothing is claimable or refundable for this account.
    NothingToClaim = 13,
    /// The note is not cancelled or expired, so contributions are not refundable.
    NotRefundable = 14,
    /// Not enough note shares.
    InsufficientShares = 15,
    /// Shares cannot be sent to the same address.
    SameAddress = 16,
    /// Arithmetic overflow.
    Overflow = 17,
    /// The note has already been settled as defaulted.
    AlreadySettled = 18,
    /// The note is already flagged delinquent.
    AlreadyDelinquent = 19,
    /// Stage count must be between 1 and 12 (and raise_target >= stage_count).
    InvalidStageCount = 20,
    /// API endpoint commitment cannot be changed while a note is active.
    EndpointLockedWhileActive = 21,
    /// Delinquent workout period has not ended yet; seller cannot settle default yet.
    WorkoutNotEnded = 22,
}
