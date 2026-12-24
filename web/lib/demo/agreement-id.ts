/** Numeric u64-safe Soroban agreement id (unique per demo run). */
export function newDemoAgreementId(): string {
  const salt = Math.floor(Math.random() * 1_000_000);
  return String(Date.now() * 1000 + salt);
}