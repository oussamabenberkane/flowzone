# Shared implementation contracts — proposed baseline

Read with the plan and audit. Agent 01 turns these proposals into frozen TypeScript interfaces and design documentation before parallel work. No code is introduced by this document. All existing backend contracts stay compatible unless explicitly amended by 02 with a consumer/migration note.

## Visual system

The distinctive element is a low-poly carved river landscape: rounded cut banks, broad water planes, sparse reeds, pebble landings and restrained caustic movement. Treat it as a diorama viewed from a stable elevated angle, not photorealistic water simulation. Solid work surfaces carry text; floating surfaces are reserved for scene controls/companion. No repetitive card grid, blurred-glass reading pane or gradient decoration.

Retain Newsreader for expressive headings, Atkinson Hyperlegible Next for functional text and optional Lexend. Preserve FlowZone's wordmark styling and original icon bytes, favicon and PWA artwork. Before implementation capture asset hashes and shell screenshots. Do not run an image generator to recreate the logo.

Starting palette, derived from current tokens: Deep water `#17292b`, River `#1f6266`, Foam `#f8fbf8`, Shallows `#edf2ee`, Reed `#3f7046`, Moonwater `#7fc4c1`. Environment-only accents may vary; surface/ink/action/focus roles are semantic paired tokens, not sampled scene colors. These are proposals, not measured contrast certification. 01 verifies every pair in woodland/day, woodland/night, moonlit/day and moonlit/night and keeps text contrast independent of sky illumination. No environment change may animate reading-surface colors while typing.

4px spacing scale; body at least 16px equivalent, line height 1.5–1.65, reading measure 55–75 characters. Functional states use text and shape. 44px touch target product target, visible focus, 160–220ms functional transitions, completion at most 520ms. Reduced motion disables drift, ripples and camera movement. User can choose still mode independently of OS preferences; OS reduce always wins.

## State boundaries

1. **Canonical productivity data:** existing services/DB and typed query cache. Do not mirror task status or plan order into a separate world store as authoritative state.
2. **Presentation:** selected task, open panel, immersion level, camera view; ephemeral and disposable. Losing WebGL cannot lose a task or draft.
3. **Account preferences:** new versioned settings for environment/theme-time override/companion/presets/proactivity/autonomy and optional progression. Additive server persistence; defaults reproduce safe existing behavior. Device accessibility, graphics quality and audio volume stay per-device to respect physical context. No transient frame-rate readings stored in the account.
4. **Durable optional progress:** per-user daily credit ledger and unlocked cosmetic IDs, not task counters in localStorage. No historical reconstruction. Disabling display preserves earned progress without continued optional collection. Lifecycle export/delete covers all new tables.
5. **Writing drafts:** maintain until confirmed save; do not put journal text in world props or logs. Existing offline guarantee is capture and read-only Today, not universal offline editing. Do not promise unsupported offline writes.

## Interface freeze to be delivered by 01/02

Freeze concrete types for the following intent before consumers implement. Use existing `TaskView`, `DayPlanView`, IDs and date helpers; final type names may differ only with an explicit freeze note.

- `WorldSnapshot`: ordered task references `{id,title,status,position,projectId}`, selected task ID, normalized progress, theme, light state, motion/quality settings, companion cosmetics. Never includes journal, chat history or profile text. Limit visible scene objects; all tasks remain in the DOM list.
- `WorldSurface(snapshot, onIntent, fallback)`: emits only `inspectTask(id)`, `focusTask(id)`, `selectProject(id)` and presentation intents. Completion and reorder use shared command callbacks with busy/error/undo results; no renderer DB/API calls.
- `FocusSession`: stable session ID independent of task updatedAt, task ID, active elapsed time, start/pause/end timestamps, optional intention. Monotonic elapsed-time calculation with background policy; no reward from merely leaving a background tab open. Confirm active focus before a long-idle resume. This isn't an attention detector.
- `CompanionAnchor`: scene form/position and explicit open/dismiss callbacks; conventional global assistant remains accessible with scene off. Suggestions refer to a typed proposal ID; render existing pending/action UI rather than inventing parallel confirmations.
- `WorkspacePreferences`: version plus explicit defaults and independent overrides. `lightMode=auto|day|night`; auto derives from account-local hour without geolocation, manual wins. Separate UI theme from world light. Intensity auto may decrease for focus/writing or sustained low frame rate; never increase after manual still/low preference.
- `ProgressEvent`: server-validated user-owned task completion or recorded active focus session; stable dedup key, account-local date, timestamp. 02 commits at most one eligible daily credit. Reopen/undo cannot farm credits; no subtraction of already earned cosmetics. No reward for AI bulk completion, imported history or automatic recurrence generation.
- `SuggestionPolicy`: existing consent plus frequency cap, quiet/focus/writing suppression, dismiss history and autonomy mode. Permission checks remain server-side. AI reasoning does not authorize writes.
- Search: explicit `/api/search?q=...` adapter, task/entry groups, empty/loading/error states, cancellable stale requests. Command palette actions call existing navigation/capture handlers; no arbitrary natural-language execution.

## Persistence and compatibility

02 owns final schema/API additions. Prefer a versioned preferences table, daily progression credits/unlocks and opt-in focus-session summaries, each made with `userOwnedTable()` and scoped via `forUser`. Unique owner/event and owner/day keys enforce retries across devices. Do not modify existing task IDs, enums, recurrence representation, entry body format or accepted memory records. Prefer a new additive endpoint for workspace preferences rather than changing existing settings response requirements.

Draft migrations on a disposable local test database only. Verify an anonymized fixture with recurrence, relationships, dropped tasks, plans, AI actions and subscriptions: old client payloads still validate; old data stays unchanged; new settings have safe defaults. Keep new tables optional for old clients. Rollback application flag first, retain additive rows, then consider explicit migration rollback only after backup/review; never drop user tables to make rollback easy. Account export/delete registry and cascade behavior cover new data. Sensitive content, credentials and push endpoints never appear in diagnostic logs.

Preserve all four consent gates; feature enabled is not permission to read notes/profile. Approval-first adds protection; existing confirmation requirements are a floor. Plan-provider connection must retain OAuth state/PKCE and server token boundaries. Do not simulate a successful provider connection.

## Rendering, audio and assets

Proposed engine: Three.js via React Three Fiber in a lazy client boundary; 02 verifies exact compatible versions against installed React/Next, 03 prototypes before committing to dependencies. Existing Motion handles UI transitions; no GSAP or global state dependency by default. WebGL2 enhancement plus reusable SVG/DOM fallback. Avoid a WebGPU-only baseline. Separate renderer error boundary; fallback appears on timeout/load error/context loss. HTML controls own focus semantics and canonical state.

Quality ladder: still SVG; low 3D with reduced DPR/no shadows; balanced with bounded movement; expressive adds sparse effects within budgets. Degrade automatically on sustained poor frame rate, not constant oscillation. Hidden/offscreen scene suspends rendering; writing reduces scene activity; dispose geometry/material/texture/audio nodes. Use demand rendering when still; dynamic water uses a bounded loop only while visible and motion enabled. Enforce the plan's graphics/transfer budgets.

Use one shared Web Audio context initialized by user gesture with master/ambience/effects/companion buses. No autoplay, no required sound cues, no remote voice generation by default. Start with licensed small loops or procedural ambience; crossfade only when audio enabled. Volume zero must remain zero across theme changes.

Asset manifest lists source, creator/license, original/optimized size, format, allowed use and fallback. Prefer procedural geometry and small GLB assets with compressed textures where justified. No arbitrary download packs, unlicensed music or recreated branding. Two environments share geometry/material primitives to avoid duplicated bundles.

## Coordination and verification contract

Owners expose stable component interfaces and scoped CSS; only 01 edits global CSS until final integration. 02 owns package and adapter changes. 07 takes exclusive integration ownership only after others stop. All changes supply a handoff with contract version, paths, test commands/results, manual evidence, accessibility/performance limitations and rollback. No E2E work: use focused unit/integration checks and manual browser validation. Do not claim passing tests or accessibility certification without evidence.
