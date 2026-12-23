use soroban_sdk::{Bytes, BytesN, Env};

/// Updates hash chain: sha256(prev_head || seq || action || id || index || payload bytes)
pub fn advance_audit_head(
    env: &Env,
    prev_head: &BytesN<32>,
    seq: u32,
    action: &[u8],
    id: u64,
    index: u32,
    payload: &Bytes,
) -> BytesN<32> {
    let mut data = Bytes::new(env);
    data.extend_from_slice(prev_head.to_array().as_slice());
    data.extend_from_slice(&seq.to_be_bytes());
    data.extend_from_slice(action);
    data.extend_from_slice(&id.to_be_bytes());
    data.extend_from_slice(&index.to_be_bytes());
    let len = payload.len() as usize;
    if len > 0 {
        let mut buf = [0u8; 64];
        let take = len.min(64);
        payload.copy_into_slice(&mut buf[..take]);
        data.extend_from_slice(&buf[..take]);
    }
    env.crypto().sha256(&data).into()
}

pub fn zero_hash(env: &Env) -> BytesN<32> {
    BytesN::from_array(env, &[0u8; 32])
}

pub fn payload_amount(env: &Env, amount: i128) -> Bytes {
    Bytes::from_array(env, &amount.to_be_bytes())
}

pub fn payload_hash(env: &Env, hash: &BytesN<32>) -> Bytes {
    Bytes::from_array(env, &hash.to_array())
}

pub fn payload_split(env: &Env, provider_amt: i128, client_amt: i128) -> Bytes {
    let mut b = Bytes::new(env);
    b.extend_from_slice(&provider_amt.to_be_bytes());
    b.extend_from_slice(&client_amt.to_be_bytes());
    b
}
