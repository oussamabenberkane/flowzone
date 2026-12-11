# FlowZone interface freeze v1

## User-authorized amendment v1.2: interactive river hero

The user subsequently requested that the river look better, become the page hero and be interactive. Consumers 01/03/04/06/07: `RiverHero` at `src/ui/workspace/river-hero.tsx` implements `WorldSurfaceProps & {detail?: string}` as an immediate SVG/DOM enhancement in the owned shell. Leaves select an ephemeral inspector; Open/Focus emit frozen intents. No scene completion, reorder, persistence or private writing props. Moonlight and movement are local presentation previews; motion defaults off, OS/device reduction wins, and hidden/offscreen scenes pause.

Shell mounts the hero on Today using the existing Today query only, without editing 04's source. Scoped global styles suppress the old decorative current and duplicate heading **only while the hero is mounted**, preserving every task row and action. 03 must retain the hero prominence, dim art direction and optional controls when adding its renderer. 04 should prepare its work list for WorkspaceFrame but must not mount a second hero concurrently. 07 migrates the shell mount into final 03/04 composition in one integration step; restore the original heading when no hero exists. WorldSnapshot and wire schemas do not change. This supersedes the initial decision to defer all visible scene work. Final 3D enhancement remains mission 03; this SVG is its viable fallback, not a fake 3D implementation.

## User-authorized amendment v1.1: dim UI

The user requested dim backgrounds after v1 publication. Default WorkspacePreferences.theme is now `dark`; alternate day UI is dim teal, also color-scheme dark. Applies to consumers 01/02/03/04/05/06/07. No wire shape or migration changes; 02 must use the new default for accounts without saved workspace preferences. Existing accessibility controls/consents remain unchanged. World daylight never changes text surfaces. This is an explicit user-authorized visual/default amendment, not uncoordinated scope expansion.

Published 8 December 2026 by mission 01, before foundation implementation. Canonical presentation types: `src/ui/workspace/contracts.ts`. Existing `src/shared/views.ts`, API schemas and `docs/contracts/*` remain authoritative for current wire behavior. This is a presentation freeze, not a claim that mission 02 has accepted or implemented new persistence.

## Stable interfaces

Pre-consumer correction in v1.1: SuggestionPolicy.consent uses canonical `Record<ConsentSwitch, boolean>` (`ai_features`, `ai_notes_journal`, `ai_profile`, `nudges`) rather than invented camel-case aliases. Consumers 02/03/04/05/06/07 must use the existing four names. No old API migration. No other missions had started when corrected.

Foundation exports (additive, no existing consumer migration): `AppShell({children, search?, onboarding?})`; `WorkspaceTools({search?})`. Inject adapters from a client composition boundary; never pass function props across a Server→Client boundary. Omitted onboarding preserves current FirstRunChoices. `WorkspaceOnboarding({open,onChoose,onSkip,onAiChoices})` and controlled `ExperiencePreview({value,onChange})` are ready for 06/07 to compose after 02's preferences adapter. The save callback must persist before resolving; Skip closes immediately, and optional AI goes to existing four-consent UI. `PreferenceSection({title,description?,children,status?})` is an additive settings primitive. WorkspaceFrame signature is in the type file; all feature CSS remains owner-scoped.

Use exported `WorldSnapshot`, `WorldSurfaceProps`, `WorldIntent`, `WorkspaceFrameProps`, `RunTaskCommand`, `CommandResult`, `FocusSession`, `CompanionAnchorProps`, `WorkspacePreferences`, `DevicePresentationPreferences`, `SuggestionPolicy`, `ProgressEvent`, `SearchAdapter` and `WorkspacePreferencesAdapter` exactly as declared. Existing primitives and default exports remain source-compatible. New composition: `WorkspaceFrame` from `src/ui/workspace/workspace-frame.tsx`; `PreferenceSection` from `src/ui/workspace/preference-section.tsx`.

The world receives only ordered task references, selected ID, clamped chosen-plan progress and resolved presentation. Array order comes from DayPlanView.tasks, not global task.position. At most ten scene task objects; all ordered DOM tasks survive scene failure. No journal, notes body, chat, profile, tokens or server objects in scene props. No renderer API calls. Inspect/focus/project intents navigate existing direct routes. Completion uses an explicit checkbox outside the scene; reorder buttons remain. Commands return applied/busy/error; pending/error/undo belongs to the DOM owner.

Focus IDs are stable independent of task.updatedAt. Accumulate active milliseconds using a monotonic clock; pause on hidden document, retain a paused session, ask to resume after long idle (03/02 freeze threshold in their implementation note). Never infer attention. Persist summaries only after collection opt-in. Five active minutes OR a manual completed top-level task may qualify a local day; at most one credit/day, no retroactive reconstruction, no loss on undo or absence. 02 validates source, ownership and stable event/day unique keys. Client ProgressEvent is never trusted eligibility evidence.

Preference v1.1 defaults are Quiet, still, woodland, dark UI theme, automatic world light, no progress/focus collection, hidden companion, proactivity off, standard autonomy. Starter woodland/moonlit available immediately. Presets never change four AI consents. Balanced/Expressive preview must not silently opt into collection. Overrides are independent; OS reduce wins over all motion. Automatic world light uses account-local hour (day 07:00–18:59), no geolocation. UI theme never follows world light. Device quality/audio/motion remain device settings; audio off/zero until gesture. Quality may only degrade automatically; writing/focus suppress suggestions and reduce activity.

## Adapter requests to 02

- SearchAdapter: existing GET `/api/search?q=…&limit=20`, existing SearchResultView `{tasks, entries}`; no response rename. Add AbortSignal support to the central transport without turning abort into a network error. Foundation uses the existing api.get transport at its composition boundary plus logical stale-response cancellation until this adapter lands. No new transport implementation in mission 01.
- WorkspacePreferencesAdapter: additive authenticated endpoint, versioned defaults, owner-scoped persistence and full export/delete coverage. No changes to old settings requirements. Provide initial account preferences before mounting preset selection and pass `save` to the owned preference UI. Do not store account preferences as unscoped localStorage.
- Focus/progress persistence and optional graphics dependencies belong entirely to 02. No speculative requests or dependency changes in 01. Wire schemas may add fields; changing presentation shapes requires amendment.

No live agreement with 02 is claimed: these are explicit integration requests for independently launched missions. 02 records accepted wire types or proposes an amendment naming consumers 01/03/04/05/06/07 before implementation.

## State contract

| Surface     | Loading                                                            | Empty                                                         | Error / offline                                                     | Disabled / still                                                              |
| ----------- | ------------------------------------------------------------------ | ------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Shell       | Navigation/capture independent of scene; existing readiness checks | Routes remain visible                                         | Existing owner-aware queue/retry/discard, read-only cached Today    | AI off removes optional entry; capture readiness preserved                    |
| Search      | Polite status, no stale result links                               | Prompt before query; task/entry groups; no matches invitation | Retain query, explicit retry; offline explanation, no journal cache | Abort on query/close/unmount; ignore stale adapters even if abort unsupported |
| Scene       | Sized fallback, DOM work remains                                   | Calm starter bank                                             | Isolated renderer boundary/context loss → SVG/DOM                   | No scene controls needed; no drift/ripple/camera in still                     |
| Focus       | Task route loading                                                 | No current task → Today                                       | Keep conventional task controls/error message                       | Timer optional; sound independent; explicit resume                            |
| Preferences | Existing accessibility controls remain                             | Safe Quiet defaults                                           | Keep selection/error and retry; no false saved status               | Native controls, busy save, explicit AI consent destination                   |
| Dialog      | Reuse Sheet                                                        | Plain guidance                                                | Field content remains                                               | Native modal, Escape/close, return focus; mobile full-height                  |

## Freeze and amendments

Freeze is v1. Change requires a Markdown proposal stating problem, old/new shape, consumers, migration and validation. Do not silently alter shared files while 02–06 work. 07 wires final adapters after all owners stop. This freeze does not authorize deployment, migrations, or data deletion. No agents spawned and no E2E suite/dependencies introduced.
