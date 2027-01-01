# Quitting support contract

Quit something, or cut it down. This is support, not medical treatment, and the app says so where it matters.

Code: `src/shared/quit.ts` (rules and schemas), `src/shared/quit-options.ts` (fixed lists), `src/shared/quit-help.ts` (helplines), `src/services/quit.ts`, `src/services/quit-lifecycle.ts`, `src/app/api/quit/`, `src/ui/quit/`.

## 1. The rule

**A total only ever goes up.** Nothing here may reset it, lower it or show a gap.

- A slip is written down and its day is not added. A day that was already counted stays counted, even if a slip is written for it later.
- Money and time regained are fixed on each day when it is answered. Changing the weekly amounts applies from then on.
- Slips are never worded as failure. Do not use the word "streak", and do not show days since the last slip.
- A slip earns the same XP as an urge ridden out, so nobody gains by hiding one.

## 2. Plans

Up to 20 plans, several active at once. Each has a type, a name the person chooses, and a goal:

- `quit`: a finished day counts when the person says it was free.
- `reduce`: they give the amount for a finished day, and it counts when it is within their daily or weekly limit. A week starts on Monday.

The type and goal cannot change later; that is a new plan. `startDate` is at most a week back and can change until the first day is answered. `carriedDays` holds free days from before the plan. A plan can be set aside (`paused`), which keeps everything and asks for nothing.

## 3. Days and moments

A **day** is an answer for a finished day, up to 7 days back. Today cannot be answered yet. Answering twice changes nothing. A `reduce` answer can be corrected, and a correction can add the day but never take it away.

A **moment** is an `urge` (outcome `passed` or `open`), a `slip` (`quit` plans) or a `use` (the tally on `reduce` plans). Removing the only slip of a day lets that day be answered again.

Patterns cover the last 90 days and appear after 3 urges or slips.

## 4. API

All routes need a session and only see the person's own rows. Another person's id answers `404`.

| Method and path                    | Body                                                                                       | Success                                                         |
| ---------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `GET /api/quit`                    | none                                                                                       | 200 `{ today, plans, settings }`                                |
| `POST /api/quit/plans`             | `createQuitPlanSchema`                                                                     | 201 plan, or 200 for the same request id                        |
| `GET /api/quit/plans/:id`          | none                                                                                       | 200 `{ plan, moments, patterns }`                               |
| `PATCH /api/quit/plans/:id`        | any plan field except type and goal, or `status`                                           | 200 plan                                                        |
| `DELETE /api/quit/plans/:id`       | none                                                                                       | 204. Days and moments go, journal entries stay                  |
| `POST /api/quit/plans/:id/days`    | `{ day, amount? }`                                                                         | 200 `{ plan, counted, milestone }`                              |
| `POST /api/quit/plans/:id/moments` | `{ kind, day?, strength?, trigger?, helped?, amount?, note?, outcome?, clientRequestId? }` | 201 or 200 `{ moment, plan }`                                   |
| `PATCH /api/quit/moments/:id`      | `{ helped }`                                                                               | 200 moment. Said after an urge was counted; earns nothing again |
| `DELETE /api/quit/moments/:id`     | none                                                                                       | 204                                                             |
| `PATCH /api/quit/settings`         | any of the settings                                                                        | 200 settings                                                    |

**Starting** takes two taps: the habit, then "Quit fully" or "Cut down" (which also needs a limit; "Something else" needs a name). A doctor warning shows before the start buttons. Everything else is added on the plan. **After an urge**, "It has eased" counts it at once, and "What helped?" is one optional tap.

## 5. Privacy

This is sensitive health data.

- **Logs:** never a name, number or text from here.
- **Assistant:** `aiSharing` is off by default, and the AI switches in Settings do not turn it on. While it is off, no plan is sent, and journal entries linked to a plan are left out of what the assistant can find. While it is on, active plans are sent as name, goal, limit, free days, reasons, common triggers and what helped. Notes on slips and the trusted contact are never sent.
- **What this cannot catch:** a journal entry that mentions quitting but is not linked to a plan follows the ordinary Journal switch.
- **Notifications:** off by default. The text is "Your daily check-in is ready." It names the plan only when `reminderDetail` is on.
- **Trusted contact:** stored for the call and text links. FlowZone never contacts them.
- **Export and deletion:** `quitLifecycleHandler` exports `quitting/{plans,days,moments,settings}.json` and deletes all four tables.

## 6. XP and finds

A check-in, an urge and a slip each earn 5 XP, three times a day at most, plus the usual bonus for the first activity of a day. The swan, blossom tree and balloon unlock at 7, 30 and 90 free days. `quit_settings.best_free_days` remembers the highest total reached, so a find outlives its plan. People without a plan are not shown these finds.

## 7. Urgent help

`/quit/help` works without a plan. Numbers live in `src/shared/quit-help.ts`, each with the official page it came from, and `HELP_CHECKED_ON` is shown to the person.

**Never add a number from memory.** Read it on the official page first. If that page cannot be read, leave the number out; the directory covers it. Check all of them again at least once a year and update the date.

Alcohol and "something else" plans show a notice to see a doctor before stopping, because stopping alcohol, benzodiazepines or opioids suddenly can be dangerous.

## 8. Riding out an urge

`/quit/urge` starts at once and asks for nothing. The timer, breathing and ideas run without a connection once the page is open. Writing it down afterwards needs one. With less motion the wave stands still and only the boat's position and the words change.

## 9. Data

Migration `0006_quitting_and_journal.sql` adds `quit_plans`, `quit_days`, `quit_moments` and `quit_settings`, and two columns on `entries`: `quit_plan_id` and `was_note`.

It also moves notes into the journal by changing `kind` from `note` to `journal`. Text, dates and links are untouched, and `was_note` marks the moved rows. To undo that step:

```sql
UPDATE "entries" SET "kind" = 'note' WHERE "was_note";
```

`scripts/check-workspace.ts` runs the move and the undo. `scripts/check-quitting.ts` covers the rules above.
