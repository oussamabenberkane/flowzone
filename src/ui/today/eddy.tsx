"use client";

/**
 * The eddy: a quiet pocket for tasks that could use a fresh look. Nothing here is red, and
 * nothing says "overdue" or counts days. Pick a leaf, then what to do with it.
 */
import { useState } from "react";
import type { FreshLookItemView } from "@/shared/views";
import { FreshLookAssist } from "@/ui/ai/fresh-look-help";
import { useAi } from "@/ui/ai/use-ai";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { dayLabel } from "@/ui/format";
import { FreshLookActions } from "@/ui/fresh-look/fresh-look-actions";
import { IconBack } from "@/ui/icons";
import { Button, Sheet, Tile } from "@/ui/primitives";
import { LeafShape } from "@/ui/river/leaf-shape";

export function FreshLookSheet({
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
  return (
    <Sheet open={open} onClose={onClose} title="A fresh look" testId="fresh-look-sheet">
      <FreshLook items={items} today={today} />
    </Sheet>
  );
}

function why({ reason, task }: FreshLookItemView, today: string): string {
  if (reason === "stale") return "Quiet for a while";
  return task.dueDate ? `Was for ${dayLabel(task.dueDate, today)}` : "Was for an earlier day";
}

function FreshLook({ items, today }: { items: FreshLookItemView[]; today: string }) {
  const ai = useAi();
  const [chosenId, setChosenId] = useState<string | null>(null);
  const chosen =
    items.find((item) => item.task.id === chosenId) ?? (items.length === 1 ? items[0] : undefined);

  if (!chosen) {
    return (
      <ul className="fz-tiles">
        {items.map((item) => (
          <li key={item.task.id}>
            <Tile
              icon={<LeafShape />}
              label={item.task.title}
              detail={why(item, today)}
              onClick={() => setChosenId(item.task.id)}
              data-testid="eddy-item"
            />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <>
      <div>
        {items.length > 1 ? (
          <Button variant="quiet" small onClick={() => setChosenId(null)}>
            <IconBack width={18} height={18} /> All
          </Button>
        ) : null}
        <p className="fz-lead">{chosen.task.title}</p>
        <p className="fz-hint">{why(chosen, today)}</p>
      </div>
      <FreshLookActions key={chosen.task.id} task={chosen.task} today={today} />
      <ExtensionSlot name="fresh-look-assist" fallback={null}>
        {ai.features ? (
          <FreshLookAssist
            key={chosen.task.id}
            task={chosen.task}
            onDone={() => setChosenId(null)}
          />
        ) : undefined}
      </ExtensionSlot>
    </>
  );
}
