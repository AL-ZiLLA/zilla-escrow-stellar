#![no_std]
#![allow(clippy::too_many_arguments)]

mod errors;
mod events;
mod types;

use errors::Error;
use events::{advance_audit_head, payload_amount, payload_hash, payload_split, zero_hash};
use soroban_sdk::{contract, contractimpl, token, Address, BytesN, Env, Symbol, Vec};
use types::{Agreement, Config, Milestone, PolicyResult, Status};

const CONFIG_KEY: soroban_sdk::Symbol = soroban_sdk::symbol_short!("CFG");
const NEXT_ID_KEY: soroban_sdk::Symbol = soroban_sdk::symbol_short!("NXTID");

/// Extend storage through hackathon judging window (~35+ days at ~5s/ledger).
const TTL_THRESHOLD: u32 = 1_500_000;
const TTL_EXTEND_TO: u32 = 2_000_000;

fn extend_instance_ttl(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn extend_persistent_ttl<K: soroban_sdk::IntoVal<Env, soroban_sdk::Val>>(env: &Env, key: &K) {
    env.storage()
        .persistent()
        .extend_ttl(key, TTL_THRESHOLD, TTL_EXTEND_TO);
}

fn require_init(env: &Env) -> Result<Config, Error> {
    env.storage()
        .instance()
        .get(&CONFIG_KEY)
        .ok_or(Error::NotInitialized)
}

fn touch_audit(
    env: &Env,
    agreement: &mut Agreement,
    action: &[u8],
    id: u64,
    index: u32,
    payload: soroban_sdk::Bytes,
) {
    let prev = agreement.event_head.clone();
    agreement.event_seq = agreement.event_seq.saturating_add(1);
    agreement.event_head =
        advance_audit_head(env, &prev, agreement.event_seq, action, id, index, &payload);
}

fn prior_milestones_complete(milestones: &Vec<Milestone>, index: u32) -> bool {
    if index == 0 {
        return true;
    }
    for i in 0..index {
        let m = milestones.get(i).unwrap();
        match m.status {
            Status::Released | Status::Resolved | Status::Refunded => {}
            _ => return false,
        }
    }
    true
}

#[contract]
pub struct EscrowContract;

#[contractimpl]
impl EscrowContract {
    pub fn initialize(env: Env, admin: Address) -> Result<(), Error> {
        if env.storage().instance().has(&CONFIG_KEY) {
            return Err(Error::AlreadyInitialized);
        }
        admin.require_auth();
        let cfg = Config {
            admin: admin.clone(),
            arbiter_default: admin,
        };
        env.storage().instance().set(&CONFIG_KEY, &cfg);
        env.storage().instance().set(&NEXT_ID_KEY, &1u64);
        extend_instance_ttl(&env);
        Ok(())
    }

    pub fn create_agreement(
        env: Env,
        provider: Address,
        client: Address,
        agent: Address,
        arbiter: Address,
        token: Address,
        scope_hash: BytesN<32>,
        amounts: Vec<i128>,
        due_ledgers: Vec<u32>,
    ) -> Result<u64, Error> {
        require_init(&env)?;
        provider.require_auth();

        if amounts.len() != due_ledgers.len() || amounts.is_empty() {
            return Err(Error::InvalidAmount);
        }

        let mut milestones = Vec::new(&env);
        for i in 0..amounts.len() {
            let amount = amounts.get(i).unwrap();
            if amount <= 0 {
                return Err(Error::InvalidAmount);
            }
            milestones.push_back(Milestone {
                amount,
                due_ledger: due_ledgers.get(i).unwrap(),
                status: Status::Created,
                proof_hash: zero_hash(&env),
                has_proof: false,
            });
        }

        let mut next_id: u64 = env.storage().instance().get(&NEXT_ID_KEY).unwrap_or(1);
        let id = next_id;
        next_id = next_id.saturating_add(1);
        env.storage().instance().set(&NEXT_ID_KEY, &next_id);

        let head = zero_hash(&env);
        let mut agreement = Agreement {
            provider,
            client,
            agent,
            arbiter,
            token,
            scope_hash,
            milestones,
            event_seq: 0,
            event_head: head.clone(),
        };

        touch_audit(
            &env,
            &mut agreement,
            b"created",
            id,
            0,
            soroban_sdk::Bytes::new(&env),
        );
        let key = (Symbol::new(&env, "AGR"), id);
        env.storage().persistent().set(&key, &agreement);
        extend_persistent_ttl(&env, &key);
        extend_instance_ttl(&env);

        env.events().publish((Symbol::new(&env, "created"), id), ());
        Ok(id)
    }

    pub fn accept_agreement(
        env: Env,
        id: u64,
        client: Address,
        scope_hash: BytesN<32>,
    ) -> Result<(), Error> {
        require_init(&env)?;
        client.require_auth();

        let key = (Symbol::new(&env, "AGR"), id);
        let mut agreement: Agreement = env
            .storage()
            .persistent()
            .get(&key)
            .ok_or(Error::AgreementNotFound)?;

        if agreement.client != client {
            return Err(Error::Unauthorized);
        }
        if agreement.scope_hash != scope_hash {
            return Err(Error::ScopeHashMismatch);
        }

        for i in 0..agreement.milestones.len() {
            let mut m = agreement.milestones.get(i).unwrap();
            if m.status != Status::Created {
                return Err(Error::InvalidState);
            }
            m.status = Status::Accepted;
            agreement.milestones.set(i, m);
        }

        touch_audit(
            &env,
            &mut agreement,
            b"accepted",
            id,
            0,
            soroban_sdk::Bytes::new(&env),
        );
        env.storage().persistent().set(&key, &agreement);
        extend_persistent_ttl(&env, &key);
        env.events()
            .publish((Symbol::new(&env, "accepted"), id), ());
        Ok(())
    }

    pub fn fund_milestone(env: Env, id: u64, index: u32) -> Result<(), Error> {
        require_init(&env)?;
        let key = (Symbol::new(&env, "AGR"), id);
        let mut agreement: Agreement = env
            .storage()
            .persistent()
            .get(&key)
            .ok_or(Error::AgreementNotFound)?;

        agreement.client.require_auth();

        if index >= agreement.milestones.len() {
            return Err(Error::MilestoneNotFound);
        }
        if !prior_milestones_complete(&agreement.milestones, index) {
            return Err(Error::MilestoneOutOfOrder);
        }

        let mut m = agreement.milestones.get(index).unwrap();
        if m.status != Status::Accepted {
            return Err(Error::InvalidState);
        }

        let contract_addr = env.current_contract_address();
        let token_client = token::Client::new(&env, &agreement.token);
        token_client.transfer(&agreement.client, &contract_addr, &m.amount);

        m.status = Status::Funded;
        agreement.milestones.set(index, m.clone());
        let payload = payload_amount(&env, m.amount);
        touch_audit(&env, &mut agreement, b"funded", id, index, payload);
        env.storage().persistent().set(&key, &agreement);
        extend_persistent_ttl(&env, &key);

        env.events()
            .publish((Symbol::new(&env, "funded"), id, index), m.amount);
        Ok(())
    }

    pub fn submit_proof(
        env: Env,
        id: u64,
        index: u32,
        proof_hash: BytesN<32>,
        caller: Address,
    ) -> Result<(), Error> {
        require_init(&env)?;
        caller.require_auth();

        let key = (Symbol::new(&env, "AGR"), id);
        let mut agreement: Agreement = env
            .storage()
            .persistent()
            .get(&key)
            .ok_or(Error::AgreementNotFound)?;

        if caller != agreement.agent && caller != agreement.provider {
            return Err(Error::Unauthorized);
        }
        if index >= agreement.milestones.len() {
            return Err(Error::MilestoneNotFound);
        }

        let mut m = agreement.milestones.get(index).unwrap();
        if m.status != Status::Funded {
            return Err(Error::InvalidState);
        }

        m.proof_hash = proof_hash.clone();
        m.has_proof = true;
        m.status = Status::ProofSubmitted;
        agreement.milestones.set(index, m);

        let payload = payload_hash(&env, &proof_hash);
        touch_audit(&env, &mut agreement, b"proof", id, index, payload);
        env.storage().persistent().set(&key, &agreement);
        extend_persistent_ttl(&env, &key);

        env.events()
            .publish((Symbol::new(&env, "proof"), id, index), proof_hash);
        Ok(())
    }

    pub fn check_policy(env: Env, id: u64, index: u32) -> Result<PolicyResult, Error> {
        require_init(&env)?;
        let key = (Symbol::new(&env, "AGR"), id);
        let agreement: Agreement = env
            .storage()
            .persistent()
            .get(&key)
            .ok_or(Error::AgreementNotFound)?;

        if index >= agreement.milestones.len() {
            return Err(Error::MilestoneNotFound);
        }

        let m = agreement.milestones.get(index).unwrap();

        if m.status == Status::Disputed {
            return Ok(PolicyResult {
                passed: false,
                reason_code: Error::Disputed as u32,
            });
        }
        if m.status != Status::ProofSubmitted && m.status != Status::Funded {
            return Ok(PolicyResult {
                passed: false,
                reason_code: Error::InvalidState as u32,
            });
        }
        if !m.has_proof {
            return Ok(PolicyResult {
                passed: false,
                reason_code: Error::ProofMissing as u32,
            });
        }
        if !prior_milestones_complete(&agreement.milestones, index) {
            return Ok(PolicyResult {
                passed: false,
                reason_code: Error::MilestoneOutOfOrder as u32,
            });
        }

        let ledger = env.ledger().sequence();
        if ledger > m.due_ledger {
            return Ok(PolicyResult {
                passed: false,
                reason_code: Error::InvalidState as u32,
            });
        }

        Ok(PolicyResult {
            passed: true,
            reason_code: 0,
        })
    }

    pub fn release_milestone(env: Env, id: u64, index: u32) -> Result<(), Error> {
        require_init(&env)?;
        agreement_client_auth_and_release(&env, id, index)
    }

    pub fn refund_milestone(env: Env, id: u64, index: u32, caller: Address) -> Result<(), Error> {
        require_init(&env)?;
        caller.require_auth();

        let key = (Symbol::new(&env, "AGR"), id);
        let mut agreement: Agreement = env
            .storage()
            .persistent()
            .get(&key)
            .ok_or(Error::AgreementNotFound)?;

        if caller != agreement.client && caller != agreement.provider {
            return Err(Error::Unauthorized);
        }
        if index >= agreement.milestones.len() {
            return Err(Error::MilestoneNotFound);
        }

        let mut m = agreement.milestones.get(index).unwrap();
        if m.status != Status::Funded && m.status != Status::ProofSubmitted {
            return Err(Error::InvalidState);
        }

        let ledger = env.ledger().sequence();
        if ledger <= m.due_ledger {
            return Err(Error::NotYetDue);
        }

        let contract_addr = env.current_contract_address();
        let token_client = token::Client::new(&env, &agreement.token);
        token_client.transfer(&contract_addr, &agreement.client, &m.amount);

        m.status = Status::Refunded;
        agreement.milestones.set(index, m.clone());
        let payload = payload_amount(&env, m.amount);
        touch_audit(&env, &mut agreement, b"refunded", id, index, payload);
        env.storage().persistent().set(&key, &agreement);
        extend_persistent_ttl(&env, &key);

        env.events()
            .publish((Symbol::new(&env, "refunded"), id, index), m.amount);
        Ok(())
    }

    pub fn open_dispute(
        env: Env,
        id: u64,
        index: u32,
        reason_hash: BytesN<32>,
        caller: Address,
    ) -> Result<(), Error> {
        require_init(&env)?;
        caller.require_auth();

        let key = (Symbol::new(&env, "AGR"), id);
        let mut agreement: Agreement = env
            .storage()
            .persistent()
            .get(&key)
            .ok_or(Error::AgreementNotFound)?;

        if caller != agreement.client && caller != agreement.provider {
            return Err(Error::Unauthorized);
        }
        if index >= agreement.milestones.len() {
            return Err(Error::MilestoneNotFound);
        }

        let mut m = agreement.milestones.get(index).unwrap();
        if m.status != Status::Funded && m.status != Status::ProofSubmitted {
            return Err(Error::InvalidState);
        }

        m.status = Status::Disputed;
        agreement.milestones.set(index, m);

        let payload = payload_hash(&env, &reason_hash);
        touch_audit(&env, &mut agreement, b"disputed", id, index, payload);
        env.storage().persistent().set(&key, &agreement);
        extend_persistent_ttl(&env, &key);

        env.events()
            .publish((Symbol::new(&env, "disputed"), id, index), reason_hash);
        Ok(())
    }

    pub fn resolve_dispute(
        env: Env,
        id: u64,
        index: u32,
        provider_bps: u32,
        arbiter: Address,
    ) -> Result<(), Error> {
        require_init(&env)?;
        arbiter.require_auth();

        let key = (Symbol::new(&env, "AGR"), id);
        let mut agreement: Agreement = env
            .storage()
            .persistent()
            .get(&key)
            .ok_or(Error::AgreementNotFound)?;

        if arbiter != agreement.arbiter {
            return Err(Error::Unauthorized);
        }
        if index >= agreement.milestones.len() {
            return Err(Error::MilestoneNotFound);
        }

        let mut m = agreement.milestones.get(index).unwrap();
        if m.status != Status::Disputed {
            return Err(Error::InvalidState);
        }
        if provider_bps > 10_000 {
            return Err(Error::InvalidSplit);
        }

        let provider_amt = m
            .amount
            .checked_mul(provider_bps as i128)
            .and_then(|v| v.checked_div(10_000))
            .ok_or(Error::InvalidSplit)?;
        let client_amt = m
            .amount
            .checked_sub(provider_amt)
            .ok_or(Error::InvalidSplit)?;

        let contract_addr = env.current_contract_address();
        let token_client = token::Client::new(&env, &agreement.token);
        if provider_amt > 0 {
            token_client.transfer(&contract_addr, &agreement.provider, &provider_amt);
        }
        if client_amt > 0 {
            token_client.transfer(&contract_addr, &agreement.client, &client_amt);
        }

        m.status = Status::Resolved;
        agreement.milestones.set(index, m);

        let payload = payload_split(&env, provider_amt, client_amt);
        touch_audit(&env, &mut agreement, b"resolved", id, index, payload);
        env.storage().persistent().set(&key, &agreement);
        extend_persistent_ttl(&env, &key);

        env.events().publish(
            (Symbol::new(&env, "resolved"), id, index),
            (provider_amt, client_amt),
        );
        Ok(())
    }

    pub fn get_agreement(env: Env, id: u64) -> Result<Agreement, Error> {
        require_init(&env)?;
        let key = (Symbol::new(&env, "AGR"), id);
        env.storage()
            .persistent()
            .get(&key)
            .ok_or(Error::AgreementNotFound)
    }

    pub fn get_audit_head(env: Env, id: u64) -> Result<BytesN<32>, Error> {
        let agreement = Self::get_agreement(env, id)?;
        Ok(agreement.event_head)
    }
}

fn agreement_client_auth_and_release(env: &Env, id: u64, index: u32) -> Result<(), Error> {
    let key = (Symbol::new(env, "AGR"), id);
    let mut agreement: Agreement = env
        .storage()
        .persistent()
        .get(&key)
        .ok_or(Error::AgreementNotFound)?;

    agreement.client.require_auth();

    if index >= agreement.milestones.len() {
        return Err(Error::MilestoneNotFound);
    }

    let mut m = agreement.milestones.get(index).unwrap();
    if m.status == Status::Released {
        return Err(Error::AlreadyReleased);
    }
    if m.status == Status::Disputed {
        return Err(Error::Disputed);
    }

    let policy = EscrowContract::check_policy(env.clone(), id, index)?;
    if !policy.passed {
        return Err(Error::PolicyRejected);
    }

    let contract_addr = env.current_contract_address();
    let token_client = token::Client::new(env, &agreement.token);
    token_client.transfer(&contract_addr, &agreement.provider, &m.amount);

    m.status = Status::Released;
    agreement.milestones.set(index, m.clone());
    let payload = payload_amount(env, m.amount);
    touch_audit(env, &mut agreement, b"released", id, index, payload);
    env.storage().persistent().set(&key, &agreement);
    extend_persistent_ttl(env, &key);

    env.events()
        .publish((Symbol::new(env, "released"), id, index), m.amount);
    Ok(())
}

#[cfg(test)]
mod test;
