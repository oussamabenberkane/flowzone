# Mission 03 handoff

11 December 2026. Baseline HEAD `a35b2bd` (Agent 02), verified with `git merge-base --is-ancestor a35b2bd HEAD`; checkout was clean. Presentation freeze v1.2 and Agent 02's focus policy are accepted without changing shared interfaces. No agents, E2E suite/scripts/dependencies, secret environment reads, production migrations, deployment or speculative package installation.

## Delivery status and renderer gate

Focus, optional recording, content-free suppression, procedural SVG world, static companions and gesture-unlocked audio are delivered. **Three.js/R3F is blocked, not implemented or performance-certified.** No engine is installed and 02 exclusively owns manifests. The required installed-engine compatibility/performance prototype cannot be completed in this checkout without that owner's dependency integration. This uses the mission's permitted SVG/DOM shipping path; it is not presented as 3D or as a successful graphics budget test. Engine load timeout, WebGL context loss/recovery and GPU disposal tests remain gates for that prototype.

Today retains 01's existing `RiverHero` and temporary shell mount unchanged. Nothing here mounts a second Today hero. The Focus route has one isolated SVG diorama; a minimal view removes it while preserving all task controls. 07 owns final Today composition and must not blindly replace the current richer task inspector/hero with the art-only `WorldSurface`.

## Changed paths

- `src/ui/focus/focus-screen.tsx`: stable task key, journey/minimal view, live preferences/settings, explicit local previews, preserved completion/reopen/current-step/next-step/stuck-help/linked-note controls, pending-state guards, note retry idempotency, isolated lazy audio boundary and honest timer/history/draft disclosure.
- `src/ui/focus/focus.module.css`: scoped dim, responsive work surface and scene controls; no global/shell CSS change.
- `src/ui/focus/session-clock.ts`: monotonic timer arithmetic and explicit lifecycle.
- `src/ui/focus/use-focus-session.ts`: local timer, opt-in recording bridge, visibility/leave/idle policy.
- `src/ui/focus/focus-recorder.ts`: serial transport, sequenced intervals, exact-payload retry and failure isolation.
- `src/ui/focus/session.test.ts`: focused arithmetic/transport/policy checks.
- `src/ui/focus/live-focus.check.mts`: opt-in disposable localhost HTTP integration check; no browser runner.
- `src/ui/world/world-surface.tsx`, `world.module.css`: original elevated SVG bank/water/reeds/stones, bounded ordered leaf/pebble buttons, woodland/moonlit and day/night palettes, renderer boundary, hidden/offscreen motion suspension and one-way quality downgrade.
- `src/ui/world/world-policy.ts`, `use-world-light.ts`: quality/light policy and account-local automatic light refreshed every minute.
- `src/ui/world/companion-anchor.tsx`, `companion.module.css`: equal-capability static water-spirit/otter/lantern forms using frozen assistant callbacks.
- `src/ui/world/audio.ts`, `audio-controls.tsx`, `audio.module.css`, `audio.test.ts`: shared device Web Audio buses, controls and failure/lifecycle checks.
- `src/ui/world/use-workspace-presence.ts`: content-free focus/writing lease helper.
- `public/world/asset-manifest.json`, `public/world/evidence/*.jpg`: provenance, sizes and synthetic manual evidence.
- This handoff. Focus route page needs no change; its existing Promise params/Suspense adapter remains compatible.

No shared contracts, backend, transports, manifests, lockfile, global CSS, shell composition or another owner's screen changed.

## Design plan, application and critique

Applied `frontend-design` and `ui-ux-pro-max`; read the installed Next client-boundary/lazy-loading docs before code. The threejs search specifically returned reactive reduced-motion guidance; React search returned effect cleanup/dependency guidance. Their version-tagged examples were treated as guidance, not installed-engine compatibility evidence. Reviewed accessibility/touch/performance priorities and the pro-rules checklist.

Plan: keep the existing Newsreader heading voice and Atkinson Hyperlegible Next functional text. Semantic dim base `#0f1a1c`, solid surface `#162527`, text `#e3ece8`, action `#7fc4c1`; environment-only water `#36797b`, reed `#b0c390`. Existing semantic tokens retain their foundation-measured pairings. One wide bank scene is the memorable element; centred current work has a readable 42rem limit, controls wrap, and note writing is left aligned. No new font, logo, repetitive card grid, score or reward interruption.

Layout: `Back / Minimal view → river → local preview controls → current step → optional timer → help → parked thought → optional sound`. Minimal removes only river/previews. Before building, rejected a second Today hero and a parallel private world store. During critique, fixed a wrapping desktop view button, moved all text onto solid surfaces, disabled draft editing while a save is pending, and retained the same request ID for an ambiguous note-save retry. Manual screenshots confirm dim surfaces and visible keyboard focus. The SVG remains visibly flat/illustrative and scales non-uniformly to its reserved viewport; it is a fallback, not the final graphics direction. At mobile sizes the journey puts the task below the scene, so Minimal remains a prominent immediate control. Final cross-screen hierarchy belongs to 07.

## Props and integration instructions

`WorldSurface({snapshot,onIntent,fallback}: WorldSurfaceProps)` imports the frozen types unchanged. It receives only allowed ordered task references/presentation. It renders at most ten scene task buttons and emits `inspectTask` only; selection opens the canonical task detail route in Focus. No task mutations, direct API calls, arbitrary progress awards, drag or canvas tab trap exist in the renderer. Preserve the **full conventional ordered DOM task list** outside this boundary, including tasks beyond ten. Completion/reorder remain explicit DOM controls owned by 04.

07: retain `RiverHero` as the immediate/error fallback when eventually substituting a tested lazy 3D renderer. Migrate the shell mount and Today composition together once, restoring the original heading if no hero is mounted. This art-only WorldSurface does not duplicate RiverHero's inspector/focus actions: keep those conventional controls in the composed surface. For a future engine, `ssr:false` belongs in a Client Component; installed Next docs explicitly disallow it in Server Components.

`CompanionAnchor(props: CompanionAnchorProps)` is a separate, static accessible presentation. 06/07 supplies `onOpen` for the **same** conventional assistant and `onDismiss`; render only when the canonical visibility/AI/decorative-guide policy permits. No AI calls, private chat/profile props or automatic cosmetic evolution. It is not silently mounted from `WorldSnapshot.companion.visible`, because frozen WorldSurfaceProps has no assistant callback. Compose through `WorkspaceFrame.supporting` or the existing companion host rather than changing shared props.

`useWorldLight(lightMode,accountTimeZone)` resolves day at 07:00–18:59 account-local, with manual account mode overriding auto and no geolocation. Focus preview overrides are explicitly local and reset on route reload; semantic UI colors never follow world light. Invalid timezone fails to night. While settings load, UTC is a temporary fallback. Device quality/audio preferences are not saved as account settings.

`effectiveQuality` respects OS/device reduced motion and still; focus always requests still. For the SVG, still/low are static; balanced/expressive permit only restrained CSS current when snapshot motion permits. Hidden/offscreen animation and measurement stop. Ninety accumulated slow frame samples (>33ms, healthy samples subtract two) downgrade one tier, never automatically increase it; an explicit quality change remounts only disposable scene state. **This is not the intended low/balanced/expressive 3D ladder.** No GPU is created.

`useWorkspacePresence("focus"|"writing")` refreshes a lease every 30s while mounted. Focus wires it even with timer/collection off. 05/07 must mount writing mode at the Notes client boundary; that cross-owner screen was not edited. Shared holders and serial requests prevent ordinary focus cleanup from clearing an already-mounted writing holder. No content is sent. Failure is swallowed so work remains usable; 06/07 must continue server suppression checks and avoid presenting unsolicited suggestions when suppression cannot be established. Leases expire after 90s if an abrupt exit prevents release.

`worldAudio` exports `unlock`, `configure(bus,{muted?,volume?})`, `getSettings`, `subscribe`, `suspend`, `dispose`; buses are master/ambience/effects/companion. `WorldAudioControls` can be mounted by 06 settings, with one lifecycle owner. Device-only memory, master muted/zero initially, gesture required, zero never replaced by an enable/theme operation. Ambience is explicitly a simple optional quiet procedural tone; effects and companion have independent silent buses and no invented cues/voice. Hidden suspends; returning never auto-resumes. Closing controls disposes oscillator/gains/context while retaining chosen settings; a subsequent gesture recreates them. A failed context or lazy audio chunk cannot take down the timer or save controls. 07 must coordinate lifecycle ownership if settings and focus are mounted concurrently.

## Focus lifecycle and privacy

- Stable FocusBody key is task ID, never `updatedAt`. Timer/draft/preview survive query refresh, completion, step progression and view switches. Task route change/reload creates a new local timer; no cross-device live continuity or draft restoration is promised.
- Timer is off initially. `performance.now()` differences determine active elapsed, not callback count or audio. Start/Resume explicitly activates; Pause/End are explicit. Timer expiry ends the timer and never completes work. Another timer requires a separate setup action.
- Hidden document or route cleanup pauses immediately. `pagehide` also attempts pause; unload/network can cancel that request, so the server's 30s gap bound is the durable safety limit. Background time is never reconstructed. Returning requires Resume.
- Five minutes without pointer/focus interaction caps the local interval and enters needs-resume. A late interaction cannot bypass that boundary. This is a chosen timer policy, **not attention measurement**. Only an ephemeral monotonic timestamp is retained; no key listener, interaction details, intention, notes, journal/chat content or behavioural log is recorded/sent.
- A UUID is generated on explicit recording start and remains independent of task refresh. With collection off/unavailable there are **zero focus persistence calls**. Mid-session opt-in does not retroactively record time: next explicit Start/Resume begins recording. Opt-out attempts pause and drops the recorder.
- One serial stream emits pulses every 15s, integer interval elapsed ≤30,000ms, increasing server-acknowledged sequences. A pulse retry reuses the same object/sequence once. Oversized gaps are discarded; resume sends zero. Server-paused/failed recording stops that stream with a visible message; the local timer and task work continue. A fresh timer can start a new record. No client progress award endpoint is used.

## Dependency request / compatibility evidence

Request to manifest owner 02 / integrator 07 (not installed): exact runtime `three@0.187.0`, `@react-three/fiber@9.8.2`; development `@types/three@0.187.0`. Verify again before adoption if registry state changes. No Drei, GSAP, state-store or graphics asset-pack request.

Checked current official npm metadata with `npm view @react-three/fiber version peerDependencies --json`, `npm view @react-three/fiber@9.8.2 peerDependenciesMeta --json`, `npm view three@0.187.0 version license --json`, `npm view @types/three version --json`. R3F 9.8.2 declares React/React DOM `>=19 <19.4` (installed 19.3.0 satisfies), Three `>=0.156`; Expo/native peers are optional. Three 0.187.0 is MIT. [Official registry Three metadata](https://registry.npmjs.org/three/0.187.0), [R3F metadata](https://registry.npmjs.org/@react-three/fiber/9.8.2), [R3F introduction](https://r3f.docs.pmnd.rs/getting-started/introduction) (v9 pairs with React 19), [performance guide](https://r3f.docs.pmnd.rs/advanced/scaling-performance). Peer ranges are **not proof** of Next 16.4.6 runtime compatibility or the ≤300KB world budget. A dependency-owner prototype must measure the compiled optional chunk, ten-task scene, context recovery, lifecycle and named mobile device before replacing fallback. No live agreement or performance result from 02 is claimed.

## Checks and results

### Focused unit and integration checks

`node --import tsx --test src/ui/focus/session.test.ts src/ui/world/audio.test.ts`: **7/7 pass**. Covers monotonic/paused/idle/end/reset arithmetic, exact-sequence retry and serial requests, oversized-gap/recording-failure isolation, live schemas/fixtures, reduced-motion/quality thresholds/account timezone boundaries, gesture-only context creation, shared context, independent mute, zero preservation, hidden suspension, disposal and blocked audio.

`$env:FLOWZONE_DISPOSABLE_FOCUS_CHECK='true'; node --import tsx src/ui/focus/live-focus.check.mts`: **pass** against the fixture server. Output: `sequence:4, activeElapsedMs:15000, state:"ended", collectionRestored:false, presence:"focus/writing/release accepted"`. Seeds its own disposable demo account, enables collection only there, sends start → real 15s wait → pulse → hidden pause → resume → end, verifies live insights, exercises presence, restores collection off. HTTP integration only, no browser/E2E framework. Existing Agent 02 adapters/schemas stay untouched.

### Static checks and production build

`npx eslint src/ui/focus src/ui/world`: **pass**. Scoped glob-based Prettier and `git diff --check`: final results below. Safe `npm run typecheck` and `npm run build` use `$env:NODE_OPTIONS='--import=./scripts/check-env.mjs'`, blocking `.env*` access and providing fixture-only configuration. Build succeeds with the existing Atkinson Hyperlegible Next fallback-metrics warning. No migration runs in `build`; `vercel-build` was never run.

`npm run lint`: blocked by pre-existing `src/ui/ai/settings-sections.tsx:59` setState-in-effect error; warnings at lines 118/138 (internal location navigation) and `src/ui/data/query.ts:145` (fetcher dependency). These are outside ownership and unchanged.

### Manual browser evidence

Local Windows desktop, Codex in-app Chromium browser, disposable Postgres demo fixtures, no real provider. Verified default timer off; keyboard Enter toggles Minimal and starts timer; draft survives theme/view changes; Park it saves linked note; refresh from save and complete/reopen preserve paused timer; controls remain in minimal view; four audio buses load muted/zero master; explicit audio enable preserves zero; no browser error logs in the final Focus pass.

Screenshots: [1440 journey](../../public/world/evidence/focus-1440.jpg), [1440 minimal](../../public/world/evidence/focus-minimal-1440.jpg), [night](../../public/world/evidence/focus-night-1440.jpg), [768](../../public/world/evidence/focus-768.jpg), [390](../../public/world/evidence/focus-390.jpg), [320](../../public/world/evidence/focus-320.jpg), [hero crop](../../public/world/evidence/focus-hero.jpg). DOM widths measured 390/390 and 305/320 respectively, no horizontal overflow. Earlier tablet/minimal captures precede the small view-button nowrap fix; final desktop capture shows the corrected button and keyboard outline.

Not certified: full keyboard-only navigation, NVDA/VoiceOver, 200% zoom/largest text/virtual keyboard/landscape, AI-off runtime, ten-task visual density, repeated browser mounts, real OS reduced-motion toggle, actual hidden-document timer in this IAB host (opening another IAB tab did not hide the first document), audio audibility or real-device battery. Hidden arithmetic/audio policy is unit-tested; hidden rendering is code-reviewed. Disabled WebGL cannot affect this SVG-only path, but context-loss/slow-engine tests are not applicable until the engine exists. These remain explicit 07 validation gates, not passing claims.

### Measurements

No external runtime world/audio assets: **0 bytes** transferred. Procedural source/size/license manifest is `public/world/asset-manifest.json`; screenshot evidence is not loaded by runtime components. Final production containing Focus chunk `35u_66qvxbca8.js`: **131,216 bytes / 38,795 gzip**; lazy audio chunk `3ndby7cgke8zs.js`: **3,347 / 1,462 gzip**. Measured by Node `gzipSync` against `.next/static/chunks` files containing the visible scene/audio strings. Focus chunk includes other UI and is an upper bound, not an isolated world bundle. SVG creates no GPU draw calls/triangles/DPR allocation; do not relabel that as a measured 3D budget success. No desktop 60fps, midrange-mobile 30fps, LCP/INP/CLS or GPU budget claim.

## Reproduce the disposable browser/API check

Start `postgres:17-alpine` as `flowzone-world-check`, publish **127.0.0.1:55439:5432**, database `flowzone_data_check`, user `flowzone_test`, password `local_fixture_only`. Apply only repo SQL files to this empty disposable database using `pg`, never the project environment or migration deployment script. Load `scripts/check-env.mjs` via a temporary preload that then sets `BETTER_AUTH_URL=http://127.0.0.1:3003`; start `npm run dev -- --port 3003`. Open localhost, Explore a test account, then the sample task's Focus link. The API check requires its explicit guard above. Stop the dev server and `docker stop flowzone-world-check` afterward. No test database/account survives removal of this `--rm` container. Temporary preload is outside the repository and must never be used for deployment.

## Cross-owner requests and limitations

1. 02/07: dependency prototype request above; block 3D promotion until actual compatibility/budget evidence. No frozen type amendment proposed.
2. 04/07: retain Today RiverHero/inspector plus full ordered DOM list; one final hero mount migration only. Conventional command ownership unchanged.
3. 05/07: mount `useWorkspacePresence("writing")` for writing suppression and reduce world complexity through frozen presentation inputs. This mission does not edit Notes.
4. 06/07: compose static companion callbacks and one audio lifecycle owner; wire device choices in settings without enabling four consents or collection from presets. Cosmetic choices remain explicit; this renderer does not automatically apply earned adornments.
5. 07: finish accessibility/device/performance matrix above. The SVG art is shippable fallback; engine integration and several required manual validation gates are still blocked/unverified. No claim that the entire 3D mission is complete.

## Rollback

Restore only `src/ui/focus/focus-screen.tsx` from `a35b2bd` and remove this mission's new focus/world/public-world files if rejecting the change. Leave unrelated work intact. No schema or data rollback is needed and no earned history should be deleted. Rolling Focus back restores the old refresh-reset bug; keep stable task key/timer fixes if selectively reverting art. Today shell/RiverHero never changed. No remote push/deploy was performed.

## Final verification addendum

Final code: safe typecheck **passed**; safe optimized build **passed** (12.2s compilation, TypeScript 37.3s, 55 routes/static pages generated; existing font warning only). Scoped ESLint **passed**, seven focused tests **passed**, guarded live HTTP integration **passed** with 15,000 accepted milliseconds. Scoped formatting command: `npx prettier --check 'src/ui/focus/**/*.{ts,tsx,mts,css}' 'src/ui/world/**/*.{ts,tsx,css}' './public/world/asset-manifest.json' './docs/redesign/HANDOFF-03.md'` **passed**; explicit globs avoid a Windows mixed-directory argument matching issue encountered on the first check. `git diff --check` **passed**. Only assigned paths are changed/untracked; no commit, push or deployment performed.

Dev cold navigation logged a Next `instant` validation diagnostic for `/`; root routing is unchanged and outside this mission. The final Focus browser console error list was empty, and production build succeeded. The fixture dev server was stopped and `docker stop flowzone-world-check` removed its `--rm` container. No disposable account/database remains running.
