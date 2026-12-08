import "server-only";
import { tasks, aiChatMessages, aiProfileItems } from "@/server/db/schema";
import type { ServiceContext } from "./context";
import { createProject } from "./projects";
import { breakDownTask, completeTask, createTask } from "./tasks";
import { createEntry } from "./entries";
import { putPlan } from "./today";
import { updateConsent, updateSettings } from "./settings";
import { patchFor, type InsertOf } from "./db-types";
import { addDays } from "@/shared/calendar";

const DAY_MS = 86_400_000;

/** Populate a newly created, isolated demo workspace. Never clears an existing account. */
export async function populateDemoAccount(ctx: ServiceContext): Promise<void> {
  const home = (await createProject(ctx, { name: "Home" })).project;
  const work = (await createProject(ctx, { name: "Work" })).project;

  // Inbox: no project.
  await createTask(ctx, { title: "Buy oat milk" });
  await createTask(ctx, { title: "Look into a dentist appointment", priority: "low" });

  // Work
  const brief = (
    await createTask(ctx, {
      title: "Draft the project brief",
      projectId: work.id,
      dueDate: ctx.today,
      priority: "high",
      status: "in_progress",
      estimateMinutes: 90,
      energy: "high",
    })
  ).task;
  await createTask(ctx, {
    title: "Reply to Sam about the budget",
    projectId: work.id,
    dueDate: addDays(ctx.today, 1),
    dueTime: "10:00",
    priority: "high",
  });
  await createTask(ctx, {
    title: "Team check-in",
    projectId: work.id,
    recurrence: { rule: { type: "weekly", days: [1, 3] }, startDate: addDays(ctx.today, -14) },
  });

  // Home
  const tap = (
    await createTask(ctx, {
      title: "Fix the bathroom tap",
      projectId: home.id,
      dueDate: addDays(ctx.today, -3),
      energy: "high",
      estimateMinutes: 45,
    })
  ).task;
  const winter = (await createTask(ctx, { title: "Sort the winter clothes", projectId: home.id }))
    .task;
  // Untouched for a while, so it shows up in the fresh-look queue.
  await ctx.scope.updateById(
    tasks,
    winter.id,
    patchFor<typeof tasks>({ lastActivityAt: new Date(ctx.now.getTime() - 12 * DAY_MS) }),
  );
  await createTask(ctx, {
    title: "Water the plants",
    projectId: home.id,
    recurrence: {
      rule: { type: "every_n_days", interval: 2 },
      startDate: addDays(ctx.today, -4),
    },
    dueTime: "18:00",
  });

  // A repeating habit nobody has done for a while: the consecutive-skip flag shows.
  await createTask(ctx, {
    title: "Take vitamins",
    recurrence: { rule: { type: "daily" }, startDate: addDays(ctx.today, -6) },
    dueTime: "08:00",
  });

  // A larger task, broken into steps.
  const trip = (
    await createTask(ctx, {
      title: "Plan the weekend trip",
      dueDate: addDays(ctx.today, 6),
    })
  ).task;
  await breakDownTask(ctx, trip.id, {
    steps: [
      { title: "Pick two dates" },
      { title: "Check the train times" },
      { title: "Book a place to stay" },
    ],
  });

  // Done today.
  const bill = (await createTask(ctx, { title: "Pay the electricity bill" })).task;
  await completeTask(ctx, bill.id, {});

  // Notes and journal.
  await createEntry(ctx, {
    kind: "note",
    title: "Brief outline",
    body: "Three sections: context, the proposal and the timeline. Keep it to two pages.",
    taskId: brief.id,
    projectId: work.id,
  });
  await createEntry(ctx, {
    kind: "journal",
    body: "A slow walk after lunch helped. Felt calmer than yesterday.",
    entryDate: ctx.today,
  });
  await createEntry(ctx, {
    kind: "journal",
    body: "Too many tabs open. Closed half of them and it helped.",
    entryDate: addDays(ctx.today, -1),
  });

  // Today's plan, not yet confirmed.
  await putPlan(ctx, ctx.today, { taskIds: [brief.id, tap.id] });

  await ctx.scope.create(aiProfileItems, {
    text: "I prefer focused work in the morning and small, manageable steps.",
    source: "user",
    status: "accepted",
  });
  await ctx.scope.create(aiProfileItems, {
    text: "A short walk helps me reset after lunch.",
    source: "ai",
    status: "proposed",
  });
  const welcomeQuestion = {
    role: "user",
    content: "Help me find a manageable starting point today.",
    complete: true,
  } satisfies InsertOf<typeof aiChatMessages>;
  await ctx.scope.create(aiChatMessages, welcomeQuestion);
  const welcomeReply = {
    role: "assistant",
    content:
      "Start with the project brief, then take a break before fixing the tap. This test workspace uses scripted AI replies so you can explore without connecting an AI account.",
    complete: true,
  } satisfies InsertOf<typeof aiChatMessages>;
  await ctx.scope.create(aiChatMessages, welcomeReply);
  await updateConsent(ctx, {
    ai_features: true,
    ai_notes_journal: true,
    ai_profile: true,
    nudges: true,
  });
  await updateSettings(ctx, { firstRunCompleted: true });
}
