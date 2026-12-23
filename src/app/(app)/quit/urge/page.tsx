import { Suspense } from "react";
import { LoadingLine } from "@/ui/primitives";
import { UrgeScreen } from "@/ui/quit/urge-screen";

type Query = Promise<{ plan?: string }>;

export default function UrgePage({ searchParams }: { searchParams: Query }) {
  return (
    <Suspense fallback={<LoadingLine />}>
      <Loaded searchParams={searchParams} />
    </Suspense>
  );
}

async function Loaded({ searchParams }: { searchParams: Query }) {
  const { plan } = await searchParams;
  return <UrgeScreen planId={plan ?? null} />;
}
