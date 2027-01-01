import { Suspense } from "react";
import { LoadingLine } from "@/ui/primitives";
import { TasksScreen } from "@/ui/tasks/tasks-screen";

/** The chosen project is in the address, which only the browser reads, hence Suspense. */
export default function TasksPage() {
  return (
    <Suspense fallback={<LoadingLine />}>
      <TasksScreen />
    </Suspense>
  );
}
