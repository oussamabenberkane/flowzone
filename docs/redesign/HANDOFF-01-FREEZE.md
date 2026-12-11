# Mission 01 freeze published

## User directive: keep the background dim

The user explicitly requested a dim background during mission 01. All missions 02–07 must honor this: default UI theme is dark, and the alternate day UI is also dim teal, never white/cream. World daylight must not brighten reading surfaces. This directive supersedes earlier light-background proposals. No agents were running to message; this published handoff and the shared visual system carry the instruction to each independently launched mission.

## User directive: make the river the interactive hero

Later in mission 01, the user requested a better-looking interactive river as the page hero. Implemented in the owned shell as `RiverHero` (SVG/DOM) against WorldSurfaceProps. Mission 03 must preserve this hierarchy and interaction when adding the optional renderer. Mission 04 must keep conventional lists complete and avoid a second hero; mission 07 moves the shell mount into their final composition. See CONTRACTS.md amendment v1.2. No agents were spawned.

8 December 2026. Freeze prepared from base `39bfc420866143d61bd58bd8aa422432a2cacb91` (matches audit); integrated into `main` on 11 December 2026. The temporary foundation branch was deleted at the user's request. Original working tree contained only the ten untracked mission/planning Markdown files; preserved. No peers launched.

Freeze v1 is published in CONTRACTS.md, OWNERSHIP.md, VISUAL-SYSTEM.md and `src/ui/workspace/contracts.ts`. Shared shapes now stop changing; further foundation implementation uses these signatures. Read HANDOFF-01.md for final validation and exact integration work.

Baseline: deployed Today, capture, Inbox, Projects, Notes and Settings inspected read-only in the existing demo session. Desktop 1440×900, tablet 768×1024 and phone 390×844 screenshots reviewed in browser tool output. No records changed; no deletes/consents/connections/push/offline replay tested. Existing session already present; no real account sign-in needed. Source baseline matches audit. Deployment revision not exposed, so deployed/local revision parity remains unverified. Detail/focus/auth states still require local verification; current deployment is not evidence for future foundation code.

Requests to mission 02 are published, not presumed accepted: cancellable SearchAdapter using existing response; additive WorkspacePreferencesAdapter plus focus/progress persistence. New scene and companion composition points are explicit in ownership map. Manual fallbacks remain mandatory. No E2E or production operations.
