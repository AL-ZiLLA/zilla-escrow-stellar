import type { NextConfig } from "next";

const net = process.env.NEXT_PUBLIC_STELLAR_NETWORK ?? "testnet";
if (net === "PUBLIC" || net === "public" || net === "mainnet") {
  throw new Error("Refusing to build Zilla Escrow with PUBLIC/mainnet network configuration.");
}

const nextConfig: NextConfig = {};

export default nextConfig;
