"use client";

/**
 * Completing or reopening a task, with the same messages and Undo wherever it is done from.
 * `meanwhile` is the small moment shown while the change is on its way. Resolves to true once saved.
 */
import { useRef } from "react";
import type { TaskView } from "@/shared/views";
import { messageFor } from "@/ui/api/client";
import { useToast } from "@/ui/toast";
import { completeNow, refreshTaskViews, reopenNow } from "./task-actions";

export function useToggleTask() {
  const toast = useToast();
  const busy = useRef(false);

  async function reopen(task: TaskView) {
    await reopenNow(task);
    await refreshTaskViews(task.id);
  }

  return async function toggle(task: TaskView, meanwhile?: () => Promise<void>): Promise<boolean> {
    if (busy.current) return false;
    busy.current = true;
    try {
      if (task.status === "completed") {
        await reopen(task);
        return true;
      }
      await Promise.all([completeNow(task), meanwhile?.()]);
      await refreshTaskViews(task.id);
      // A repeating task moves on to its next occurrence, so there is nothing to undo.
      toast.show(
        task.recurrence ? `Done for this time: ${task.title}` : `Done: ${task.title}`,
        task.recurrence
          ? {}
          : {
              actionLabel: "Undo",
              onAction: () =>
                void reopen(task).catch((error) =>
                  toast.show(messageFor(error), { tone: "problem" }),
                ),
            },
      );
      return true;
    } catch (error) {
      toast.show(messageFor(error), { tone: "problem" });
      return false;
    } finally {
      busy.current = false;
    }
  };
}
