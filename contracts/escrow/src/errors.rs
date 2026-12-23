use soroban_sdk::contracterror;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NotInitialized = 1,
    AlreadyInitialized = 2,
    AgreementNotFound = 3,
    MilestoneNotFound = 4,
    Unauthorized = 5,
    InvalidState = 6,
    ScopeHashMismatch = 7,
    InvalidAmount = 8,
    ProofMissing = 9,
    PolicyRejected = 10,
    NotYetDue = 11,
    AlreadyReleased = 12,
    Disputed = 13,
    InvalidSplit = 14,
    MilestoneOutOfOrder = 15,
}
