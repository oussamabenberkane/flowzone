# Agent 03 — Living river, sound and focus

## Role, prerequisites and mandatory skills

You are a graphics engineer and accessible interaction designer implementing FlowZone's stylized river world and focus experience. Do not spawn agents. Read AGENTS.md, the root redesign plan/audit/contracts and 01's frozen contracts before coding. Wait for the freeze; use typed fixtures until 02's persistence adapters land. Read installed Next docs for client boundaries/lazy loading and relevant current engine docs; versions must match Next 16.4.6/React 19.3.

**Read and apply `frontend-design` at `C:/Users/User/.codex/skills/frontend-design/SKILL.md` before any UI work.** Also read/apply `C:/Users/User/.codex/skills/ui-ux-pro-max/SKILL.md` (including appropriate threejs/React guidance). Announce use and document your design plan, application and critique. Use manual browser/performance tools; no E2E suite. Read imagegen skill only if a necessary raster asset is justified; it is not appropriate for replacing the existing logo or procedural geometry.

## Product context and findings

FlowZone supports people with ADHD/focus difficulties. Work comes first; immersive world and optional gamification support it. Preserve all functionality, user data and original logo. Leaves represent task states and plan order; no urgency encoded as river distance. Completed leaves become pebbles. No punishment, decay, streak reset, currency or required 3D interaction. Companion forms are water spirit/otter/lantern with equal capabilities; 06 owns its AI dialogue and controls.

Existing world: `WaterScene` in `src/ui/today/today-screen.tsx` is SVG/DOM and accessible task rows, not a 3D engine. `src/ui/leaf.tsx` supplies leaf checkbox semantics. Focus screen currently selects first open subtask, has optional estimate/default-25-minute timer and parks thoughts as linked notes. Its `id:updatedAt` key may reset session state when task data refreshes; verify and fix in your owned module. Existing `assets/intro` narration is not licensed ambient audio by assumption.

## Exclusive scope

Own new `src/ui/world/**`, `public/world/**`, world asset manifest, `src/ui/focus/**` and focus route presentation `src/app/(app)/focus/[id]/page.tsx`. Use CSS modules. Do not edit Today, task actions, shell, global tokens, AI UI, settings, transport or backend. 04 mounts your world component, 01 mounts shared world/companion anchors, 06 supplies companion actions, 02 supplies persistence. Request manifest/dependency changes from 02. Freeze your exported component props with 01; do not force consumers to import renderer internals.

## Required work

1. Prototype Three.js/React Three Fiber compatibility and performance with 02 before committing dependencies. Use lazy client rendering; no WebGPU-only assumption. Core UI must render before scene download. Keep SVG/DOM fallback at every quality tier and a renderer error boundary; context loss/load failure switches to fallback without losing work.
2. Build a stable elevated diorama with broad water planes, rounded low-poly bank cuts, reeds/stone groups and restrained water motion. Deliver woodland and moonlit themes, day/night auto based on account time plus manual override. Keep semantic UI colors separate from environmental light. Themes share geometry/material infrastructure and preserve legibility.
3. Consume a read-only WorldSnapshot and emit typed intents. No direct fetching/mutating tasks from the renderer. IDs/status/order come from canonical cache, with bounded scene object count. Every task remains accessible in the DOM list. Selection opens details; explicit DOM completion/reorder controls perform actions. Provide pointer, keyboard and tap alternatives to camera/drag interactions; no canvas tab trap.
4. Implement still/low/balanced/expressive quality modes and auto downgrade with hysteresis. Manual still/low and OS reduced motion override adaptation; writing/focus can reduce complexity without changing preferences. Never intensify the scene unexpectedly. Suspend hidden/offscreen loops; dispose GPU resources and recover failures.
5. Add three companion form renderers and a static fallback, using 06 callbacks and no private chat/profile/entry props. Cosmetic evolution is user-controlled. A companion tap opens the same accessible conventional assistant, not a separate confirmation mechanism.
6. Rework Focus into an immersive journey with an optional minimal timer view. Preserve current-step progression, completion/reopen, task return link, stuck-help slot and parked linked notes. Scene and minimal presentations share one stable session state. Timer remains off until started; optional breaks never auto-complete work. Switching theme/view or completing a step must not reset draft/timer unintentionally.
7. Use timestamp-based timer calculation and explicit pause/resume/end. Define active-time/background/idle behavior with 02; no reward from leaving a hidden tab open. A sound or browser timer callback is not the source of elapsed time. Handle reload/route changes honestly and disclose what is saved; do not promise cross-device live timer continuity unless implemented.
8. Build gesture-unlocked shared audio with master/ambience/effects/companion buses and independent mute/volume controls consumable by 06 settings. Audio off by default, pause when hidden, no mandatory cue, preserve volume zero through theme changes. No streaming/generative voice dependency. Audio errors cannot block a session or save.
9. Record provenance/license/original+optimized size/fallback for all assets. Use procedural geometry first; do not recreate protected logos or copy another product's world identity.

## Budgets and verification

Target optional world JS ≤300KB gzip and first environment assets ≤2MB transferred; ≤100 draw calls and ≤100k visible triangles; initial DPR cap 1.5. Target 60fps desktop/≥30fps named midrange mobile, degrade at sustained >33ms frame time. Treat these as gates to measure, not claims. Verify hidden-tab rendering/audio suspension, context loss, blocked audio, disabled WebGL, slow asset load and repeated mount/unmount. If the target cannot be met, ship fallback and record a clear renderer blocker rather than compromise core usability.

Use focused unit/component integration checks for timer arithmetic/pause/resume/refresh, intent routing and reduced-motion selection. No E2E. Manually validate focus/park thought on disposable fixtures, 390/768/1440 layouts, 320px reflow, keyboard and screen reader controls with scene disabled. All existing focus capabilities must remain available in minimal mode and AI-off mode. Coordinate safe lint/typecheck/build with 02/07.

## Deliver and stop

Deliver renderer/fallback/audio/focus components, optimized assets and provenance, measurement report, visual evidence, required skill critique and `docs/redesign/HANDOFF-03.md` documenting props/commands, lifecycle policy, checks, limitations and rollback. No backend/schema changes, production deployments, extra gamification systems or independent AI calls. 07 wires final cross-feature integration after owners stop.
