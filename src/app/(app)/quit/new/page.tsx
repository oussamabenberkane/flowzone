import { Suspense } from "react";
import { QUIT_TYPES } from "@/shared/quit-options";
import { LoadingLine } from "@/ui/primitives";
import { NewPlanScreen } from "@/ui/quit/quick-plan";

type Query = Promise<{ type?: string }>;

export default function NewPlanPage({ searchParams }: { searchParams: Query }) {
  return (
    <Suspense fallback={<LoadingLine />}>
      <Loaded searchParams={searchParams} />
    </Suspense>
  );
}

async function Loaded({ searchParams }: { searchParams: Query }) {
  const { type } = await searchParams;
  return <NewPlanScreen type={QUIT_TYPES.find((known) => known === type) ?? null} />;
}
