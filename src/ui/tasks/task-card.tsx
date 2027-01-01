"use client";

/**
 * The card a task opens in, over whatever screen it was tapped on. Closing it leaves the person
 * where they were. The same task also has its own page (/tasks/<id>) for links from outside, such
 * as a notification.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { messageFor } from "@/ui/api/client";
import { getTask } from "@/ui/api/resources";
import { TaskPicture } from "@/ui/art/pictures";
import { useQuery } from "@/ui/data/query";
import { LoadingLine, Notice, Sheet } from "@/ui/primitives";
import { TaskEditor } from "./task-editor";

const TaskCardContext = createContext<((id: string) => void) | null>(null);

export function TaskCardProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [card, setCard] = useState({ id: "", path: "", open: false });
  // Going somewhere else closes it.
  if (card.open && card.path !== pathname) setCard({ ...card, open: false });

  const open = useCallback((id: string) => setCard({ id, path: pathname, open: true }), [pathname]);
  const close = useCallback(() => setCard((current) => ({ ...current, open: false })), []);
  return (
    <TaskCardContext.Provider value={open}>
      {children}
      <TaskCard id={card.id} open={card.open} onClose={close} />
    </TaskCardContext.Provider>
  );
}

export function useTaskCard() {
  const open = useContext(TaskCardContext);
  if (!open) throw new Error("useTaskCard must be used inside TaskCardProvider");
  return open;
}

/** A task's title as a link. A plain tap opens the card; a new tab still gets the page. */
export function TaskLink({ id, children }: { id: string; children: ReactNode }) {
  const open = useTaskCard();
  return (
    <Link
      href={`/tasks/${id}`}
      prefetch={false}
      onClick={(event: MouseEvent) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(id);
      }}
    >
      {children}
    </Link>
  );
}

function TaskCard({ id, open, onClose }: { id: string; open: boolean; onClose: () => void }) {
  const task = useQuery(open && id ? `task:${id}` : null, () => getTask(id));
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={task.data?.title ?? "Task"}
      hideTitle
      startTyping={false}
      figure={task.data ? <TaskPicture title={task.data.title} /> : undefined}
      testId="task-card"
    >
      {/* Keyed by task, so a background refresh cannot discard an unsaved change. */}
      {task.data ? (
        <TaskEditor key={id} task={task.data} onGone={onClose} />
      ) : task.status === "error" ? (
        <Notice role="alert">{messageFor(task.error)}</Notice>
      ) : (
        <LoadingLine label="Opening it…" />
      )}
    </Sheet>
  );
}
