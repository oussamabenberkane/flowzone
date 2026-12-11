# Mission 01 handoff

11 December 2026 · branch `main` · foundation commit `3e680f7` · audit base `39bfc420866143d61bd58bd8aa422432a2cacb91`. Review this commit before 02–06 start. The temporary foundation branch was fast-forwarded into `main` and deleted at the user's request. No agents were spawned; the ten original untracked mission/planning documents were left untouched.

## Published freeze

- `CONTRACTS.md` freezes additive presentation types in `src/ui/workspace/contracts.ts`, world intents/snapshot, task commands, focus session, preference and companion anchors, adapter requests and state behavior. Amendment v1.1 makes the default UI dark and alternate day dim. Amendment v1.2 makes the river the interactive Today hero.
- `OWNERSHIP.md` assigns paths and all nine existing extension slots. **Every owner 02–07 must keep backgrounds dim.** 03/04/07 must retain one interactive river hero and a complete conventional work list. These instructions are published for independently launched peers; there were no running peers to message.
- `VISUAL-SYSTEM.md` records direction, real-content wireframes, semantic colors, type, responsive hierarchy and motion. Frontend-design and ui-ux-pro-max were applied: one expressive river landscape, quiet solid reading surfaces, visible focus, short optional onboarding, no generic orange/Jakarta dashboard styling. The initial thin stream was too weak as a page hero, so the final SVG establishes the stronger riverbank composition.

## Foundation shipped

The shell starts dark with a dim alternate day palette and contrast-tested semantic tokens. Search and Commands are visible in the topbar. Search groups task/entry results from the existing endpoint, handles prompt/loading/empty/error/offline states and ignores stale responses even before 02 adds physical AbortSignal support. Commands provide conventional navigation and capture. Capture remains one action away and its existing parse, correction and offline behavior remains owned by its current implementation. Native Sheet returns focus to its trigger; mobile topbar/navigation/sheet reflow has been refined.

Today now shows `RiverHero`: original code-authored SVG landscape, numbered interactive task leaves, solid selected-task inspector, explicit Open/Focus routes, Hide/Show, Moonlight and opt-in Water movement. The existing Today task list and actions remain below it. The hero's local selection/light/motion do not create another task store, change data or AI consent. Movement pauses for reduced motion, hidden document and offscreen scene. No renderer dependency or sound was added. Arrival retains its art and routes to Today immediately instead of waiting three seconds.

`WorkspaceFrame`, `WorkspaceOnboarding`, `ExperiencePreview` and `PreferenceSection` are typed reusable pieces. Onboarding is **not yet mounted**: the shell continues to use the old first-run choice until 02 supplies an owner-scoped preference adapter and 06/07 connect it. The preview is local-only and cannot claim persistence. This is the explicit remaining integration, not a completed account preference flow.

## Exact integration requests

1. **02**: provide authenticated SearchAdapter with physical AbortSignal handling on the central transport, versioned WorkspacePreferencesAdapter with owner-scoped persistence/export/delete, and additive focus/progress models. Existing search response fields remain `{tasks, entries}`. The shell already has a logical cancellation fallback.
2. **03**: implement the optional lazy renderer under `ui/world/**` against frozen WorldSurfaceProps, retaining this SVG/DOM fallback and dim hero direction. Own focus route/session fixes. Scene props contain only ordered task references, never writing bodies or private profile data.
3. **04**: compose ordered work with WorkspaceFrame; keep all task rows and manual actions, do not mount a second hero. Own task command implementation and Today source. Coordinate the final 07 move of the temporary shell hero mount.
4. **05**: use WorkspaceFrame writing mode without reducing editor width; preserve notes and journal routes/drafts.
5. **06**: compose PreferenceSection/ExperiencePreview and skippable WorkspaceOnboarding with 02 persistence, optional AI consent entry and companion anchor. Choosing a preset must never toggle the four AI consents. Keep default and alternate backgrounds dim.
6. **07**: exclusively integrate adapters and move the shell hero into the final 03/04 composition, removing the temporary shell mount and duplicate-heading/current CSS hook in one step. Run the preservation ledger, final mobile hero/reduced-motion checks and full route/owner checks.

## Validation and limits

`npm run typecheck`, scoped ESLint, the production build and 5 focused tests pass. Full lint has the baseline 1 error/3 warnings outside 01 ownership; see `VALIDATION-01.md`. Manual desktop hero, shell breakpoints, search, capture, keyboard/dialog focus and routes are recorded there. On the later preview restart, authentication session lookup failed, so cached Today appeared; final narrow hero/reduced-motion/200% zoom checks remain for 07. No E2E suite, test restoration, migration, deployment, new external art or package changes were made.

Protected icon hashes are in `BRAND-HASHES.json`; About attribution remains intact. The new SVG is original repository code with no external assets. Rollback: revert the mission 01 commit on the integration branch; restoring its shell/CSS mount reveals the existing WaterScene/Today heading. Do not remove the ten user-provided untracked planning files. No database rollback is needed because this mission changes presentation only.
