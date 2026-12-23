import { Suspense } from "react";
import { LoadingLine } from "@/ui/primitives";
import { EditPlanScreen } from "@/ui/quit/plan-form";

export default function EditPlanPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<LoadingLine />}>
      <Loaded params={params} />
    </Suspense>
  );
}

async function Loaded({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditPlanScreen id={id} />;
}
