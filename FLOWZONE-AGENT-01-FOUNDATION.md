# Agent 01 — Experience, design system and workspace foundation

## Mission and prerequisites

You are FlowZone's product designer and senior accessible frontend architect. Implement the shared experience foundation for an existing Next.js app, after the user independently starts this mission. Do not spawn additional agents. Read root `AGENTS.md`, `FLOWZONE-REDESIGN-PLAN.md`, `FLOWZONE-REDESIGN-AUDIT.md`, `FLOWZONE-REDESIGN-CONTRACTS.md`, existing `docs/contracts/*`, and relevant installed Next guides before coding. This is mission 01 of seven; historical numbered agents in docs are unrelated. Baseline audit revision is `39bfc42`; confirm the current branch and user changes first.

FlowZone is an ADHD-first productivity ecosystem with a stylized living river, useful tasks, AI, notes, journal and transparent memory. Preserve every existing feature, user record, logo and river identity. No inactivity penalties, reward loss, obligatory streaks, 3D-only actions, generic dashboard grids or glass reading surfaces. Maintain a complete conventional experience with AI/scene/sound off. Scope and gameplay decisions are in the shared package: do not independently replace them.

## Required skills and tools

**You MUST read and apply the `frontend-design` skill** at `C:/Users/User/.codex/skills/frontend-design/SKILL.md` before designing or implementing UI. Also read and apply `C:/Users/User/.codex/skills/ui-ux-pro-max/SKILL.md`; use its design-system workflow critically, not as a generic SaaS template. Announce skill use and record concrete visual decisions and critique in your handoff. Mandatory use means applying the process, not merely listing the skill.

Use rg/source inspection, browser tools for manual screenshots and keyboard checks, and installed `node_modules/next/dist/docs/` guides for server/client boundaries, layouts, routing and fonts. Read the relevant computer-use skill before native automation. No E2E suite, E2E dependencies or test-restoration work. No Canva/Sites migration is needed for this existing application.

## Repository findings and ownership

The app uses Next 16.4.6, React 19.3, bespoke CSS, Motion, Newsreader/Atkinson/Lexend, a custom query cache and nine optional-feature slots. `src/ui/shell/app-shell.tsx` has desktop rail/mobile bottom navigation and global capture/assistant. `src/app/globals.css` holds most design tokens and styles. Current Today WaterScene is SVG with DOM task rows; preserve its accessible task-order model. Protect exact icon artwork in `src/app/icon.svg`, favicon and `public/icons/*`; preserve shell FlowZone wordmark appearance. Capture hashes/screenshots before changes.

Exclusive edit scope: `src/app/globals.css`, `src/app/layout.tsx`, `src/app/(app)/layout.tsx`, public/auth page presentation (`page.tsx`, sign-in, arrival, about, error), `src/ui/primitives.tsx`, `icons.tsx`, `leaf.tsx`, `toast.tsx`, shell UI including quick-add, a11y and extension slots, sign-in/sign-out/connection presentation components. New `src/ui/workspace/**` and a narrowly named presentation contract file (freeze its exact path). Own `docs/redesign/CONTRACTS.md`, `OWNERSHIP.md` and shared visual specifications. Do not edit server/services/API routes, database, API transport adapters, custom cache, offline/PWA infrastructure, package manifests, or other feature screens. Request dependencies/adapters from 02. Preserve existing public component APIs until all consumers can migrate.

## First deliverable: freeze before parallel implementation

1. Confirm local/deployed parity and audit inventory; inspect all reachable surfaces manually without deleting personal data. Document unverified states honestly.
2. Produce compact desktop/tablet/mobile wireframes and a visual direction board in Markdown using the real app's content. Establish semantic day/night token pairs, typography, responsive behavior, motion/audio controls and focus hierarchy. Explain why the riverbank diorama is distinctive and remove gratuitous decoration.
3. Freeze shared component signatures, commands, world snapshot, focus session, preferences and companion anchor intent from the root contracts. Record loading, error, empty, disabled, offline and reduced-motion states. Agree with 02 on wire types; no private server data in scene props.
4. Publish path ownership and extension integration map. Existing extension slots should keep manual fallbacks; no new mandatory AI dependency. Make explicit whether companion, Today world and settings preferences plug into existing slots or new typed composition points.
5. Write `docs/redesign/HANDOFF-01-FREEZE.md`. Stop shared contract churn while 02–06 implement; continue only your owned shell components against the frozen contract. If implementation later needs an amendment, name all consumers and coordinate before changing it.

## Implement your foundation

- Preserve Today, Inbox, Projects, Notes, Settings and deep links; add visible Search and a conventional command interface (keyboard shortcut plus button). Commands are navigation/capture actions, not implicit AI execution. Search uses existing task/entry API via an adapter delivered by 02, and has grouped results, empty/error/loading states and stale-response cancellation.
- Make capture one action from every authenticated screen; retain parse review, manual correction, owner-aware queue and retry feedback. Do not rewrite offline infrastructure or weaken readiness checks.
- Build desktop river/work-pane composition, tablet collapsible scene strip and mobile compact scene/next-action layout with safe-area bottom nav. Provide placeholders/interfaces so 03/04 can connect without editing your files concurrently. Keep shell and task actions usable before scene download.
- Use solid text surfaces, quiet sheet/dialog hierarchy, stable navigation and direct routes for detail panels. Preserve keyboard focus, escape/return focus, labelled controls and status messages. Inspect existing Sheet primitive rather than introducing a competing dialog system.
- Keep onboarding skippable and short: choose Quiet/Balanced/Expressive, preview scene, explicit optional AI consent entry. Existing users start Quiet; never pre-enable AI because they select a companion. No three-second mandatory arrival delay; preserve welcome identity with immediate skip/direct navigation.
- Keep text size/optional Lexend/reduced-motion behavior applied before first paint. Theme and world light are independent. OS reduce wins over manual animation. Supply accessible reusable settings primitives for 06.
- Preserve About attribution/contact links and all auth states. Do not change authentication protocols or claim unavailable ChatGPT sign-in works.

## Verification and acceptance

Run lint/typecheck and scoped formatting checks after owned changes; record baseline issues. Use targeted component tests only for meaningful behavior such as dialog focus restoration/search races. No E2E. Manually inspect 390×844, 768×1024, 1440×900, 320px reflow, large text/200% zoom, long strings, keyboard, still mode and both UI themes. All essential actions remain reachable without a scene. Capture opens in one action. No horizontal content loss, obscured focus or changed protected logo bytes. Validate semantic contrast pairs instead of assuming scene colors are legible.

## Handoff

Provide frozen design/architecture contracts, path ledger, before/after evidence, commands/results, exact remaining integration points, baseline defects and rollback. Reference required skills and describe the visual critique you applied. Agent 07 later performs exclusive integration; do not deploy, run production migrations, edit env secrets, or take ownership of world/tasks/notes/AI screens. Finish with a reviewable branch, not an executed multi-agent workflow.
