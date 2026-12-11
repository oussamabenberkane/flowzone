# Application and repository audit

Evidence date: 8 December 2026. Local revision `39bfc42`; clean working tree before planning files. Deployed URL: https://flowzone-eta.vercel.app/. Deployment revision was not exposed/verified.

## What was actually inspected

Opened deployed sign-in and used **Explore a test account**. Its UI explicitly states sample data, all switches on and simulated AI. Inspected Today, capture sheet, daily plan sheet, Inbox, recurring task detail, Focus, project index/detail, Notes index and saved note editor, Settings and assistant history. Viewed Today at desktop 1440×900, tablet 768×1024 and mobile 390×844; restored viewport afterward. The default browser view also showed the mobile bottom navigation. Read about/arrival/new-entry implementations in source. No claim that every state transition was exercised: no saves, completions, deletions, consent changes, external account connection, real AI call, push registration or offline replay was deliberately triggered.

Test-account access was available; no credential blocker. Creating the demo session is an inherent side effect of its login button (`src/server/auth/demo-login.ts` seeds a fresh account). Treat it as demo behavior, not evidence that ordinary users start with all AI permissions enabled.

## Architecture, assets and contracts

- Next **16.4.6**, React/React DOM **19.3.0**, TypeScript strict; App Router under `src/app`, route guard in `src/proxy.ts`. Installed Next server/client guide was read at `node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`. Future coding agents must read guides relevant to their changes; do not assume older APIs.
- Better Auth ^1.7, Drizzle ^0.45, Postgres via pg ^8.16, Zod ^4, Motion 15.0.1; no installed Three.js, R3F, Redux, Zustand or Tailwind dependency in package.json. Existing CSS tokens and bespoke React primitives are a maintainable starting point.
- Layers: route → service → `forUser(user)` scoped DB. Browser components never import `src/server`. `userOwnedTable` supplies ownership/lifecycle columns; error envelopes include code/message/traceId. Client IDs deduplicate creates. Keep these contracts.
- Auth includes Google, allow-list, test-only login and separate seeded demo login. ChatGPT sign-in remains a disabled UI option; **provider-plan connection in Settings is a different implemented flow** with connect/callback/status code. Neither its production availability nor real provider credentials were verified.
- Schemas: auth account/session/user/verification; projects; tasks; recurrence records; day plans/items; entries; settings; AI chat/action log/pending confirmations/profile/usage; nudge logs/task controls/push subscriptions. Four SQL migrations `0000`–`0003`. No progression, environment preference or persisted focus-session model found in the schema index.
- UI data cache is custom `src/ui/data/query.ts`, not a third-party query framework. Typed core adapters in `src/ui/api/resources.ts`; AI adapter in `src/ui/ai/ai-api.ts`. Nine extension slots connect optional features to manual fallbacks.
- Offline: per-owner IndexedDB captures and Today snapshots; retry queue and service worker; no `/api/*` response caching. Snapshot is read-only. Inspect cache cleanup on sign-out before adding more cached state.
- Branding: protect exact `src/app/icon.svg`, favicon and `public/icons/*` artwork. Wordmark is rendered as FlowZone text in the shell, using existing heading typography. Preserve its established appearance; do not reinterpret the river symbol. `public/brand/*` contains provider marks, not replacements for FlowZone branding.
- Existing fonts: Newsreader headings, Atkinson Hyperlegible Next interface, optional Lexend; self-hosted through next/font. Keep these initially rather than adding fashionable fonts without need.
- Existing river is SVG/DOM in `WaterScene` inside `src/ui/today/today-screen.tsx`, with ordered TaskRows and PlanControls, leaf checkbox/pebble state in `src/ui/leaf.tsx`, CSS current/progress and Motion opacity feedback. Reuse semantic ordering, marks, labels and action helpers. Arrival uses separate CSS ripples and a three-second redirect; it is not a reusable 3D engine.
- Audio assets under `assets/intro/` are narration, not an adaptive soundscape. No production 3D scene/texture/sound asset pipeline found in the inspected tree.

## Preservation ledger

Evidence: **B** = browser surface inspected, **S** = implementation inspected; these codes do not certify writes or complete integration. Every row becomes a manual before/after scenario plus targeted tests for risky logic. Owners refer to the new seven-agent roster.

| ID  | Existing capability / invariant                                                     | Evidence and source                                                    | Owner                   |
| --- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------- |
| P01 | Sign-in, private access, demo entry, sign-out, account menu                         | B/S; `sign-in`, `ui/sign-in-panel.tsx`, `server/auth/*`, `proxy.ts`    | 01 UI / 02 security     |
| P02 | Today/Inbox/Projects/Notes/Settings navigation, skip link, routes/back              | B/S; `(app)`, `shell/app-shell.tsx`                                    | 01                      |
| P03 | Global capture; correctable plain-language date/time/project/priority parse         | B/S; `shell/quick-add.tsx`, `rules/quick-add.ts`, quick-add API        | 01 UI / 02 parse        |
| P04 | Offline capture owner scoping, idempotent replay, retry/discard/status              | S; `ui/offline/*`, `public/sw.js`                                      | 02                      |
| P05 | Read-only cached Today; PWA manifest/icons/install behavior and cache clearing      | S; `manifest.ts`, `ui/pwa`, offline snapshot, worker                   | 02 / 01 icons protected |
| P06 | Inbox unprojected tasks and pagination                                              | B/S; `ui/inbox`, `services/tasks.ts`                                   | 04                      |
| P07 | Task title/status/priority/energy/estimate/project/date/time edit                   | B/S; task screen, task schema/services                                 | 04                      |
| P08 | Complete/reopen/in-progress state and meaningful state labels                       | B/S; leaf, task-actions, task services                                 | 04                      |
| P09 | One-level subtasks, manual add/breakdown, ordered steps                             | B/S; task screen/API/services                                          | 04                      |
| P10 | Daily/every-N-days/weekly/monthly recurrence, pause/resume, skip/current occurrence | B/S; recurrence editor, shared/rules recurrence, records schema        | 04 UI / 02 logic        |
| P11 | Flat project create/rename/remove, task add/list, project removal keeps task data   | B/S; projects UI/services/schema links                                 | 04                      |
| P12 | Daily energy selection, rules suggestions, editable confirmed plan, max ten         | B/S; Today/plan-sheet, tuning, today service                           | 04                      |
| P13 | Water/List alternatives, reorder up/down, remove from plan, focus link              | B/S; WaterScene and PlanControls                                       | 04 / 03 scene           |
| P14 | Fresh-look reasons; tomorrow/next week/custom/no date; snooze/drop/breakdown        | B/S; today/eddy, fresh-look actions, attention rules                   | 04                      |
| P15 | Recurrence adjustment suggestion after skips; no piled-up occurrences               | B/S; task/recurrence rule code; threshold three                        | 04 / 02                 |
| P16 | Focus current task/first open step, complete/reopen/next step                       | B/S; `ui/focus/focus-screen.tsx`                                       | 03                      |
| P17 | Optional timer off by default, estimate/default 25min, timer controls               | B/S; focus screen                                                      | 03                      |
| P18 | Park thought as note linked to focused task; AI help when permitted                 | B/S; focus screen and task-assist slot                                 | 03 / 06 assist          |
| P19 | Note/journal CRUD, optional title, body/date/kind, task/project links               | B/S; notes screens, entries service/schema                             | 05                      |
| P20 | Notes/Journal/All filters, saved-entry navigation                                   | B/S; notes index                                                       | 05                      |
| P21 | Task-linked notes and deep link to prefilled new note                               | B/S; task screen and notes route params                                | 04 / 05                 |
| P22 | Skippable evening reflection, no duplicate daily journal invitation                 | S; today/reflection-card and AI prompt                                 | 04 / 06 wording         |
| P23 | Persistent assistant chat/history, send/stream/error/draft retention/clear          | B/S; assistant, chat service, ai-api                                   | 06                      |
| P24 | AI task capture, plan proposal, breakdown, stuck/fresh-look/reflection help         | B/S; `ui/ai/*`, `services/ai/features.ts`                              | 06                      |
| P25 | Code-defined low/confirm tiers, pending expiry, confirm/reject/undo and limits      | S; services/ai/actions/tools/access, shared AI                         | 02 logic / 06 UI        |
| P26 | Four independent consent switches, off by default, enforced server context          | B/S; settings/consent, AI access/context                               | 02 / 06                 |
| P27 | Memory/profile manual CRUD; AI proposals require accept/edit/reject                 | B/S; profile-manager/service, ai schema                                | 06                      |
| P28 | AI quota/failure/manual fallback, simulated demo responses                          | B/S; provider, demo-account, AI status                                 | 02 / 06                 |
| P29 | ChatGPT plan connect/status/disconnect UI distinct from unavailable sign-in         | B/S; settings-sections, connection routes/provider                     | 06 UI / 02 protocol     |
| P30 | Time zone, quiet hours, device notification permissions/subscriptions               | B/S; settings, nudges/device UI/services                               | 06 UI / 02 engine       |
| P31 | Nudge daily cap/quiet hours/reasons/dedup/task mute/snooze/test delivery            | B/S; nudge controls/engine/policy/tick                                 | 06 UI / 02 engine       |
| P32 | Device text sizes, Lexend choice, less motion, system theme                         | B/S; a11y prefs/controls, globals                                      | 01                      |
| P33 | ZIP export core + AI + nudges, exact DELETE account lifecycle/isolation             | B/S surface only; lifecycle registry and modules                       | 02 / 06 UI              |
| P34 | Search task/entry text with prefix matching, pagination limits, user scoping        | S; `/api/search`, `services/search.ts`; no visible global search found | 02 service / 01 new UI  |
| P35 | About/team/contact attribution, home redirects, arrival/error/loading states        | S; about/arrival/page, `(app)/error.tsx`                               | 01                      |

## Friction, gaps and technical debt

1. **Observed:** the water view occupies a conventional card with a thin stream and vertically stacked rows. It conveys order but does not connect writing, project work or focus as a living world. The mobile view wraps task actions below titles and the next task extends below the fold. Improve hierarchy and compact controls without losing labels.
2. **Observed:** desktop has rail plus top actions; tablet and phone use bottom navigation. This is useful responsive behavior to retain, but the scene should not simply scale a desktop canvas into a small card.
3. **Observed:** Settings is one long sequence mixing appearance, plan connection, AI consent, memory, time, history, lifecycle and notifications. Add a section index and progressive disclosure; keep destructive controls clearly separated.
4. **Observed/source:** notes and journal are a simple shared text-entry model, not a rich knowledge graph. Search exists server-side but no global search control was found in inspected shell. Analytics, progression, soundscape, customizable companion and 3D are proposed new support, not audited existing features.
5. **Source-confirmed risk:** old D-01 scheduler defect is still plausible: `proxy.ts` public list omits `/api/nudges/tick`, while workflow calls it using only a secret header. Verify locally; preserve the route's own secret check when fixing access. Do not broadly expose APIs.
6. **Documentation mismatch:** docs/testing.md refers to Playwright/E2E scripts, config and files absent from this checkout/package.json. User explicitly says no E2E; replace these instructions with targeted tests and manual validation during implementation, not suite restoration. Existing defect log assertions of prior fixes are historical, not fresh results.
7. **Source risks needing reproduction:** focus body keys on `id:updatedAt`, which may reset timer/draft on refresh; reflection eligibility uses device clock while Today uses account date; service worker has documented slow-network fallback risk; capture auth readiness errors may become generic. Assign to 03/04/02 respectively. Do not label unexecuted cases reproduced.
8. **Architecture pressure:** large global CSS and combined Today/notes screens create merge hotspots. Keep global tokens/primitives single-owner; add feature CSS modules and presentation adapters rather than a stack rewrite.
9. **Audit limits:** no baseline performance numbers, contrast certification, real-device push/battery result or screen-reader result. Screenshots are visual observations, not full accessibility or device parity proof. Local secrets were neither read nor copied. No implementation checks were run because this phase is planning-only.

## Available resources for future agents

Required for visual work: local `frontend-design` and `ui-ux-pro-max` skills. Their installed paths and workflow are repeated in individual prompts. A design-system search for "productivity river calm immersive" returned generic flat SaaS/marketing guidance: useful for legibility, poor fit for the required world. Its generic palette/layout was not adopted. Existing river tokens and fonts are the stronger starting reference.

Use browser/computer-use tools for manual app exploration and responsive screenshots; shell/rg for source, and installed Next docs for version-specific implementation. Optional imagegen only for a justified raster asset and after reading its skill; procedural/vector scene assets are preferred. Dataviz skill applies to insights charts. Sites/Canva are available but unnecessary for modifying this existing repository. Do not route implementation into an unrelated hosted app. Multi-agent tooling is available for future user-started implementation, but the planning brief forbids executing or spawning agents now.

Research references (checked 8 December 2026): [R3F scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance) supports adaptive rendering techniques; [WCAG dragging movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements) requires a single-pointer alternative; [focus not obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum) informs sheet/nav behavior. These guide the plan, not a claim that the current app conforms. Do not copy another application's identity.
