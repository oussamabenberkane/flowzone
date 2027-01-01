"use client";

/** A task on its own page, for links from outside. Inside the app it opens as a card. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { messageFor } from "@/ui/api/client";
import { getTask } from "@/ui/api/resources";
import { TaskPicture } from "@/ui/art/pictures";
import { useQuery } from "@/ui/data/query";
import { IconBack } from "@/ui/icons";
import { EmptyState, LoadingLine } from "@/ui/primitives";
import { TaskEditor } from "./task-editor";
import styles from "./tasks.module.css";

export function TaskScreen({ id }: { id: string }) {
  const router = useRouter();
  const task = useQuery(`task:${id}`, () => getTask(id));

  if (!task.data) {
    if (task.status !== "error") return <LoadingLine label="Opening it…" />;
    return (
      <EmptyState
        title="We couldn't find that."
        action={
          <Link href="/tasks" className="fz-button fz-button--small">
            Back to your tasks
          </Link>
        }
      >
        {messageFor(task.error)}
      </EmptyState>
    );
  }
  return (
    <div className={styles.page}>
      <Link
        href="/today"
        className="fz-button fz-button--quiet fz-button--small"
        onClick={(event) => {
          // Back to where it was opened from. A page opened by itself goes to Today.
          if (window.history.length < 2 || event.ctrlKey || event.metaKey || event.shiftKey) return;
          event.preventDefault();
          router.back();
        }}
      >
        <IconBack width={20} height={20} aria-hidden="true" /> Back
      </Link>
      <h1 className="fz-visually-hidden">{task.data.title}</h1>
      <div className={`fz-card ${styles.pageCard}`}>
        <span className={styles.pagePicture}>
          <TaskPicture title={task.data.title} />
        </span>
        {/* Keyed by task, so a background refresh cannot discard an unsaved change. */}
        <TaskEditor key={id} task={task.data} onGone={() => router.push("/tasks")} />
      </div>
    </div>
  );
}
