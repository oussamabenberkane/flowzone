import { NotesScreen, type Filter } from "@/ui/notes/notes-screens";

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter } = await searchParams;
  const initialFilter: Filter = filter === "note" || filter === "journal" ? filter : "all";
  return <NotesScreen key={initialFilter} initialFilter={initialFilter} />;
}
