"use client";

/**
 * Old tasks, one at a time: a picture, its name, and big answers for what to do with it. Answering
 * brings the next one. Nothing here is red, and nothing says "overdue" or counts days.
 */
import { useState } from "react";
import type { FreshLookItemView } from "@/shared/views";
import { FreshLookAssist } from "@/ui/ai/fresh-look-help";
import { useAi } from "@/ui/ai/use-ai";
import { TaskPicture } from "@/ui/art/pictures";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { dayLabel } from "@/ui/format";
import { FreshLookActions } from "@/ui/fresh-look/fresh-look-actions";
import { Button, Sheet } from "@/ui/primitives";

export function OldTasksSheet({
  open,
  onClose,
  items,
  today,
}: {
  open: boolean;
  onClose: () => void;
  items: FreshLookItemView[];
  today: string;
}) {
  const ai = useAi();
  // Leaving one for later moves it to the back of the line.
  const [later, setLater] = useState<string[]>([]);
  const item =
    items.find(({ task }) => !later.includes(task.id)) ??
    items.find(({ task }) => task.id === later[0]);
  const leave = (id: string) => setLater((ids) => [...ids.filter((other) => other !== id), id]);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Old tasks"
      figure={item ? <TaskPicture title={item.task.title} /> : undefined}
      startTyping={false}
      testId="fresh-look-sheet"
    >
      {item ? (
        <>
          <div style={{ textAlign: "center" }} data-testid="eddy-item">
            <p className="fz-lead">{item.task.title}</p>
            <p className="fz-hint">{why(item, today)}</p>
          </div>
          <FreshLookActions key={item.task.id} task={item.task} today={today} offerToday />
          <ExtensionSlot name="fresh-look-assist" fallback={null}>
            {ai.features ? (
              <FreshLookAssist
                key={item.task.id}
                task={item.task}
                onDone={() => leave(item.task.id)}
              />
            ) : undefined}
          </ExtensionSlot>
          {items.length > 1 ? (
            <Button variant="quiet" onClick={() => leave(item.task.id)}>
              Skip this one ({items.length} to sort)
            </Button>
          ) : null}
        </>
      ) : null}
    </Sheet>
  );
}

function why({ reason, task }: FreshLookItemView, today: string): string {
  if (reason === "stale") return "Quiet for a while";
  return task.dueDate ? `Was for ${dayLabel(task.dueDate, today)}` : "Was for an earlier day";
}
