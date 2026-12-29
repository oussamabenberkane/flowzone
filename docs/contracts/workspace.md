# Workspace data API v1

Mission 02 accepts presentation freeze v1.2, including the dark default. Frozen presentation types and old API responses are unchanged. Consumers: 01 search/shell, 03 focus/world, 04 insights/tasks, 06 preferences/assistant, 07 final composition.

Canonical runtime schemas/types: `src/shared/workspace.ts`. Synthetic fixtures: `src/shared/workspace-fixtures.ts`. Frozen SearchAdapter and WorkspacePreferencesAdapter implementations: `src/ui/api/workspace.ts`. No added dependencies.

## Routes

Every route uses existing authenticated/allow-listed user scope, error envelopes and `Cache-Control: private, no-store`. No body accepts userId. The optional `x-flowzone-owner` header asserts expected ownership on all user routes; a mismatch returns not found. Old clients may omit it.

| Method/path                       | Input                                                                     | Output                                                                                                                  |
| --------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| GET `/api/workspace/preferences`  | —                                                                         | WorkspacePreferences v1; absent row returns Quiet/dark defaults                                                         |
| PUT `/api/workspace/preferences`  | Complete WorkspacePreferences v1                                          | Saved preferences, after persistence resolves                                                                           |
| POST `/api/workspace/focus`       | `{sessionId: UUID, taskId: UUID}`                                         | FocusSummaryView; ownership and collection opt-in required                                                              |
| POST `/api/workspace/focus/:id`   | `{sequence, action: pulse\|pause\|resume\|end, visible, activeElapsedMs}` | FocusSummaryView; elapsed is the current interval, not lifetime total                                                   |
| DELETE `/api/workspace/focus`     | —                                                                         | 204; delete optional summaries, keep earned progress                                                                    |
| GET `/api/workspace/insights`     | —                                                                         | WorkspaceInsightsView: date/source rows, recent summaries, coverage explanation, river finds, XP, level and active days |
| POST `/api/workspace/presence`    | `{focusing, writing}`                                                     | 204; temporary suppression leases, no content                                                                           |
| POST `/api/workspace/suggestions` | `{clientRequestId: UUID, focusing, writing}`                              | WorkspaceSuggestionView or suppression reason                                                                           |

Search retains GET `/api/search?q=…&limit=20` and SearchResultView `{tasks,entries}`. AbortSignal goes through the central transport; an abort is not converted into a network error. No separate search engine or durable search-result cache.

Preferences exclude the four AI consents, timezone and device quality/audio/motion. Preset selection never infers collection opt-in or modifies independent overrides. Device presentation remains with its existing owners. No unscoped account localStorage.

## Query integration

Use `useQuery(WORKSPACE_PREFERENCES_KEY, workspacePreferencesAdapter.load)` at a client boundary. The key is `workspace-preferences:v1`. Wait for initial load before mounting account preset controls. Await save before reporting success. Save updates only that key and invalidates `workspace-insights:` and `workspace-policy:` subscribers, with no app-wide preference rerender. Account changes separately reset all private query state and discard inflight old-generation responses. 07 performs final composition after owner handoffs.

## Durable resources and credits

Migration `0004_flippant_red_shift.sql` adds five user-owned resources: workspace_preferences, workspace_completion_events, habitat_credits, focus_sessions and workspace_suggestion_log. Existing tables/columns/enums/rows/IDs are unchanged. Owner/day and owner/event unique indexes enforce daily credit deduplication; transaction-scoped owner advisory locks serialize workspace decisions across devices and work with transaction pooling.

There is **no award endpoint**. Only canonical task completion/update services issue task evidence. A top-level task's first observed completion consumes a stable task key; recurring completion uses task/occurrence identity and only the current account-local occurrence can qualify. New/imported tasks cannot start completed. AI tools, confirmed tools and undo carry server-only provenance and never earn task credits. Subtasks never earn task credits.

Minimal completion replay markers are operational metadata, including completions while optional progress is disabled. They prevent opt-in/reopen/AI-to-manual replay from earning later credit. Reopening an already completed legacy task consumes its key without reward. Historical events before installation are not reconstructed. Optional task recording failures are caught inside transaction/savepoints and cannot block the task operation; missing cosmetic credit is not backfilled later. No task text is recorded in these markers or logs.

One credit row per account-local day, holding that day's XP. A latest-day floor also rejects backwards-date timezone changes. A session/day key allows a long focus session to qualify separate current days. No backfill, multipliers or loss on absence, reopen or opt-out.

### XP, levels and finds

The rules live in `src/shared/progress.ts` and `src/shared/river-finds.ts`; nothing else decides an amount.

| Event                                                | XP                             |
| ---------------------------------------------------- | ------------------------------ |
| First completion of a top-level task occurrence      | 20                             |
| First credited thing of the day                      | 10 more                        |
| Each five recorded minutes of focus                  | 5                              |
| Quitting: a check-in, an urge or a slip written down | 5, up to three times a day     |
| Most in one account-local day                        | 250                            |
| Subtasks, AI completions, reopen and re-complete     | 0, and nothing is ever removed |

Level `n` starts at `20 × (n − 1) × (n + 1)` total XP: 0, 60, 160, 300, 480, 700. Fourteen river finds unlock by level or by a count of active days. Three more (swan, blossom tree, balloon) unlock at 7, 30 and 90 free days and are shown only to people who have a quitting plan; the most free days ever reached is kept, so deleting a plan keeps its finds. Active days only ever increase; there is no consecutive-day streak. Finds are derived from the durable credits, so there is no separate unlock counter. Woodland and moonlit remain available from the start.

Migration `0005_river_levels.sql` adds `habitat_credits.xp` (default 10, so earlier credits keep their old worth) and the nullable `workspace_preferences.progress_chosen_at`. **Progress is on for everyone** until a person uses the switch: while `progress_chosen_at` is null the service reports `progressionEnabled: true` without rewriting the stored value. After that their choice is kept. Off hides the displays and pauses new credits; it does not erase earlier ones.

Focus recording remains a separate opt-in, so focus time earns XP only for people who turned recording on.

## Focus policy for 03/07

Use a UUID independent of task.updatedAt. Without collection opt-in, keep the timer local and do not call persistence. Send no intention text, titles, journal/chat contents, keystrokes or interaction events. Stored summaries contain only task/session references, server timestamps, state, sequence and elapsed totals.

Implementation proposal: accumulate active milliseconds with a monotonic client clock; pulse every **15 seconds**, without concurrent requests. Each increasing sequence sends at most 30,000 interval milliseconds. Reuse sequence on retry and use the returned sequence before advancing. The server bounds time by its elapsed interval, requires an already-active session, rejects gaps over 30 seconds and omits cross-midnight intervals. A five-minute claimed total in one request cannot qualify. Lost intervals are never reconstructed.

Pause immediately on hidden document or leaving focus; retain the paused local session. Opening Focus starts the timer (owner's choice, 29 December 2026); after a pause only an explicit resume continues it. Resume sends zero elapsed and earns no interval. After **five minutes without explicit interaction**, show needs-resume and ask to resume without recording interaction details. This is a timer policy, not an attention inference. Server heartbeat gaps/hidden pulses pause sessions. Starting/resuming pauses other account sessions, preventing simultaneous multi-device accumulation. Five accepted active minutes within the current local day may qualify for that day's single credit.

Visibility/intent are browser attestations; a server cannot prove human attention. Ownership, opt-in, session continuity, elapsed bounds, sequencing and daily/source limits are enforced independently. A disconnected/background client cannot backfill a large summary. Do not describe these records as attention measurements.

Disabling collection pauses active stored sessions and rejects future starts/pulses. Existing history remains until explicit DELETE. History deletion resets reported collection start and preserves earned credits, including opaque dedup source keys. Insights report incomplete coverage, opt-in/deletion start date and up to 100 recent summaries; export contains all summaries. Points and day runs derive only from credited days; they are not attention measurements or normative comparisons.

## Assistant policy

`runToolBatch` rechecks consent and autonomy on the server. Approval-first sends every write through existing pending confirmations. Always-confirm tools and existing batch thresholds remain a floor. Existing expiry, schema validation, rejection, undo and explicit memory acceptance remain. AI provenance reaches low/confirmed tools and undo. Google, allow-list, demo/test modes and ChatGPT state/PKCE/token boundaries are unchanged.

The additive suggestion endpoint uses existing deterministic task suggestions; it never calls a provider, sends push, applies tools or accepts memory. It requires ai_features. Off/on-request emit no unsolicited suggestions; occasional reserves at most one slot/day; contextual at most three. Slots are owner-locked with unique day/slot constraints. Quiet hours, request-declared focus/writing, recent active focus heartbeat and presence leases suppress output. Refresh presence every 30s while focus/writing is open; leases expire after 90s. They contain no content. Slots are consumed on delivery/reservation; retries/dismissals cannot re-emit the same request or task that day. 03/06/07 must wire suppression before enabling unsolicited UI. Existing nudge quiet hours/cap/window dedup/mute/snooze remain separate and unchanged.

## Device/offline safety

Today snapshots use owner keys; legacy unscoped `today` records are never read and are removed on cleanup. Optional workspace data has no durable browser cache. Capture flushes stop across identity changes between awaits; sign-out clears only that owner's captures/snapshot. Requests assert expected owner, and delayed old-owner responses are discarded. Capture readiness retains its actionable error message.

Worker v3 never caches API responses or world assets. Built assets have a bounded network fallback and late success still refreshes cache. Private page caching requires an authenticated shell-announced client owner and is bounded to 20 pages/owner. Account changes/sign-out clear private pages; stale responses cannot refill them. Unidentified clients/new tabs/worker restarts conservatively receive generic offline HTML until identity is established, protecting against previous-account HTML. The already authenticated running app retains its read-only Today fallback. Full offline reload after losing identity is limited; universal offline editing is not promised.

## Lifecycle, deployment and rollback

`workspace.v1` is registered in the existing lifecycle registry. All five resources export as structured JSON files and delete owner-scoped explicitly; account cascade remains a second layer. Explicit focus-history deletion preserves earned habitat progress.

Future deployment: verify a restorable backup, run additive SQL on a staged snapshot, compare old rows/exports, apply schema before server/client composition and enable optional UI only after 07 integration checks. No production migration or deployment is authorized here. Application rollback removes optional composition/routes and restores earlier code while retaining additive tables/rows. Never drop user data to roll back. `vercel-build` performs migrations and is not a check command.
