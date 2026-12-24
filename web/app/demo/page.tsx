import { DemoWorkspace } from "@/components/DemoWorkspace";
import { getPublicBackendFromEnv } from "@/lib/stellar/backend";

export default async function DemoPage({
  searchParams,
}: {
  searchParams: Promise<{ run?: string }>;
}) {
  const params = await searchParams;
  const autoRun = params.run === "auto";
  const backendMode = getPublicBackendFromEnv();
  return <DemoWorkspace autoRun={autoRun} backendMode={backendMode} />;
}