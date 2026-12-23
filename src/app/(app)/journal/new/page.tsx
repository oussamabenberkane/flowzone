import { Suspense } from "react";
import { EntryForm } from "@/ui/journal/journal-screens";
import { LoadingLine } from "@/ui/primitives";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

type Query = Promise<{ taskId?: string; projectId?: string; quit?: string; date?: string }>;

/** Starts a new entry. The link it was opened from can fill in what it is about and its day. */
export default function NewEntryPage({ searchParams }: { searchParams: Query }) {
  return (
    <Suspense fallback={<LoadingLine />}>
      <Loaded searchParams={searchParams} />
    </Suspense>
  );
}

const idOrNull = (value: string | undefined) => (value && UUID.test(value) ? value : null);

async function Loaded({ searchParams }: { searchParams: Query }) {
  const query = await searchParams;
  return (
    <EntryForm
      entryId={null}
      start={{
        taskId: idOrNull(query.taskId),
        projectId: idOrNull(query.projectId),
        quitPlanId: idOrNull(query.quit),
        entryDate: query.date && DATE.test(query.date) ? query.date : null,
      }}
    />
  );
}
