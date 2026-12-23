use soroban_sdk::{contracttype, Address, BytesN, Vec};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Status {
    Created,
    Accepted,
    Funded,
    ProofSubmitted,
    Released,
    Refunded,
    Disputed,
    Resolved,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Milestone {
    pub amount: i128,
    pub due_ledger: u32,
    pub status: Status,
    pub proof_hash: BytesN<32>,
    pub has_proof: bool,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Agreement {
    pub provider: Address,
    pub client: Address,
    pub agent: Address,
    pub arbiter: Address,
    pub token: Address,
    pub scope_hash: BytesN<32>,
    pub milestones: Vec<Milestone>,
    pub event_seq: u32,
    pub event_head: BytesN<32>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub admin: Address,
    pub arbiter_default: Address,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PolicyResult {
    pub passed: bool,
    pub reason_code: u32,
}
