use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    Address, BytesN, Env, Vec,
};
use types::Status;

fn setup_token(env: &Env) -> (Address, Address) {
    let admin = Address::generate(env);
    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let token_id = sac.address();
    (token_id, admin)
}

fn mint(env: &Env, token: &Address, to: &Address, amount: i128) {
    let stellar = StellarAssetClient::new(env, token);
    stellar.mint(to, &amount);
}

fn balance(env: &Env, token: &Address, holder: &Address) -> i128 {
    TokenClient::new(env, token).balance(holder)
}

#[allow(dead_code)]
struct Parties {
    admin: Address,
    provider: Address,
    client: Address,
    agent: Address,
    arbiter: Address,
    token: Address,
    escrow: Address,
}

fn setup_contract(env: &Env) -> (EscrowContractClient<'_>, Parties) {
    let contract_id = env.register(EscrowContract, ());
    let client = EscrowContractClient::new(env, &contract_id);

    let admin = Address::generate(env);
    let provider = Address::generate(env);
    let client_addr = Address::generate(env);
    let agent = Address::generate(env);
    let arbiter = Address::generate(env);
    let (token, _token_admin) = setup_token(env);

    env.mock_all_auths();
    client.initialize(&admin);

    mint(env, &token, &client_addr, 10_000_000);

    (
        client,
        Parties {
            admin,
            provider,
            client: client_addr,
            agent,
            arbiter,
            token,
            escrow: contract_id,
        },
    )
}

fn set_ledger_sequence(env: &Env, sequence: u32) {
    let mut info = env.ledger().get();
    info.sequence_number = sequence;
    env.ledger().set(info);
}

fn scope_hash(env: &Env, n: u8) -> BytesN<32> {
    BytesN::from_array(env, &[n; 32])
}

fn amounts(env: &Env, vals: &[i128]) -> Vec<i128> {
    let mut v = Vec::new(env);
    for val in vals {
        v.push_back(*val);
    }
    v
}

fn due_ledgers(env: &Env, vals: &[u32]) -> Vec<u32> {
    let mut v = Vec::new(env);
    for val in vals {
        v.push_back(*val);
    }
    v
}

#[test]
fn initialize_once() {
    let env = Env::default();
    let contract_id = env.register(EscrowContract, ());
    let client = EscrowContractClient::new(&env, &contract_id);
    let admin = Address::generate(&env);
    env.mock_all_auths();
    client.initialize(&admin);
    let result = client.try_initialize(&admin);
    assert_eq!(result, Err(Ok(Error::AlreadyInitialized)));
}

#[test]
fn not_initialized_errors() {
    let env = Env::default();
    let contract_id = env.register(EscrowContract, ());
    let client = EscrowContractClient::new(&env, &contract_id);
    let p = Address::generate(&env);
    let r = client.try_get_agreement(&1);
    assert_eq!(r, Err(Ok(Error::NotInitialized)));
    let _ = p;
}

#[test]
fn happy_path_release() {
    let env = Env::default();
    set_ledger_sequence(&env, 100);
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let proof = scope_hash(&env, 9);

    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000, 500]),
        &due_ledgers(&env, &[200, 300]),
    );

    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    client.submit_proof(&id, &0, &proof, &p.agent);
    let pol = client.check_policy(&id, &0);
    assert!(pol.passed);
    client.release_milestone(&id, &0);

    let ag = client.get_agreement(&id);
    let m0 = ag.milestones.get(0).unwrap();
    assert_eq!(m0.status, Status::Released);
    assert!(client.get_audit_head(&id).len() == 32);
}

#[test]
fn scope_hash_mismatch() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    let bad = client.try_accept_agreement(&id, &p.client, &scope_hash(&env, 2));
    assert_eq!(bad, Err(Ok(Error::ScopeHashMismatch)));
}

#[test]
fn fund_wrong_state_and_double() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    let r = client.try_fund_milestone(&id, &0);
    assert_eq!(r, Err(Ok(Error::InvalidState)));
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    let again = client.try_fund_milestone(&id, &0);
    assert_eq!(again, Err(Ok(Error::InvalidState)));
}

#[test]
fn release_without_proof_rejected() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    let pol = client.check_policy(&id, &0);
    assert!(!pol.passed);
    let rel = client.try_release_milestone(&id, &0);
    assert_eq!(rel, Err(Ok(Error::PolicyRejected)));
}

#[test]
fn double_release_fails() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let proof = scope_hash(&env, 2);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    client.submit_proof(&id, &0, &proof, &p.agent);
    client.release_milestone(&id, &0);
    let again = client.try_release_milestone(&id, &0);
    assert_eq!(again, Err(Ok(Error::AlreadyReleased)));
}

#[test]
fn refund_before_due_fails() {
    let env = Env::default();
    set_ledger_sequence(&env, 100);
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    let r = client.try_refund_milestone(&id, &0, &p.client);
    assert_eq!(r, Err(Ok(Error::NotYetDue)));
}

#[test]
fn refund_m2_after_short_due_offset() {
    let env = Env::default();
    set_ledger_sequence(&env, 200);
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let proof = scope_hash(&env, 8);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000, 2000]),
        &due_ledgers(&env, &[250, 203]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    client.submit_proof(&id, &0, &proof, &p.agent);
    client.release_milestone(&id, &0);
    client.fund_milestone(&id, &1);
    set_ledger_sequence(&env, 204);
    client.refund_milestone(&id, &1, &p.client);
    let ag = client.get_agreement(&id);
    assert_eq!(ag.milestones.get(1).unwrap().status, Status::Refunded);
    assert_eq!(balance(&env, &p.token, &p.client), 9_999_000);
}

#[test]
fn refund_after_due() {
    let env = Env::default();
    set_ledger_sequence(&env, 250);
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    client.refund_milestone(&id, &0, &p.client);
    let ag = client.get_agreement(&id);
    assert_eq!(ag.milestones.get(0).unwrap().status, Status::Refunded);
}

#[test]
fn dispute_blocks_release() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let proof = scope_hash(&env, 2);
    let reason = scope_hash(&env, 3);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    client.submit_proof(&id, &0, &proof, &p.agent);
    client.open_dispute(&id, &0, &reason, &p.client);
    let rel = client.try_release_milestone(&id, &0);
    assert_eq!(rel, Err(Ok(Error::Disputed)));
}

#[test]
fn arbiter_split_and_invalid_bps() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let reason = scope_hash(&env, 4);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[10_000]),
        &due_ledgers(&env, &[200]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    client.open_dispute(&id, &0, &reason, &p.provider);
    let bad = client.try_resolve_dispute(&id, &0, &10_001, &p.arbiter);
    assert_eq!(bad, Err(Ok(Error::InvalidSplit)));
    client.resolve_dispute(&id, &0, &6000, &p.arbiter);
    let ag = client.get_agreement(&id);
    assert_eq!(ag.milestones.get(0).unwrap().status, Status::Resolved);
}

#[test]
fn unauthorized_submitter() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    let stranger = Address::generate(&env);
    let proof = scope_hash(&env, 7);
    let r = client.try_submit_proof(&id, &0, &proof, &stranger);
    assert_eq!(r, Err(Ok(Error::Unauthorized)));
}

#[test]
fn milestone_out_of_order_fund() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000, 1000]),
        &due_ledgers(&env, &[200, 300]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    let r = client.try_fund_milestone(&id, &1);
    assert_eq!(r, Err(Ok(Error::MilestoneOutOfOrder)));
}

#[test]
fn audit_head_changes() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    let h1 = client.get_audit_head(&id);
    client.accept_agreement(&id, &p.client, &scope);
    let h2 = client.get_audit_head(&id);
    assert_ne!(h1, h2);
}

#[test]
fn agreement_not_found() {
    let env = Env::default();
    let (client, _p) = setup_contract(&env);
    let r = client.try_get_agreement(&99);
    assert_eq!(r, Err(Ok(Error::AgreementNotFound)));
}

#[test]
fn provider_can_submit_proof() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let proof = scope_hash(&env, 8);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    client.submit_proof(&id, &0, &proof, &p.provider);
    assert!(client.check_policy(&id, &0).passed);
}

#[test]
fn two_milestone_happy_path() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[500, 500]),
        &due_ledgers(&env, &[200, 300]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    client.submit_proof(&id, &0, &scope_hash(&env, 10), &p.agent);
    client.release_milestone(&id, &0);
    client.fund_milestone(&id, &1);
    client.submit_proof(&id, &1, &scope_hash(&env, 11), &p.agent);
    client.release_milestone(&id, &1);
    let ag = client.get_agreement(&id);
    assert_eq!(ag.milestones.get(1).unwrap().status, Status::Released);
}

#[test]
fn invalid_amount_zero() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let r = client.try_create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[0]),
        &due_ledgers(&env, &[200]),
    );
    assert_eq!(r, Err(Ok(Error::InvalidAmount)));
}

#[test]
fn refund_wrong_party() {
    let env = Env::default();
    set_ledger_sequence(&env, 250);
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    let stranger = Address::generate(&env);
    let r = client.try_refund_milestone(&id, &0, &stranger);
    assert_eq!(r, Err(Ok(Error::Unauthorized)));
}

#[test]
fn resolve_requires_arbiter() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    client.open_dispute(&id, &0, &scope_hash(&env, 5), &p.client);
    let r = client.try_resolve_dispute(&id, &0, &5000, &p.client);
    assert_eq!(r, Err(Ok(Error::Unauthorized)));
}

#[test]
fn refund_never_funded_milestone_rejected() {
    let env = Env::default();
    set_ledger_sequence(&env, 250);
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    let before = balance(&env, &p.token, &p.escrow);
    let r = client.try_refund_milestone(&id, &0, &p.client);
    assert_eq!(r, Err(Ok(Error::InvalidState)));
    assert_eq!(balance(&env, &p.token, &p.escrow), before);
}

#[test]
fn refund_resolved_milestone_does_not_drain_sibling_funds() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000, 2000]),
        &due_ledgers(&env, &[300, 400]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    client.open_dispute(&id, &0, &scope_hash(&env, 2), &p.client);
    client.resolve_dispute(&id, &0, &5000, &p.arbiter);
    client.fund_milestone(&id, &1);

    let contract_before = balance(&env, &p.token, &p.escrow);
    set_ledger_sequence(&env, 450);
    let r = client.try_refund_milestone(&id, &0, &p.client);
    assert_eq!(r, Err(Ok(Error::InvalidState)));
    assert_eq!(balance(&env, &p.token, &p.escrow), contract_before);
}

#[test]
fn balances_conserved_on_happy_path() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let proof = scope_hash(&env, 3);
    let amount: i128 = 1000;
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[amount]),
        &due_ledgers(&env, &[500]),
    );
    let total_before = balance(&env, &p.token, &p.client)
        + balance(&env, &p.token, &p.provider)
        + balance(&env, &p.token, &p.escrow);

    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    client.submit_proof(&id, &0, &proof, &p.agent);
    client.release_milestone(&id, &0);

    let total_after = balance(&env, &p.token, &p.client)
        + balance(&env, &p.token, &p.provider)
        + balance(&env, &p.token, &p.escrow);
    assert_eq!(total_before, total_after);
}

#[test]
fn policy_fails_after_due_ledger() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let proof = scope_hash(&env, 4);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    client.fund_milestone(&id, &0);
    client.submit_proof(&id, &0, &proof, &p.agent);
    set_ledger_sequence(&env, 250);
    let pol = client.check_policy(&id, &0);
    assert!(!pol.passed);
}

#[test]
fn fund_requires_client_auth() {
    let env = Env::default();
    let (client, p) = setup_contract(&env);
    let scope = scope_hash(&env, 1);
    let id = client.create_agreement(
        &p.provider,
        &p.client,
        &p.agent,
        &p.arbiter,
        &p.token,
        &scope,
        &amounts(&env, &[1000]),
        &due_ledgers(&env, &[200]),
    );
    client.accept_agreement(&id, &p.client, &scope);
    env.set_auths(&[]);
    let r = client.try_fund_milestone(&id, &0);
    assert!(r.is_err());
    env.mock_all_auths();
    client.fund_milestone(&id, &0);
    let auths = env.auths();
    assert_eq!(auths.len(), 1);
    assert_eq!(auths[0].0, p.client);
}
