import { sql } from "drizzle-orm";
import { boolean, date, index, pgEnum, text, uuid } from "drizzle-orm/pg-core";
import { userOwnedTable } from "../user-owned-table";
import { MOODS } from "../../../shared/mood";
import { projects } from "./projects";
import { tasks } from "./tasks";

export const entryKind = pgEnum("entry_kind", ["note", "journal"]);

/**
 * Journal entries. An entry can link to a task or a project; deleting either keeps the entry (the
 * link is cleared).
 *
 * Notes used to be a second kind. Migration 0006 turned them into journal entries and marked them
 * with `was_note`, so that step can be undone. `kind` stays in the table for that reason only: the
 * app always writes "journal" and never reads it.
 */
export const entries = userOwnedTable(
  "entries",
  {
    kind: entryKind("kind").notNull(),
    /** True for an entry that was written as a note before notes joined the journal. */
    wasNote: boolean("was_note").notNull().default(false),
    title: text("title"),
    body: text("body").notNull().default(""),
    /** How the day felt, as weather. Null when it was not said. */
    mood: text("mood", { enum: MOODS }),
    /** The calendar day the entry belongs to, in the owner's time zone. */
    entryDate: date("entry_date", { mode: "string" }).notNull(),
    taskId: uuid("task_id").references(() => tasks.id, { onDelete: "set null" }),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "set null" }),
    /**
     * The quitting plan this was written for. Deliberately not a foreign key: it stays after the
     * plan is deleted, so the entry is still kept away from the AI (see docs/contracts/quitting.md).
     */
    quitPlanId: uuid("quit_plan_id"),
  },
  (t) => [
    index("entries_user_date_idx").on(t.userId, t.entryDate),
    index("entries_user_task_idx").on(t.userId, t.taskId),
    index("entries_user_project_idx").on(t.userId, t.projectId),
    index("entries_search_idx").using(
      "gin",
      sql`to_tsvector('simple', coalesce(${t.title}, '') || ' ' || ${t.body})`,
    ),
  ],
);
