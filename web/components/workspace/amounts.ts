// Never strip integer zeros (10 and 100 are distinct milestone amounts).
export function formatXlm(amount: string) {
  const [whole, decimal = ""] = amount.split(".");
  const fraction = decimal.replace(/0+$/, "");
  return whole + (fraction ? "." + fraction : "") + " XLM";
}

export function allocation(amount: string, bps: number) {
  if (!Number.isInteger(bps) || bps < 0 || bps > 10000) return null;
  const [whole, decimals = ""] = amount.split(".");
  const total =
    BigInt(whole) * 10000000n + BigInt(decimals.padEnd(7, "0").slice(0, 7));
  const provider = (total * BigInt(bps)) / 10000n;
  function display(stroops: bigint) {
    return formatXlm(
      String(stroops / 10000000n) +
        "." +
        String(stroops % 10000000n).padStart(7, "0"),
    );
  }
  return { provider: display(provider), client: display(total - provider) };
}
