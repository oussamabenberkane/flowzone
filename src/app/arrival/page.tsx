import { Suspense } from "react";
import { requirePageUser } from "@/server/auth/current-user";
import { Arrival } from "./arrival";

export default function ArrivalPage() {
  return (
    <Suspense fallback={<main role="status">Opening FlowZone…</main>}>
      <VerifiedArrival />
    </Suspense>
  );
}

async function VerifiedArrival() {
  await requirePageUser();
  return <Arrival />;
}
