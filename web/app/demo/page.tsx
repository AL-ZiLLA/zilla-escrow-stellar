import { DemoWorkspace } from "@/components/DemoWorkspace";

export default async function DemoPage({
  searchParams,
}: {
  searchParams: Promise<{ run?: string }>;
}) {
  const params = await searchParams;
  const autoRun = params.run === "auto";
  return (
    <div>
      <DemoWorkspace autoRun={autoRun} />
    </div>
  );
}