import { Suspense } from "react";
import { EntryForm } from "@/ui/notes/notes-screens";
import { LoadingLine } from "@/ui/primitives";

export default function EditEntryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  return (
    <Suspense fallback={<LoadingLine />}>
      <Loaded params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Loaded({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const { id } = await params;
  const { from } = await searchParams;
  return (
    <EntryForm
      entryId={id}
      start={{ kind: "note", from: from === "note" || from === "journal" ? from : "all" }}
    />
  );
}
