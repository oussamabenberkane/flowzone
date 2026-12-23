import { Suspense } from "react";
import { LoadingLine } from "@/ui/primitives";
import { PlanScreen } from "@/ui/quit/plan-screen";

export default function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<LoadingLine />}>
      <Loaded params={params} />
    </Suspense>
  );
}

async function Loaded({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PlanScreen id={id} />;
}
